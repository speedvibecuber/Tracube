import { useLayoutEffect, useRef, useMemo, memo } from "react";
import { useParallax, followPointer } from "./parallax";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { time, eligible } from "./analysis";
import { format } from "./timer";
import { Cube } from "./Cube";
import { Trace } from "./Sillage";
import { Infinity as Loop, CalendarDays, ChevronRight } from "lucide-react";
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
function trend(times: number[], n: number) {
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
export function Benches({
  manual,
  state,
  step,
  reset,
  detail,
  history,
  infinite,
  daily,
  t,
  running,
}: {
  manual: Attempt[];
  state: string;
  step?: number;
  reset: () => void;
  detail: (a: Attempt) => void;
  history: () => void;
  infinite: () => void;
  daily: () => void;
  t: Translate;
  running: boolean;
}) {
  const single = t("Temps", "Single");
  const { summary, samples } = useMemo(() => {
    const times = manual.filter(eligible).map(time);
    return {
      summary: [1, 5, 12, 50, 100]
        .filter((n) => n <= Math.max(12, times.length))
        .map((n) => [n === 1 ? single : "ao" + n, ...trend(times, n)]),
      samples: times.filter(Number.isFinite).slice(0, 20),
    };
  }, [manual, single]);
  return (
    <div className="benches" inert={running}>
      <aside className="benchLog" hidden={!manual.length}>
        <button className="benchTitle" onClick={history}>
          {t("Derniers temps", "Recent solves")}
          <ChevronRight />
        </button>
        {!manual.length && <small>{t("Aucun temps", "No solves")}</small>}
        {manual.slice(0, 6).map((a, i) => (
          <button key={a.id} onClick={() => detail(a)}>
            <small>{String(manual.length - i).padStart(2, "0")}</small>
            {format(time(a))}
            {a.penalty === "+2" && "+"}
          </button>
        ))}
      </aside>
      <div className="benchCube">
        <Cube state={state} label={t("Mélange en 3D", "Scramble preview")} />
        {step !== undefined && (
          <button className="backToMix" onClick={reset}>
            {step} / 20 · {t("Fin", "End")}
          </button>
        )}
      </div>
      <aside className="benchStats">
        {!samples.length ? null : (
          <table>
            <thead>
              <tr>
                <th></th>
                <th>{t("Actuel", "Now")}</th>
                <th>{t("Record", "Best")}</th>
              </tr>
            </thead>
            <tbody>
              {summary.map(([n, val, best]) => (
                <tr key={n}>
                  <th>{n}</th>
                  <td>{val}</td>
                  <td>{best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {samples.length > 1 && <Trace times={samples} />}
      </aside>
      <div className="benchShortcuts">
        <button onClick={infinite}>
          <Loop />
          Infinite F2L
        </button>
        <button onClick={daily}>
          <CalendarDays />
          {t("Mélange du jour", "Daily scramble")}
        </button>
      </div>
    </div>
  );
}
