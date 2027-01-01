import { packet, identity, phoneEvents, type PhoneSolve } from "./exchange";
import { sessions, attempts, db } from "./storage";
import { apply, inverse, solved, validMove } from "./cube";
import { eventOf, validScramble } from "./events";
import { replayTimes, timedAttempt } from "./timing";
import { eligible } from "./analysis";
import { freeId } from "./catalog";
import type { Attempt } from "./training";
import cases from "./mobile-cases.json";
// Index by Android's stable case id (minus one), not its display order.
import webPairs from "./mobile-f2l.json";

const flip = (m: string) => "DLFURB"["URFDLB".indexOf(m[0])] + m.slice(1);
function mobileId(id: string) {
  if (/^(OLL|PLL) /.test(id)) {
    const key = id.slice(0, 3).toLowerCase() + "-" + id.slice(4);
    if (Object.hasOwn(cases, key)) return key;
  }
  const pair = /^F2L (FR|FL|BR|BL) (\d+)$/.exec(id);
  if (pair && Number(pair[2]) >= 1 && Number(pair[2]) <= 41)
    return (
      "f2l-" +
      (webPairs.indexOf(Number(pair[2])) + 1) +
      (pair[1] === "FR" ? "" : "-" + pair[1].toLowerCase())
    );
}
function label(id: string) {
  if (/^(pll|oll)-/.test(id) && Object.hasOwn(cases, id))
    return id.slice(0, 3).toUpperCase() + " " + id.slice(4);
  const pair = /^f2l-(\d+)(?:-(fl|bl|br))?$/.exec(id);
  const number = pair && webPairs[Number(pair[1]) - 1];
  if (pair && number)
    return (
      "F2L " +
      (pair[2] || "fr").toUpperCase() +
      " " +
      String(number).padStart(2, "0")
    );
  return id;
}

export function asAttempt(s: PhoneSolve, sessionId?: string): Attempt {
  const event = phoneEvents[s.event];
  const words =
    s.scramble
      .trim()
      .replace(/[’′]/g, "'")
      .match(/\([^)]*\)|[^\s]+/g) ?? [];
  const scramble = validScramble(event, words) ? words : [];
  const gan = !!s.smartCube;
  const moves = (s.moves ?? []).map((m, i) => ({
    move: s.caseId ? flip(m.move) : m.move,
    at: m.tMs,
    serial: i,
    cubeMs: null,
    recovered: !!m.estimated,
  }));
  const known =
    s.caseId && Object.hasOwn(cases, s.caseId)
      ? cases[s.caseId as keyof typeof cases]
      : null;
  // Android stores case turns in the native white-up frame. A verified
  // freestyle solve may start from an arbitrary position.
  let initial =
    scramble.length && scramble.every(validMove)
      ? apply(scramble)
      : known
        ? apply(known.setup)
        : solved;
  if (
    moves.length &&
    (!s.caseId || s.caseId === "pll-Z") &&
    s.verified &&
    apply(
      moves.map((m) => m.move),
      initial,
    ) !== solved
  )
    initial = apply(inverse(moves.map((m) => m.move)));
  return {
    id: s.syncId?.startsWith("w-") ? s.syncId.slice(2) : "phone:" + s.syncId,
    sessionId,
    date: s.date,
    source: gan ? "gan" : "entry",
    event,
    caseId: s.caseId ? label(s.caseId) : gan ? freeId : undefined,
    scramble,
    initial,
    moves,
    status: "ok",
    clock: "manual",
    ms: s.timeMs,
    penalty: s.penalty === "none" ? "ok" : s.penalty,
    edited: s.edited,
    mobile: {
      syncId: s.syncId!,
      raw: s.scramble,
      caseId: s.caseId,
      verified: s.verified,
      turnCount: s.turnCount,
    },
  };
}
export const uid = (a: Attempt) => a.mobile?.syncId ?? "w-" + a.id;
export async function mergePhone(input: unknown) {
  const data = await packet(input);
  const ids = await Promise.all(
    data.sessions.map(async (name) => "mobile-" + (await identity(name))),
  );
  return db.transaction("rw", sessions, attempts, async () => {
    const existing = await sessions.toArray();
    const byName = new Map(existing.map((s) => [s.name, s.id]));
    const mapping = data.sessions.map((name, i) =>
      name === "Principale" ? undefined : (byName.get(name) ?? ids[i]),
    );
    const local = new Map((await attempts.toArray()).map((a) => [uid(a), a]));
    const added: Attempt[] = [];
    const required = new Set<number>();
    for (const s of data.solves) {
      const old = local.get(s.syncId!);
      if (old) {
        if (old.date !== s.date || Math.round(old.ms) !== s.timeMs)
          throw Error("Conflicting solve");
        if ((s.edited ?? 0) > (old.edited ?? 0))
          added.push({
            ...old,
            penalty: s.penalty === "none" ? "ok" : s.penalty,
            edited: s.edited,
          });
        continue;
      }
      required.add(s.session);
      added.push(asAttempt(s, mapping[s.session]));
    }
    for (const i of required) {
      const id = mapping[i],
        name = data.sessions[i];
      if (id && !byName.has(name) && !existing.some((s) => s.id === id)) {
        await sessions.add({ id, name, created: Date.now() + i });
        byName.set(name, id);
      }
    }
    await attempts.bulkPut(added);
    return added.length;
  });
}
export async function phoneSnapshot() {
  const [named, rows] = await db.transaction(
    "r",
    sessions,
    attempts,
    async () => Promise.all([sessions.toArray(), attempts.toArray()]),
  );
  return mobilePacket(named, rows);
}
export function mobilePacket(
  named: { id: string; name: string }[],
  rows: Attempt[],
) {
  const names = ["Principale", ...named.map((s) => s.name)];
  const indexes = new Map(named.map((s, i) => [s.id, i + 1]));
  const solves: PhoneSolve[] = [];
  for (const raw of rows) {
    const a = timedAttempt(raw),
      event = phoneEvents.findIndex((e) => e === eventOf(a));
    const practice = !!a.caseId && a.caseId !== freeId;
    const caseId =
      a.mobile?.caseId ?? (practice ? mobileId(a.caseId!) : undefined);
    if (event < 0 || !eligible(a) || a.ms >= 86400000 || (practice && !caseId))
      continue;
    const times = replayTimes(a);
    const moves = a.moves.map((m, i) => ({
      move: caseId ? flip(m.move) : m.move,
      tMs: times[i],
      estimated: m.recovered ? (true as const) : undefined,
    }));
    solves.push({
      syncId: uid(a),
      edited: a.edited,
      session: indexes.get(a.sessionId ?? "") ?? 0,
      event,
      date: a.date,
      timeMs: Math.round(a.ms),
      penalty: a.penalty === "ok" ? "none" : a.penalty,
      scramble: a.mobile?.raw ?? a.scramble.join(" "),
      caseId,
      smartCube: a.source === "gan" ? true : undefined,
      moves: moves.length ? moves : undefined,
      verified: a.mobile
        ? a.mobile.verified
        : !a.manualStop && moves.length
          ? true
          : undefined,
      turnCount: a.mobile?.turnCount ?? moves.length,
    });
  }
  return packet({ version: 1, sessions: names, solves });
}
