import { useId, useMemo } from "react";
import type { Widget } from "./layout";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { time, eligible, average } from "./analysis";
import { format } from "./timer";

export function histogram(values: number[], bins = 10) {
  const counts = Array<number>(bins).fill(0);
  let low = Infinity,
    high = -Infinity;
  for (const v of values) {
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  for (const value of values)
    counts[
      high === low
        ? Math.floor(bins / 2)
        : Math.min(bins - 1, Math.floor((bins * (value - low)) / (high - low)))
    ]++;
  return { counts, low, high };
}
function Meter({
  label,
  value,
  progress,
}: {
  label: string;
  value: string;
  progress: number;
}) {
  return (
    <div className="progressLine">
      <span>{label}</span>
      <b>{value}</b>
      <meter min={0} max={1} value={Math.min(1, progress)} aria-label={label} />
    </div>
  );
}
function Bars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="barPlot">
      {values.map((v, i) => (
        <span
          key={i}
          style={{ height: (100 * v) / max + "%" }}
          title={labels[i]}
          aria-label={labels[i]}
        />
      ))}
    </div>
  );
}
function TrendGraph({ attempts, t }: { attempts: Attempt[]; t: Translate }) {
  const gradient = useId();
  const lines = useMemo(() => {
    const list = attempts.slice().reverse();
    const values = list.map(time);
    const valid = values.filter(Number.isFinite);
    const { low, high } = histogram(valid);
    const x = (i: number) => 3 + (234 * i) / Math.max(1, list.length - 1);
    const y = (n: number) =>
      6 + (high === low ? 31 : (62 * (high - n)) / (high - low));
    // Full sessions can contain years of history. Bound the SVG work
    // while keeping the first, last and extreme times at their true positions.
    const minimum = values.indexOf(low),
      maximum = values.indexOf(high),
      latest = values.lastIndexOf(valid.at(-1)!);
    const stride = Math.max(1, Math.ceil(list.length / 1200));
    const lines = [1, 5, 12].map((n) =>
      list.flatMap((a, i) => {
        if (
          i % stride &&
          i !== list.length - 1 &&
          i !== minimum &&
          i !== maximum &&
          i !== latest
        )
          return [];
        const value =
          n === 1
            ? time(a)
            : i >= n - 1
              ? average(list.slice(i + 1 - n, i + 1), n === 5 ? 5 : 12)
              : undefined;
        return value !== undefined && Number.isFinite(value)
          ? [[x(i), y(value), value]]
          : [];
      }),
    );
    return lines.map((points) => ({
      points,
      coords: points
        .map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2))
        .join(" "),
    }));
  }, [attempts]);
  const singles = lines[0].points;
  const inks = ["var(--accent)", "var(--accentEnd)", "var(--mint, #74debf)"];
  return (
    <a
      className="trace seriesPlot"
      href="#progress"
      title={t("Tendance", "Trend")}
    >
      <svg
        viewBox="0 0 240 76"
        preserveAspectRatio="none"
        role="img"
        aria-label={t("Évolution des temps", "Solve trend")}
      >
        <defs>
          <linearGradient id={gradient + "-line"}>
            <stop stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--accentEnd)" />
          </linearGradient>
          <linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".24" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[8, 28, 48, 68].map((v) => (
          <path
            key={v}
            d={"M0 " + v + "h240"}
            stroke="var(--line)"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="3 4"
          />
        ))}
        <polygon
          points={
            singles[0][0] +
            ",76 " +
            lines[0].coords +
            " " +
            singles.at(-1)![0] +
            ",76"
          }
          fill={"url(#" + gradient + ")"}
        />
        {lines.map((l, i) => (
          <polyline
            vectorEffect="non-scaling-stroke"
            key={i}
            points={l.coords}
            fill="none"
            stroke={i ? inks[i] : "url(#" + gradient + "-line)"}
            strokeLinejoin="round"
            strokeWidth={i ? 2 : 1.45}
          />
        ))}
        {singles.map(([cx, cy, value], i, points) => {
          const latest = i === points.length - 1;
          if (!latest && points.length > 64) return null;
          return (
            <path
              key={cx}
              d={`M${cx} ${cy}h0.001`}
              fill="none"
              stroke="currentColor"
              strokeWidth={latest ? 5 : 3}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            >
              <title>{format(value)}</title>
            </path>
          );
        })}
      </svg>
      <div className="plotLegend">
        {[t("Temps", "Times"), "Ao5", "Ao12"].map(
          (n, i) =>
            lines[i].points.length > 1 && (
              <span key={n} style={{ color: inks[i] }}>
                {n}
              </span>
            ),
        )}
      </div>
    </a>
  );
}
export function PanelData({
  item,
  manual,
  t,
}: {
  item: Widget;
  manual: Attempt[];
  t: Translate;
}) {
  const { id, limit, seconds = 15, quota = 20 } = item;
  const data = useMemo(() => {
    const filtered = manual.filter(eligible);
    if (id === "goals") {
      const start = new Date().setHours(0, 0, 0, 0);
      return filtered.filter((a) => a.date >= start);
    }
    const n = limit ?? (id === "last" ? 12 : id === "trend" ? 50 : 0);
    return n ? filtered.slice(0, n) : filtered;
  }, [manual, id, limit, id === "goals" ? new Date().toDateString() : ""]);
  const values = data.map(time).filter(Number.isFinite);
  const threshold = seconds * 1000;
  const sub = (ms: number) =>
    values.reduce((sum, v) => sum + Number(v < ms), 0);
  if (id === "goals") {
    const good = sub(threshold),
      target = item.subCount ?? Math.ceil(quota / 2);
    const recent = average(data, 5);
    return (
      <div className="meters">
        <Meter
          label={t("Aujourd’hui", "Today")}
          value={data.length + " / " + quota}
          progress={data.length / quota}
        />
        <Meter
          label={"Sub " + seconds + " s"}
          value={good + " / " + target}
          progress={good / target}
        />
        <Meter
          label={"Ao5 · " + (item.ao5 ?? seconds) + " s"}
          value={recent === undefined ? "—" : format(recent)}
          progress={recent ? ((item.ao5 ?? seconds) * 1000) / recent : 0}
        />
        {data.length > 0 && (
          <div className="dayInfo">
            <div>
              {t("Temps cumulé", "Total time")}
              <b>{format(values.reduce((sum, v) => sum + v, 0))}</b>
            </div>
            <div>
              Sub {seconds}
              <b>{Math.round((100 * good) / data.length)} %</b>
            </div>
          </div>
        )}
      </div>
    );
  }
  if (!values.length || (id === "trend" && values.length < 2))
    return (
      <small className={id === "trend" ? "emptyTrend" : undefined}>
        {id === "trend"
          ? t("Dès deux temps valides", "After two valid solves")
          : t("Aucun temps valide", "No valid solves")}
      </small>
    );
  if (id === "trend") return <TrendGraph attempts={data} t={t} />;
  if (id === "ladder")
    return (
      <div className="meters">
        {(
          item.thresholds ?? [0.6, 0.8, 1, 1.2, 1.4].map((f) => seconds * f)
        ).map((value) => {
          const ms = Math.round(value * 1000),
            count = sub(ms);
          return (
            <Meter
              key={ms}
              label={"Sub " + ms / 1000}
              value={
                count + " · " + Math.round((count / data.length) * 100) + " %"
              }
              progress={count / data.length}
            />
          );
        })}
      </div>
    );
  const { counts, low, high } = histogram(values);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (id === "summary") {
    const sorted = values.slice().sort((a, b) => a - b);
    const med =
      (sorted[Math.floor((sorted.length - 1) / 2)] +
        sorted[Math.floor(sorted.length / 2)]) /
      2;
    const deviation = Math.sqrt(
      values.reduce((sum, n) => sum + (n - mean) ** 2, 0) / values.length,
    );
    const rows = [
      [t("Moyenne", "Mean"), format(mean)],
      [t("Médiane", "Median"), format(med)],
      [t("Écart type", "Std. dev."), format(deviation)],
      ["DNF", data.length - values.length],
      ["+2", data.filter((a) => a.penalty === "+2").length],
      [t("Valides", "Valid"), values.length],
      [t("Total", "Total"), format(values.reduce((sum, v) => sum + v, 0))],
      [t("Meilleur", "Best"), format(low)],
      [t("Pire", "Worst"), format(high)],
    ];
    return (
      <div className="miniMetrics">
        {rows.map(([key, v]) => (
          <div key={key}>
            {key}
            <b>{v}</b>
          </div>
        ))}
      </div>
    );
  }
  const dist = id === "distribution";
  const bars = dist ? counts : values.slice().reverse();
  return (
    <>
      <Bars
        values={bars}
        labels={
          dist
            ? counts.map(
                (n, i) =>
                  format(low + ((high - low) * i) / counts.length) +
                  " – " +
                  format(low + ((high - low) * (i + 1)) / counts.length) +
                  " · " +
                  n,
              )
            : bars.map(format)
        }
      />
      <div className="barLabels">
        <span>{format(low)}</span>
        <b>Ø {format(mean)}</b>
        <span>{format(high)}</span>
      </div>
    </>
  );
}
