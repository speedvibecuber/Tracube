import { loadCard, receiveCard } from "./scorecard";
import Dexie from "dexie";
import {
  account,
  reconcile,
  markRemoved,
  deletions,
  type CloudRow,
} from "./account";
import {
  sessions,
  attempts,
  db,
  valid,
  backup,
  restore,
  type Session,
} from "./storage";
import { mobilePacket, mergePhone, uid } from "./mobile";
import type { Attempt } from "./training";
import { identity } from "./exchange";
export async function importGuest() {
  if (!account || !(await Dexie.exists("tracube-v1"))) return 0;
  const guest = await new Dexie("tracube-v1").open();
  try {
    return await restore(
      backup(
        await guest.table("attempts").toArray(),
        [],
        [],
        [],
        undefined,
        [],
        await guest.table("sessions").toArray(),
      ),
    );
  } finally {
    guest.close();
  }
}
export async function syncWeb() {
  const [data, names] = await db.transaction("r", sessions, attempts, () =>
    Promise.all([attempts.toArray(), sessions.toArray()]),
  );
  const sessionNames = new Map(names.map((s) => [s.id, s.name]));

  const rows: CloudRow[] = [];
  for (const a of data) {
    const id = uid(a);
    if (a.source === "sim" || !/^([wm])-[A-Za-z0-9_-]{1,100}$/.test(id))
      continue;
    rows.push({
      id,
      edited: a.edited || 0,
      payload: {
        session: sessionNames.get(a.sessionId || "") ?? "Principale",
        web: a,
      },
    });
  }
  const card = loadCard();
  if (card?.edited)
    rows.push({ id: "w-card", edited: card.edited, payload: { card } });
  // Convert only changed rows to the Android representation. Rebuilding every
  // replay on every solve causes a visible stall on long histories.
  const { updates, sent } = await reconcile(rows, async (delta) => {
    const changed = delta.flatMap((r) =>
      r.payload.web ? [r.payload.web as Attempt] : [],
    );
    if (!changed.length) return;
    const shared = await mobilePacket(names, changed);
    const sharedRows = new Map(shared.solves.map((s) => [s.syncId, s]));
    for (const row of delta)
      if (row.payload.web) row.payload.solve = sharedRows.get(row.id);
  });
  const deleted = new Map(deletions().map((d) => [d.id, d.edited]));
  const phone = {
    version: 1,
    sessions: ["Principale"],
    solves: [] as unknown[],
  };
  let received = 0;
  const incoming: { a: Attempt; session: string; id: string }[] = [];
  const removed = new Map<string, number>();
  for (const row of updates) {
    const { web, solve, session, card } = row.payload;
    if (row.id === "w-card") {
      receiveCard(card, row.edited);
      continue;
    }
    if (row.payload.removed) {
      removed.set(row.id, row.edited);
      continue;
    }
    if (
      (deleted.get(row.id) ?? -1) >= row.edited ||
      typeof session !== "string" ||
      !session.trim() ||
      session.length > 48
    )
      continue;
    if (web && valid(web as Attempt) && uid(web as Attempt) === row.id) {
      incoming.push({
        a: { ...(web as Attempt), edited: row.edited },
        session,
        id: row.id,
      });
    } else if (solve && typeof solve === "object") {
      if (!phone.sessions.includes(session)) phone.sessions.push(session);
      phone.solves.push({
        ...solve,
        session: phone.sessions.indexOf(session),
        syncId: row.id,
        edited: row.edited,
      });
    }
  }
  if (phone.solves.length) received += await mergePhone(phone);
  const ids = new Map<string, string>();
  for (const { session } of incoming)
    if (session !== "Principale" && !ids.has(session))
      ids.set(session, "mobile-" + (await identity(session)));
  if (removed.size || incoming.length)
    await db.transaction("rw", sessions, attempts, async () => {
      const existing = new Map(
        (await sessions.toArray()).map((s: Session) => [s.name, s.id]),
      );
      const local = new Map((await attempts.toArray()).map((a) => [uid(a), a]));
      const write: Attempt[] = [];
      for (const [id, edited] of removed) {
        const old = local.get(id);
        if (old && (old.edited || 0) < edited) {
          await attempts.delete(old.id);
          received++;
        }
        markRemoved(id, edited);
      }
      for (const { a, session, id } of incoming) {
        const old = local.get(id);
        if (old && (old.edited || 0) >= (a.edited || 0)) continue;
        if (
          (deletions().find((d) => d.id === id)?.edited ?? -1) >=
          (a.edited || 0)
        )
          continue;
        if (session !== "Principale" && !existing.has(session)) {
          const sessionId = ids.get(session)!;
          await sessions.put({
            id: sessionId,
            name: session,
            created: Date.now(),
          });
          existing.set(session, sessionId);
        }
        write.push(
          old
            ? { ...old, edited: a.edited, penalty: a.penalty }
            : { ...a, sessionId: existing.get(session) },
        );
      }
      await attempts.bulkPut(write);
      received += write.length;
    });
  return { received, sent };
}
