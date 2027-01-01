import { useEffect, useMemo, useState, useRef } from "react";
import { Play, Pause, ChevronLeft, ChevronRight } from "lucide-react";
import { breakDown } from "./splits";
import { SkipBack, SkipForward } from "lucide-react";
import { turn } from "./cube";
import { SplitPanel } from "./SplitPanel";
import type { Task } from "./catalog";
import { LiveCube } from "./LiveCube";
import { Timeline } from "./Timeline";
import type { Attempt } from "./training";
import { format } from "./timer";
import { compareClocks, receptionMs, replayTimes } from "./timing";
export type Translate = (fr: string, en: string) => string;
function ClockReport({ attempt, t }: { attempt: Attempt; t: Translate }) {
  const report = compareClocks(attempt.moves);
  const reception = receptionMs(attempt.moves);
  const recovered = attempt.moves.filter((m) => m.recovered).length;
  return (
    <small>
      {t("Durée à réception", "Reception duration")} ·{" "}
      {reception > 0 ? Math.round(reception) + " ms" : "—"}
      <br />
      {report.kind === "comparable" ? (
        <>
          {t("Horloge du cube", "Cube clock")} · {Math.round(report.cubeMs)} ms
          {" · "}
          {t("Écart maximal", "Max offset")} {Math.round(report.maxOffset)} ms
        </>
      ) : report.kind === "invalid" ? (
        t("Horloge du cube incohérente", "Inconsistent cube clock")
      ) : report.kind === "recovered" ? (
        t(
          "Horodatage du cube manquant au départ ou à la fin",
          "Missing first or last cube timestamp",
        )
      ) : (
        t("Horodatages du cube incomplets", "Incomplete cube timestamps")
      )}
      {attempt.clock === "estimated" && (
        <>
          <br />
          {t(
            "Dernier intervalle estimé selon les coups précédents. Essai exclu des records.",
            "Last interval estimated from previous turns. Excluded from records.",
          )}
        </>
      )}
      {recovered > 0 && (
        <>
          <br />
          {t("Coups récupérés", "Recovered moves")} · {recovered}
        </>
      )}
      {attempt.sensorFaces && (
        <>
          <br />
          {t("Repère des capteurs", "Sensor frame")} · URFDLB →{" "}
          {attempt.sensorFaces}
        </>
      )}
    </small>
  );
}

export function Replay({
  attempt,
  t,
  run,
  start = 0,
}: {
  start?: number;
  attempt: Attempt;
  t: Translate;
  run: (task: Task) => void;
}) {
  const { moves, initial } = attempt;
  const states = useMemo(() => {
    const frames = [initial];
    for (const m of moves) frames.push(turn(frames.at(-1)!, m.move));
    return frames;
  }, [moves, initial]);
  const offsets = useMemo(() => replayTimes(attempt), [attempt]);
  const [pos, seek] = useState(start),
    [speed, rate] = useState(1),
    [playing, play] = useState(false);
  const end = pos === moves.length;
  const cursor = useRef<HTMLDivElement>(null);
  const [base, setBase] = useState("");
  const bottom = useMemo(() => breakDown(attempt, base)?.base, [attempt, base]);
  // Absolute offsets keep playback in sync even if an animation frame is dropped.
  useEffect(() => {
    if (!playing) return;
    const zero = performance.now(),
      start = pos ? offsets[pos - 1] : 0;
    let index = pos,
      frame = 0;
    function tick(now: number) {
      const time = start + (now - zero) * speed;
      const duration = offsets.at(-1) ?? 0;
      if (cursor.current && duration > 0)
        cursor.current.style.setProperty(
          "--at",
          Math.min(100, (time / duration) * 100) + "%",
        );
      const before = index;
      while (index < moves.length && offsets[index] <= time) index++;
      if (index !== before) seek(index);
      if (index === moves.length) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, offsets, moves]);
  const go = (i: number) => {
    play(false);
    seek(i);
  };
  return (
    <section className="replay">
      <LiveCube
        bottom={bottom}
        className="cube film"
        duration={
          playing
            ? Math.min(
                170,
                Math.max(
                  28,
                  ((offsets[pos] - offsets[pos - 1] || 85) / speed) * 0.85,
                ),
              )
            : 95
        }
        label="3D"
        state={states[pos]}
      />
      <div className="row">
        <span>
          {pos} / {moves.length}
        </span>
        <strong>{moves[pos - 1]?.move}</strong>
        <span>
          {attempt.clock === "unavailable"
            ? "—"
            : (end && attempt.clock === "estimated" ? "≈ " : "") +
              format(pos ? offsets[pos - 1] : 0)}
          {attempt.ms > 0 && " / " + format(attempt.ms)}
        </span>
      </div>
      <div className="row">
        <button
          aria-label={t("Début", "Start")}
          disabled={!pos}
          onClick={() => go(0)}
        >
          <SkipBack />
        </button>
        <button
          aria-label={t("Précédent", "Previous")}
          disabled={!pos}
          onClick={() => go(pos - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          aria-label={t("Lecture", "Play")}
          className="primary"
          onClick={() => {
            if (end) seek(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          aria-label={t("Suivant", "Next")}
          disabled={end}
          onClick={() => go(pos + 1)}
        >
          <ChevronRight />
        </button>
        <button
          aria-label={t("Fin", "End")}
          disabled={end}
          onClick={() => go(moves.length)}
        >
          <SkipForward />
        </button>
        <select
          aria-label={t("Vitesse", "Speed")}
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        >
          {[0.25, 0.5, 1, 2].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
      </div>
      <Timeline
        cursor={cursor}
        attempt={attempt}
        t={t}
        pos={pos}
        seek={go}
        base={base}
      />
      {attempt.caseId === "3×3" && (
        <SplitPanel
          base={base}
          onBase={setBase}
          attempt={attempt}
          t={t}
          seek={go}
          run={run}
        />
      )}
      {!attempt.mobile &&
        attempt.source === "gan" &&
        attempt.flow?.timed !== false && (
          <details className="clockReport">
            <summary>{t("Horodatage", "Timing data")}</summary>
            <ClockReport attempt={attempt} t={t} />
          </details>
        )}
    </section>
  );
}
