import type { Attempt } from "./training";
export function time(a: Attempt) {
  return a.penalty === "DNF"
    ? Infinity
    : a.ms + (a.penalty === "+2" ? 2000 : 0);
}
export function eligible(a: Attempt) {
  return (
    a.source !== "sim" &&
    a.status === "ok" &&
    !a.assisted &&
    !a.moves.some((m) => m.recovered)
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
