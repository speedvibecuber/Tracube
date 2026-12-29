import {
  apply,
  solved,
  turn,
  validMove,
  fromSensor,
  inverse,
  simplify,
} from "./cube";
import { rings } from "./cfop";
import { replayTimes } from "./timing";
import { catalog, type Task } from "./catalog";
import type { Attempt } from "./training";

export type Section = { name: string; solution: string[] };
export type Split = {
  name: string;
  start: number;
  end: number;
  ms: number;
  gap: number;
  count: number;
  caseId?: string;
  intervals: number[];
};

// Canonicalise the upper layer with respect to AUF. For PLL, side colours
// are relative to the first sticker so that a final AUF doesn't change the case.
function pattern(state: string, family: "OLL" | "PLL") {
  return [[], ["U"], ["U2"], ["U'"]]
    .map((seq) => {
      const s = apply(seq, state);
      if (family === "OLL") return s.replace(/[^U]/g, ".");
      const sides = [9, 18, 36, 45].map((i) => s.slice(i, i + 3)).join("");
      const colors = "RFLB";
      const origin = colors.indexOf(sides[0]);
      return [...sides]
        .map((c) => (colors.indexOf(c) - origin + 4) % 4)
        .join("");
    })
    .sort()[0];
}
const cases = new Map<string, string>();
export function recognize(state: string, frame: string, family: "OLL" | "PLL") {
  if (!cases.size)
    for (const task of catalog) {
      if (task.family === "OLL" || task.family === "PLL")
        cases.set(pattern(task.target, task.family), task.id);
    }
  return cases.get(pattern(fromSensor(state, frame), family));
}

export function breakDown(a: Attempt, preferred?: string) {
  if (
    a.caseId !== "3×3" ||
    a.status !== "ok" ||
    a.moves.length < 2 ||
    a.moves.length > 1000
  )
    return;
  const states = [a.initial];
  for (const m of a.moves) states.push(turn(states.at(-1)!, m.move));
  if (states.at(-1) !== solved) return;
  // Check pairs only when the cross is aligned. Opening a slot with R
  // momentarily moves an edge of the cross during a normal insertion.
  const choices = rings
    .map((ring) => ({ ring, at: states.findIndex(ring.cross) }))
    .sort((a, b) => a.at - b.at);
  const { ring, at } =
    choices.find((c) => c.ring.base === preferred) ?? choices[0];
  const checkpoints = states.flatMap((s, i) => (ring.cross(s) ? [i] : []));
  const complete = (i: number) => ring.pairs.every((p) => p.done(states[i]));
  // Once both layers are complete, OLL algorithms may open any slot
  // temporarily. Only F2L checkpoints can invalidate an earlier insertion.
  const f2l = checkpoints.find(complete)!;
  const top = checkpoints.find(
    (i) => i >= f2l && complete(i) && ring.oriented(states[i]),
  )!;
  const pairs = ring.pairs
    .map((pair) => {
      // Last insertion that survives subsequent closed-cross checkpoints.
      let end = at;
      for (const i of checkpoints) {
        if (i > f2l) break;
        if (!pair.done(states[i])) end = i + 1;
      }
      return { slot: pair.slot, end: checkpoints.find((i) => i >= end)! };
    })
    .sort((a, b) => a.end - b.end);
  const end = a.moves.length;
  let auf = end;
  while (auf > top && a.moves[auf - 1].move[0] === ring.top) auf--;
  const offsets = [0, ...replayTimes(a)];
  const measured =
    a.clock !== "estimated" &&
    a.clock !== "unavailable" &&
    a.ms > 0 &&
    offsets.every((t, i) => Number.isFinite(t) && (!i || t >= offsets[i - 1]));
  const interpolated = a.moves.some((m) =>
    a.clock === "cube"
      ? m.cubeMs == null
      : a.clock === "driver"
        ? m.driverMs == null
        : m.recovered,
  );
  const splits: Split[] = [];
  let start = 0;
  function add(name: string, stop: number) {
    const intervals = offsets
      .slice(start + 1, stop + 1)
      .map((t, i) => t - offsets[start + i]);
    const gap = Math.max(0, ...intervals);
    const caseId =
      stop > start && (name === "OLL" || name === "PLL")
        ? recognize(states[start], ring.pairs[0].frame, name)
        : undefined;
    splits.push({
      name,
      caseId,
      intervals,
      start,
      end: stop,
      count: stop - start,
      ms: offsets[stop] - offsets[start],
      gap,
    });
    start = stop;
  }
  const included = pairs.filter((p) => p.end === at);
  add(included.length ? "X-Cross" : "Cross", at);
  for (const i of new Set(pairs.filter((p) => p.end > at).map((p) => p.end))) {
    add(
      "F2L " +
        pairs
          .filter((p) => p.end === i)
          .map((p) => p.slot)
          .join("+"),
      i,
    );
  }
  add("OLL", top);
  add("PLL", auf);
  if (auf < end) add("AUF", end);
  return {
    base: ring.base,
    ambiguous: choices[0].at === choices[1].at,
    included: included.map((p) => p.slot),
    splits,
    measured,
    interpolated,
  };
}

// A drill from a replay has its own starting and ending position. Its
// identity includes both states, so different targets never share records.
export function sectionTask(
  scramble: string[],
  section: Section,
): Task | undefined {
  if (
    !section ||
    typeof section.name !== "string" ||
    !/^(Cross|X-Cross|OLL|PLL|F2L [URFDLB]{2}(\+[URFDLB]{2}){0,3})$/.test(
      section.name,
    )
  )
    return;
  const solution = section.solution;
  if (
    ![solution, scramble].every(
      (ms) =>
        Array.isArray(ms) &&
        ms.length > 0 &&
        ms.length <= 1000 &&
        ms.every((m) => typeof m === "string" && validMove(m)),
    ) ||
    solution.length < 2
  )
    return;
  const target = apply(scramble),
    finish = apply(solution, target);
  if (target === solved || target === finish) return;
  let state = target;
  for (const m of solution.slice(0, -1)) {
    state = turn(state, m);
    if (state === finish) return;
  }
  return {
    id: "phase:" + section.name + ":" + target + ":" + finish,
    family: "phase",
    scramble,
    target,
    solution,
    section,
    finish,
  };
}
export function practiceSplit(a: Attempt, split: Split) {
  if (split.count < 2 || split.name === "AUF") return;
  const seq = a.moves.map((m) => m.move);
  const tail = simplify(inverse(seq.slice(split.start)));
  const prefix = simplify([...a.scramble, ...seq.slice(0, split.start)]);
  const prep =
    prefix.length < tail.length && apply(prefix) === apply(tail)
      ? prefix
      : tail;
  const section = {
    name: split.name,
    solution: seq.slice(split.start, split.end),
  };
  return sectionTask(prep, section);
}
export function longestSplit(a: Attempt, report: ReturnType<typeof breakDown>) {
  if (!report?.measured || report.interpolated || a.penalty === "DNF") return;
  return [...report.splits]
    .sort((a, b) => b.ms - a.ms)
    .find((split) => practiceSplit(a, split));
}
