import { eligible, time } from "./analysis";
import { breakDown } from "./splits";
import { eventOf } from "./events";
import type { Attempt } from "./training";
import { freeId } from "./catalog";
import { replayTimes } from "./timing";

export const standardSolves = (rows: Attempt[]) =>
  rows.filter(
    (a) =>
      eventOf(a) === "333" &&
      (a.caseId === freeId || (!a.caseId && a.source !== "gan")) &&
      eligible(a),
  );
const median = (items: number[]) => {
  const sorted = items.slice().sort((x, y) => x - y);
  return (sorted[sorted.length >> 1] + sorted[(sorted.length - 1) >> 1]) / 2;
};
const measures = new WeakMap<Attempt, ReturnType<typeof breakDown>>();
// Input is newest first, like the chart. Manual solves only contribute to
// consistency. Never infer pauses from solves without a move timeline.
export function profile(list: Attempt[]) {
  const valid = list.filter((a) => Number.isFinite(time(a)) && a.ms > 0);
  const times = valid.map(time);
  const middle = median(times);
  const stable = times.filter(
    (n) => Math.abs(n - middle) <= middle * 0.1,
  ).length;
  const difference =
    times.length >= 24
      ? median(times.slice(12, 24)) - median(times.slice(0, 12))
      : undefined;
  const stages = new Map<string, number[]>();
  let tps = 0,
    turns = 0,
    n = 0,
    moving = 0,
    total = 0;
  for (const a of valid) {
    if (!a.moves.length || a.manualStop || (a.mobile && !a.mobile.verified))
      continue;
    if (!measures.has(a)) measures.set(a, breakDown(a));
    const parts = measures.get(a);
    if (!parts?.measured) continue;
    n++;
    turns += a.moves.length;
    tps += (a.moves.length * 1000) / a.ms;
    const offsets = replayTimes(a);
    for (let i = 1; i < offsets.length; i++) {
      const dt = offsets[i] - offsets[i - 1];
      total += dt;
      moving += Math.min(dt, 300);
    }
    for (const s of parts.splits) {
      if (s.name === "AUF" || !s.count || !s.ms) continue;
      const phase = s.name.startsWith("F2L")
        ? "F2L"
        : s.name.replace("X-Cross", "Cross");
      if (!stages.has(phase)) stages.set(phase, []);
      stages.get(phase)!.push(s.intervals[0] ?? 0);
    }
  }
  const transitions = [...stages]
    .filter(([key, v]) => key !== "Cross" && v.length >= 3)
    .map(([name, v]) => ({ name, wait: median(v) }))
    .sort((a, b) => b.wait - a.wait);
  return {
    valid: valid.length,
    best: times.reduce((a, b) => Math.min(a, b), Infinity),
    mean: times.length ? times.reduce((a, b) => a + b, 0) / times.length : 0,
    middle,
    stable,
    difference,
    n,
    tps: n ? tps / n : 0,
    turns: n ? turns / n : 0,
    fluid: total ? moving / total : 0,
    transitions,
  };
}
