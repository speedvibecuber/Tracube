import { format } from "./timer";
export function trend(times: number[], n: number) {
  const window: number[] = [];
  let best: number | undefined, current: number | undefined;
  const skip = n === 1 ? 0 : Math.ceil(0.05 * n);
  for (let i = times.length - 1; i >= 0; i--) {
    if (window.length === n) window.splice(window.indexOf(times[i + n]), 1);
    const next = window.findIndex((v) => v > times[i]);
    window.splice(next < 0 ? window.length : next, 0, times[i]);
    if (window.length < n) continue;
    current =
      Math.round(
        window
          .slice(skip, n - skip)
          .reduce((s, v) => s + Math.floor(v / 10), 0) /
          (n - 2 * skip),
      ) * 10;
    best = Math.min(best ?? Infinity, current);
  }
  return [current, best].map((v) => (v === undefined ? "—" : format(v)));
}
