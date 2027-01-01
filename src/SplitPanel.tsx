import { useState, useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { rings } from "./cfop";
import { colorName } from "./Focus";
import { breakDown, longestSplit, practiceSplit } from "./splits";
import { format } from "./timer";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import type { Task } from "./catalog";

type Props = {
  attempt: Attempt;
  t: Translate;
  run: (task: Task) => void;
  seek?: (pos: number) => void;
  base?: string;
  onBase?: (v: string) => void;
};
export function SplitPanel({
  attempt,
  t,
  seek,
  run,
  base = "",
  onBase,
}: Props) {
  const [threshold, setThreshold] = useState(500);

  const [selected, select] = useState<number>();
  const report = useMemo(() => breakDown(attempt, base), [attempt, base]);
  const longest = useMemo(
    () => longestSplit(attempt, report),
    [attempt, report],
  );
  if (!report) return null;
  const { measured, interpolated, splits, ambiguous, included } = report;
  const split = selected === undefined ? longest : splits[selected];
  const task = split && practiceSplit(attempt, split);
  const phases = splits.map((s, i) => {
    const wait = s.start ? (s.intervals[0] ?? 0) : 0;
    return {
      ...s,
      wait,
      cumulative: splits.slice(0, i + 1).reduce((n, x) => n + x.ms, 0),
    };
  });
  const waiting = phases.reduce((n, x) => n + x.wait, 0);
  const moves = attempt.moves.length;
  const tm = (ms: number) =>
    measured ? (interpolated ? "≈" : "") + format(ms) : "—";
  const slowest = phases.reduce((a, b) => (a.wait > b.wait ? a : b));
  const shortcut = task && (
    <button className="practiceSplit" onClick={() => run(task)}>
      {t("Travailler", "Practice")} {task.section!.name}
      {split &&
        measured &&
        " · " + (interpolated ? "≈ " : "") + format(split.ms)}{" "}
      <ArrowRight />
    </button>
  );
  if (!seek) return shortcut;
  return (
    <section className="splits">
      <label>
        {t("Croix", "Cross")}
        <select
          aria-label={t("Couleur de la croix", "Cross colour")}
          value={base}
          onChange={(e) => {
            onBase?.(e.target.value);
            select(undefined);
          }}
        >
          <option value="">
            {t("Auto", "Auto")} · {colorName(report.base, t)}
          </option>
          {rings.map((r) => (
            <option key={r.base} value={r.base}>
              {colorName(r.base, t)} ({r.base})
            </option>
          ))}
        </select>
      </label>
      <small>
        {t("Découpage estimé", "Estimated splits")}
        {!base &&
          ambiguous &&
          t(" · couleur incertaine", " · uncertain colour")}
        {included.length > 0 && " · " + included.join(" + ")}
      </small>
      <div className="splitRow">
        <span>CFOP</span>
        <span
          title={t(
            "Intervalle avant le premier coup, estimation du temps de reconnaissance",
            "Estimated recognition time before the first move",
          )}
        >
          {t("Lecture ≈", "Read ≈")}
        </span>
        <span>{t("Exécution", "Execution")}</span>
        <span>{t("Étape", "Step")}</span>
        <span>{t("Cumul", "Elapsed")}</span>
        <span>{t("Coups", "Moves")}</span>
        <span>TPS</span>
      </div>
      {phases.map((item, i) => (
        <button
          className="splitRow"
          key={item.name}
          aria-pressed={split === splits[i]}
          disabled={!item.count}
          onClick={() => {
            select(i);
            seek(item.start);
          }}
        >
          <span>{item.caseId ?? item.name}</span>
          <span>{item.wait ? tm(item.wait) : "—"}</span>
          <span>{item.count ? tm(item.ms - item.wait) : "—"}</span>
          <span>{item.count ? tm(item.ms) : t("Saut", "Skip")}</span>
          <span>{tm(item.cumulative)}</span>
          <span>{item.count || "—"}</span>
          <span>
            {measured && item.ms > 0
              ? ((1000 * item.count) / item.ms).toFixed(2)
              : "—"}
          </span>
        </button>
      ))}
      <footer className="splitRow">
        <span>Total</span>
        <span>{tm(waiting)}</span>
        <span>{tm(attempt.ms - waiting)}</span>
        <span>{tm(attempt.ms)}</span>
        <span>—</span>
        <span>{moves}</span>
        <span>
          {measured && attempt.ms > 0
            ? ((1000 * moves) / attempt.ms).toFixed(2)
            : "—"}
        </span>
      </footer>
      {measured && slowest.wait > 0 && (
        <p className="splitNote">
          {t("Pause la plus longue avant une étape", "Longest transition")} ·{" "}
          <b>{slowest.caseId ?? slowest.name}</b> · {tm(slowest.wait)} s
        </p>
      )}
      {split && measured && (
        <small>
          {split.name} · {Math.round((split.ms / attempt.ms) * 100)} % ·{" "}
          {t("Intervalle max.", "Max gap")} {interpolated ? "≈ " : ""}
          {format(split.gap)} s
        </small>
      )}
      {split && measured && !interpolated && (
        <label className="pauseThreshold">
          {t("Pauses", "Pauses")} ≥
          <select
            value={threshold}
            aria-label={t("Seuil des pauses", "Pause threshold")}
            onChange={(e) => setThreshold(+e.target.value)}
          >
            {[200, 300, 400, 500, 750, 1000, 1500, 2000].map((n) => (
              <option key={n} value={n}>
                {n} ms
              </option>
            ))}
          </select>
          <b>{split.intervals.filter((ms) => ms >= threshold).length}</b>
        </label>
      )}
      {shortcut}
    </section>
  );
}
