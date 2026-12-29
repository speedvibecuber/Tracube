import { useEffect, useMemo, useState } from "react";
import { Play, Pause, ChevronLeft, ChevronRight } from "lucide-react";
import { apply } from "./cube";
import { SplitPanel } from "./SplitPanel";
import type { Task } from "./catalog";
import { Cube } from "./Cube";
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
}: {
  attempt: Attempt;
  t: Translate;
  run: (task: Task) => void;
}) {
  const { moves, initial } = attempt;
  const offsets = useMemo(() => replayTimes(attempt), [attempt]);
  const [pos, seek] = useState(0),
    [speed, rate] = useState(1),
    [playing, play] = useState(false);
  const end = pos === moves.length;
  useEffect(() => {
    if (!playing || end) return;
    const interval = pos ? offsets[pos] - offsets[pos - 1] : 0;
    const handle = setTimeout(() => {
      seek(pos + 1);
      if (pos + 1 === moves.length) play(false);
    }, interval / speed);
    return () => clearTimeout(handle);
  }, [pos, speed, playing, moves, end, offsets]);
  const go = (i: number) => {
    play(false);
    seek(i);
  };
  return (
    <section className="replay">
      <Cube
        label="3D"
        state={apply(
          moves.slice(0, pos).map((m) => m.move),
          initial,
        )}
      />
      <div className="row">
        {pos} / {moves.length}
        <strong>{moves[pos - 1]?.move}</strong>
        {attempt.clock === "unavailable"
          ? "—"
          : (end && attempt.clock === "estimated" ? "≈ " : "") +
            format(pos ? offsets[pos - 1] : 0)}
      </div>
      <input
        aria-label={t("Curseur", "Seek")}
        type="range"
        min={0}
        max={moves.length}
        value={pos}
        onChange={(e) => go(+e.target.value)}
      />
      <div className="row">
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
      {attempt.caseId === "3×3" && (
        <SplitPanel attempt={attempt} t={t} seek={go} run={run} />
      )}
      {attempt.source === "gan" && attempt.flow?.timed !== false && (
        <ClockReport attempt={attempt} t={t} />
      )}
    </section>
  );
}
