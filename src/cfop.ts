import { frames } from "./calibration";
import { solved, apply, simplify, inverse, faces } from "./cube";
import { corners, edges } from "./cubies";
import { insertions } from "./pairs";
import type { Task } from "./catalog";

export type Focus = { base: string; slot?: string };
export const slots = ["FR", "BR", "BL", "FL"];
const slotName = (frame: string) =>
  [frame[2], frame[1]]
    .sort((a, b) => "FBURLD".indexOf(a) - "FBURLD".indexOf(b))
    .join("");
const letters = (ids: number[]) =>
  ids
    .map((i) => solved[i])
    .sort()
    .join("");
export const crossPieces = (base: string) =>
  edges.filter((e) => letters(e).includes(base));
export const pairPieces = (base: string, slot: string) =>
  [edges, corners].map((set, i) => {
    const key = [...(slot + (i ? base : ""))].sort().join("");
    return set.find((piece) => letters(piece) === key)!;
  });
// Follow both cubies by their sticker colours, including when twisted or flipped.
export function pairImage(state: string, slot: string) {
  // Keep the two matching side walls of the first layers as landmarks.
  const relevant = new Set<number>();
  for (const face of slot) {
    const offset = 9 * faces.indexOf(face);
    for (let i = 3; i < 9; i++)
      if (state[offset + i] === face) relevant.add(offset + i);
  }
  const targets = pairPieces("D", slot);
  for (const [i, set] of [edges, corners].entries()) {
    const key = letters(targets[i]);
    const piece = set.find(
      (indices) =>
        indices
          .map((j) => state[j])
          .sort()
          .join("") === key,
    );
    piece?.forEach((index) => relevant.add(index));
  }
  return [...state].map((c, i) => (relevant.has(i) ? c : "?")).join("");
}
const solvedAt = (state: string, mask: number[]) =>
  mask.every((i) => state[i] === solved[i]);
// A pair is identified by its two side centres, independent of cube orientation.
export const rings = [..."DUFRLB"].map((base) => {
  const views = frames.filter((f) => f[3] === base);
  const cross = crossPieces(base).flat();
  const pairs = views.map((frame) => {
    const slot = slotName(frame);
    const mask = pairPieces(base, slot).flat();
    return { slot, frame, done: (state: string) => solvedAt(state, mask) };
  });
  const top = views[0][0];
  return {
    base,
    top,
    pairs,
    cross: (s: string) => solvedAt(s, cross),
    oriented: (s: string) =>
      s.slice(9 * faces.indexOf(top), 9 * faces.indexOf(top) + 9) ===
      top.repeat(9),
  };
});
export function atFocus(task: Task, state: string) {
  const { base, slot } = task.focus!;
  const ring = rings.find((r) => r.base === base)!;
  if (!ring.cross(state)) return false;
  if (task.family === "F2L")
    return ring.pairs.every((pair) => pair.done(state));
  return !slot || ring.pairs.find((p) => p.slot === slot)!.done(state);
}
const crosses = [
  "F L' D'",
  "L D2 B",
  "B L D'",
  "L F R",
  "D' R B' L D2",
  "U2 F R D L2",
  "B2 L F2 R' D",
  "F2 D R' F R",
  "B D2 B R' D F B",
  "B' U' D R B' D2 B",
  "R2 B' D F' R D F",
  "F R' U F' L2 F2 B",
];
function build(
  family: "Cross" | "F2L" | "X-Cross",
  frame: string,
  alg: string,
  index: number,
  prefix: string,
): Task {
  const base = frame[3];
  const slot = family === "Cross" ? undefined : slotName(frame);
  const rotate = (s: string) =>
    s
      .split(" ")
      .filter(Boolean)
      .map((m) => frame[faces.indexOf(m[0])] + m.slice(1));
  const solution = rotate(alg);
  const scramble = simplify([...rotate(prefix), ...inverse(solution)]);
  const group = family === "F2L" ? slot : base + (slot ? " " + slot : "");
  const id = family + " " + group + " " + String(index + 1).padStart(2, "0");
  return {
    id,
    family,
    focus: { base, slot },
    scramble,
    solution,
    target: apply(scramble),
  };
}
// Set up unsolved pieces away from the target. A correct cross or insertion
// ends the attempt without requiring a solved last layer.
const stages: Task[] = [];
for (const { base, pairs } of rings) {
  const fixed = pairs.find(
    (p) => p.frame[2] === (base === "B" || base === "F" ? "U" : "F"),
  )!;
  crosses.forEach((alg, i) =>
    stages.push(build("Cross", fixed.frame, alg, i, "L' U L B U2 B' R U R'")),
  );
  for (const { frame } of pairs) {
    ["L F R", "U2 F R D L2", "F R' U F' L2 F2 B"].forEach((alg, i) =>
      stages.push(build("X-Cross", frame, alg, i, "L' U L B U2 B'")),
    );
  }
}
for (const label of slots) {
  const frame = frames.find(
    (f) =>
      f[3] === "D" &&
      [...(f[2] + f[1])].sort().join("") === [...label].sort().join(""),
  )!;
  insertions.forEach((alg, i) => stages.push(build("F2L", frame, alg, i, "U")));
}
export const exercises = stages;
export const sameSeries = (a: Task, b: Task) =>
  a.family === b.family &&
  a.focus?.base === b.focus?.base &&
  (a.family !== "F2L" || a.focus?.slot === b.focus?.slot);
