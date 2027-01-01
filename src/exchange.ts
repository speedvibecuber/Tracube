// The Android export is also the wire format. Never send preferences, notes,
// accounts or database objects verbatim over the data channel.
export type PhoneSolve = {
  syncId?: string;
  edited?: number;
  session: number;
  event: number;
  date: number;
  timeMs: number;
  penalty: "none" | "+2" | "DNF";
  scramble: string;
  caseId?: string;
  smartCube?: true;
  turnCount?: number;
  verified?: true;
  moves?: { move: string; tMs: number; estimated?: true }[];
};
export type Packet = { version: 1; sessions: string[]; solves: PhoneSolve[] };
export const phoneEvents = [
  "333",
  "222",
  "333oh",
  "pyram",
  "222bf",
  "sq1",
  "fto",
] as const;
const token = /^(?:m|w)-[a-zA-Z0-9_-]{1,100}$/;
function check(ok: unknown): asserts ok {
  if (!ok) throw Error("Invalid mobile data");
}
export async function identity(key: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(digest, 0, 16), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export async function packet(input: unknown): Promise<Packet> {
  const data = input as Packet;
  check(
    data?.version === 1 &&
      Array.isArray(data.sessions) &&
      data.sessions.length > 0 &&
      data.sessions.length <= 10000 &&
      data.sessions.every(
        (name) => typeof name === "string" && name.trim() && name.length <= 48,
      ) &&
      Array.isArray(data.solves) &&
      data.solves.length <= 300000,
  );
  const seen = new Set<string>(),
    counts = new Map<string, number>();
  const solves: PhoneSolve[] = [];
  for (let offset = 0; offset < data.solves.length; offset += 256) {
    const block = await Promise.all(
      data.solves.slice(offset, offset + 256).map(async (s) => {
        check(
          s &&
            Number.isInteger(s.session) &&
            s.session >= 0 &&
            s.session < data.sessions.length &&
            Number.isInteger(s.event) &&
            s.event >= 0 &&
            s.event < phoneEvents.length &&
            Number.isSafeInteger(s.timeMs) &&
            s.timeMs >= 0 &&
            s.timeMs < 86400000 &&
            Number.isFinite(s.date) &&
            s.date >= 0 &&
            s.date < 8.64e15 &&
            ["none", "+2", "DNF"].includes(s.penalty) &&
            typeof s.scramble === "string" &&
            s.scramble.length <= 16000 &&
            (!s.caseId ||
              (typeof s.caseId === "string" &&
                /^[\w-]{1,120}$/.test(s.caseId))),
        );
        check(
          s.moves === undefined ||
            (Array.isArray(s.moves) && s.moves.length <= 10000),
        );
        check(
          s.verified === undefined || (s.verified === true && s.moves?.length),
        );
        check(
          s.edited === undefined ||
            (Number.isSafeInteger(s.edited) &&
              s.edited >= 0 &&
              s.edited <= Date.now() + 86400000),
        );
        const {
          date,
          event,
          session,
          scramble,
          timeMs,
          penalty,
          caseId,
          edited,
        } = s;
        const base = JSON.stringify([
          data.sessions[session],
          event,
          date,
          timeMs,
          scramble,
          caseId || "",
        ]);
        const ordinal = counts.get(base) ?? 0;
        counts.set(base, ordinal + 1);
        const syncId =
          s.syncId ?? "m-" + (await identity(base + "#" + ordinal));
        check(
          typeof syncId === "string" && token.test(syncId) && !seen.has(syncId),
        );
        seen.add(syncId);
        let last = 0;
        const moves = s.moves?.map((m) => {
          check(
            m &&
              typeof m.move === "string" &&
              /^[URFDLB](2|')?$/.test(m.move) &&
              Number.isFinite(m.tMs),
          );
          const tMs = Math.max(last, Math.min(timeMs, m.tMs));
          last = tMs;
          return {
            move: m.move,
            tMs,
            estimated:
              m.estimated || tMs !== m.tMs ? (true as const) : undefined,
          };
        });
        const turnCount =
          Number.isSafeInteger(s.turnCount) && s.turnCount! > 0
            ? s.turnCount
            : moves?.length;
        return {
          date,
          event,
          session,
          scramble,
          timeMs,
          penalty,
          caseId: caseId || undefined,
          edited,
          syncId,
          moves,
          turnCount,
          smartCube: s.smartCube || turnCount ? (true as const) : undefined,
          verified: s.verified,
        };
      }),
    );
    solves.push(...block);
  }
  return { version: 1, sessions: [...data.sessions], solves };
}
