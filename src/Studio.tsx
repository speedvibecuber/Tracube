import { useLayoutEffect, useRef, memo } from "react";
import { useParallax, followPointer } from "./parallax";
import { format } from "./timer";
export const styles = ["quartz", "lagune", "braise"];
export const audition = new URLSearchParams(location.search).get("style") ?? "";
export const Lights = memo(function Lights({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const pointer = useParallax(paused);
  useLayoutEffect(() => {
    if (paused) return;
    const p = pointer.current;
    let frame = 0,
      previous = 0;
    function tick(now: number) {
      frame = 0;
      followPointer(p, previous ? Math.min(now - previous, 50) : 16);
      previous = now;
      ref.current!.style.transform = `translate3d(${p.x * 3}px,${p.y * 1.5}px,0)`;
      if (Math.abs(p.x - p.targetX) + Math.abs(p.y - p.targetY) > 0.002) wake();
      else previous = 0;
    }
    function wake() {
      if (!frame) frame = requestAnimationFrame(tick);
    }
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("blur", wake);
    document.documentElement.addEventListener("pointerleave", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", wake);
      document.documentElement.removeEventListener("pointerleave", wake);
      window.removeEventListener("blur", wake);
    };
  }, [paused, pointer]);
  return (
    <div className="lights" ref={ref} data-paused={paused} aria-hidden>
      <div />
    </div>
  );
});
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
