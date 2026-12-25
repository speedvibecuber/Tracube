import Dexie, { type Table } from "dexie";
import type { Attempt } from "./training";
import { validMove, solved } from "./cube";
export const db = new Dexie("tracube-v1");
db.version(1).stores({ attempts: "id,date,source" });
export const attempts: Table<Attempt, string> = db.table("attempts");
export function backup(rows: Attempt[]) {
  return JSON.stringify({ format: "tracube", version: 1, attempts: rows });
}
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;
function valid(a: Attempt) {
  return (
    typeof a.id === "string" &&
    (a.caseId === undefined || typeof a.caseId === "string") &&
    a.id.length > 0 &&
    finite(a.ms) &&
    finite(a.date) &&
    a.date < 8.64e15 &&
    ["ok", "strict", "lost", "disconnect", "cancel"].includes(a.status) &&
    ["ok", "+2", "DNF"].includes(a.penalty) &&
    ["gan", "sim", "entry", "keyboard"].includes(a.source) &&
    typeof a.initial === "string" &&
    a.initial.split("").sort().join("") === solved.split("").sort().join("") &&
    Array.isArray(a.scramble) &&
    a.scramble.every((m) => typeof m === "string" && validMove(m)) &&
    Array.isArray(a.moves) &&
    a.moves.every(
      (m) => typeof m.move === "string" && validMove(m.move) && finite(m.at),
    )
  );
}
export async function restore(data: string) {
  const payload = JSON.parse(data);
  if (
    payload?.format !== "tracube" ||
    payload.version !== 1 ||
    !Array.isArray(payload.attempts) ||
    !payload.attempts.every(valid)
  )
    throw Error("Invalid backup");
  return db.transaction("rw", attempts, async () => {
    let count = 0;
    for (const a of payload.attempts)
      if (!(await attempts.get(a.id))) {
        await attempts.add(a);
        count++;
      }
    return count;
  });
}
