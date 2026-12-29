import { catalog, freeId, type Task } from "./catalog";
import { apply, inverse, solved, turn, validMove } from "./cube";

export type CustomCase = {
  id: string;
  name: string;
  moves: string[];
  fingertricks?: string;
};
export type StudyGroup = { id: string; name: string; ids: string[] };

export const caseName = (task: Task) =>
  task.section?.name ?? task.custom?.name ?? task.id;
export const validName = (name: string) =>
  typeof name === "string" &&
  name.length > 0 &&
  name.length <= 36 &&
  name.trim() === name &&
  !/[\r\n\t]/.test(name);
export const nameKey = (name: string) => name.normalize("NFC").toLowerCase();
const reservedNames = new Set(
  [freeId, ...catalog.map((t) => t.id)].map(nameKey),
);
export const parseMoves = (text: string) =>
  text.trim().replace(/[’′]/g, "'").split(/\s+/);
export const validMoves = (moves: string[]) =>
  Array.isArray(moves) &&
  moves.length >= 1 &&
  moves.length <= 80 &&
  moves.every((m) => typeof m === "string" && validMove(m));

// The live guide changes state on the first target it reaches. Check
// preparation and execution at the same quarter-turn granularity as the i4.
function endsAt(from: string, moves: string[], to: string) {
  let state = from;
  for (const [i, m] of moves.entries()) {
    if (
      m.endsWith("2") &&
      (turn(state, m[0]) === to || turn(state, m[0] + "'") === to)
    )
      return false;
    state = turn(state, m);
    if (state === to) return i === moves.length - 1;
  }
  return false;
}
export function customTask(c: CustomCase): Task | undefined {
  if (
    !c ||
    typeof c.id !== "string" ||
    !/^custom:[a-z0-9-]{1,64}$/i.test(c.id) ||
    !validName(c.name) ||
    reservedNames.has(nameKey(c.name)) ||
    !validMoves(c.moves) ||
    c.moves.length < 2 ||
    (c.fingertricks !== undefined &&
      (typeof c.fingertricks !== "string" || c.fingertricks.length > 500))
  )
    return;
  const scramble = inverse(c.moves);
  const target = apply(scramble);
  if (
    target === solved ||
    !endsAt(solved, scramble, target) ||
    !endsAt(target, c.moves, solved)
  )
    return;
  return {
    id: c.id,
    family: "custom",
    custom: c,
    solution: c.moves,
    scramble,
    target,
  };
}
export function validGroup(group: StudyGroup, ids: Set<string>) {
  return (
    !!group &&
    typeof group.id === "string" &&
    /^group:[a-z0-9-]{1,64}$/i.test(group.id) &&
    validName(group.name) &&
    Array.isArray(group.ids) &&
    new Set(group.ids).size === group.ids.length &&
    group.ids.every((id) => ids.has(id))
  );
}
export function groupTasks(group: StudyGroup, tasks: Task[]) {
  const map = new Map(tasks.map((t) => [t.id, t]));
  return group.ids.flatMap((id) => map.get(id) ?? []);
}
