import type { Attempt } from "./training";
import { apply, simplify, solved, validMove, turn } from "./cube";
import {
  catalog,
  defaultId,
  findCase,
  oriented,
  type Task,
  type Personal,
} from "./catalog";

const adjustments = [[], ["U"], ["U'"], ["U2"]];
const cases = (...ids: string[]) => ids.map((id) => findCase(id).solution);
const edgeOrientation = cases("OLL 45", "OLL 44");
const cornerOrientation = cases(
  "OLL 21",
  "OLL 22",
  "OLL 23",
  "OLL 24",
  "OLL 25",
  "OLL 26",
  "OLL 27",
);
const cornerPermutation = cases("PLL T", "PLL Y");
const edgePermutation = cases("PLL Ua", "PLL Ub", "PLL H", "PLL Z");

export function firstLookDone(task: Task, state: string) {
  return task.family === "OLL"
    ? [1, 3, 5, 7].every((i) => state[i] === "U")
    : [9, 18, 36, 45].every((i) => state[i] === state[i + 2]);
}

function* choices(algorithms: string[][]) {
  for (const prefix of adjustments)
    for (const alg of algorithms) yield [...prefix, ...alg];
}

// Compose the same small set of triggers for every case. The first step
// may be skipped. For the OLL dot, use both edge triggers in succession.
function firstLook(task: Task) {
  if (firstLookDone(task, task.target)) return [];
  const oll = task.family === "OLL";
  for (const seq of choices(oll ? edgeOrientation : cornerPermutation)) {
    if (firstLookDone(task, apply(seq, task.target))) return seq;
  }
  if (oll) {
    for (const a of edgeOrientation) {
      const after = apply(a, task.target);
      for (const b of choices(edgeOrientation))
        if (firstLookDone(task, apply(b, after))) return simplify([...a, ...b]);
    }
  }
  throw Error("No first look for " + task.id);
}

const twoLooks = new Map<string, Task>();
export function twoLook(id: string): Task {
  const cached = twoLooks.get(id);
  if (cached) return cached;
  const task = findCase(id);
  const first = firstLook(task);
  const middle = apply(first, task.target);
  const oll = task.family === "OLL";
  for (const second of [
    [],
    ...choices(oll ? cornerOrientation : edgePermutation),
  ]) {
    const after = apply(second, middle);
    const auf = oll
      ? oriented(after)
        ? []
        : undefined
      : adjustments.find((a) => apply(a, after) === solved);
    if (!auf) continue;
    const variant: Task = {
      ...task,
      variant: "two-look",
      split: first.length,
      solution: [...first, ...second, ...auf],
    };
    twoLooks.set(id, variant);
    return variant;
  }
  throw Error("No second look for " + id);
}

export function personalVariant(personal: Personal): Task | undefined {
  const { caseId, moves, name } = personal;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.trim() !== name ||
    name.length > 28
  )
    return;
  const task = catalog.find((c) => c.id === caseId);
  if (
    !task ||
    !Array.isArray(moves) ||
    !moves.length ||
    moves.length > 80 ||
    !moves.every((m) => typeof m === "string" && validMove(m))
  )
    return;
  let state = task.target;
  // Stop at the same quarter turn as a physical GAN, even inside a half turn.
  for (const [i, m] of moves.entries()) {
    const steps = m.endsWith("2") ? [m[0], m[0]] : [m];
    for (const [j, step] of steps.entries()) {
      state = turn(state, step);
      if (task.family === "OLL" ? oriented(state) : state === solved) {
        if (i !== moves.length - 1 || j !== steps.length - 1) return;
        return { ...task, variant: "personal", personal, solution: moves };
      }
    }
  }
}

export function variantKey(
  item: Pick<Task, "phoneIndex" | "variant" | "personal" | "custom">,
) {
  if (item.variant === "mobile") return "mobile-" + item.phoneIndex;
  if (item.custom) return JSON.stringify(item.custom.moves);
  return item.personal
    ? JSON.stringify([item.personal.name, item.personal.moves])
    : (item.variant ?? "direct");
}
export function variantLabel(
  item: Pick<Task, "phoneIndex" | "variant" | "personal">,
  t: (fr: string, en: string) => string,
) {
  return item.variant === "mobile"
    ? t("Algo ", "Alg ") + ((item.phoneIndex ?? 0) + 1)
    : (item.personal?.name ??
        (item.variant === "two-look"
          ? t("Deux temps", "Two-look")
          : t("Direct", "One-look")));
}

// Early smart-cube recordings predate case IDs and were exclusively PLL T.
// Keyboard and typed entries without IDs belong to the free timer.
export function forCase(task: Task) {
  const key = variantKey(task);
  return (a: Attempt) =>
    (a.caseId ??
      (a.source === "gan" || a.source === "sim" ? defaultId : undefined)) ===
      task.id && variantKey(a) === key;
}
