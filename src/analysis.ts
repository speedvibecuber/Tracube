import type { Attempt } from "./training";
export function time(a: Attempt) {
  return a.penalty === "DNF"
    ? Infinity
    : a.ms + (a.penalty === "+2" ? 2000 : 0);
}
// An out-of-order pair at either edge can shorten the measured interval.
// Interior reordering alone does not affect the start or finish.
export function timingIssue(a: Attempt) {
  if (a.moves.some((m) => m.recovered)) return "recovered";
  if (
    a.source === "gan" &&
    (a.moves[0]?.receivedAt !== undefined ||
      a.moves[1]?.receivedAt !== undefined ||
      a.moves.at(-1)?.receivedAt !== undefined ||
      a.ms <= 0)
  )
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

// Compare intervals only. Neither clock has a shared epoch with the other.
export function compareClocks(moves: Attempt["moves"]) {
  if (moves.some((m) => m.recovered)) return { kind: "recovered" } as const;
  const first = moves[0]?.cubeMs;
  if (moves.length < 2 || first == null) return { kind: "missing" } as const;
  let previous = first;
  let maxOffset = 0;
  for (const m of moves.slice(1)) {
    if (m.cubeMs == null) return { kind: "missing" } as const;
    if (
      !Number.isFinite(m.cubeMs) ||
      !Number.isFinite(previous) ||
      m.cubeMs <= previous
    )
      return { kind: "invalid" } as const;
    const offset = m.cubeMs - first - (m.at - moves[0].at);
    maxOffset = Math.max(maxOffset, Math.abs(offset));
    previous = m.cubeMs;
  }
  return { kind: "comparable", cubeMs: previous - first, maxOffset } as const;
}
