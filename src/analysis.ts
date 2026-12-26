import { measureGan } from "./timing";
export { compareClocks } from "./timing";
import type { Attempt } from "./training";
export function time(a: Attempt) {
  return a.penalty === "DNF"
    ? Infinity
    : a.ms + (a.penalty === "+2" ? 2000 : 0);
}
export function timingIssue(a: Attempt) {
  if (a.source !== "gan") return;
  const clock = measureGan(a.moves).clock;
  if (clock === "estimated") return "estimated";
  if (a.ms > 0 && clock !== "unavailable") return;
  const first = a.moves[0],
    last = a.moves.at(-1);
  if (first?.recovered && last?.recovered) return "both";
  if (first?.recovered) return "start";
  if (last?.recovered) return "end";
  return "boundary";
}
export function eligible(a: Attempt) {
  return (
    a.source !== "sim" && a.status === "ok" && !a.assisted && !timingIssue(a)
  );
}
// Newest first, within one discipline. One worst and one best are discarded.
export function average(attempts: Attempt[], n: 5 | 12) {
  const results = attempts
    .filter(eligible)
    .slice(0, n)
    .map(time)
    .sort((a, b) => a - b);
  if (results.length < n) return undefined;
  return (
    Math.round(
      results.slice(1, -1).reduce((s, t) => s + Math.floor(t / 10), 0) /
        (n - 2),
    ) * 10
  );
}
