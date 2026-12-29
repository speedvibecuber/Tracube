import { Download } from "lucide-react";
import type { Attempt } from "./training";
import { average, csv, time } from "./analysis";
import { format } from "./timer";
import type { Translate } from "./Replay";
import { Trace } from "./Sillage";
export function ExportCsv({ all, t }: { all: Attempt[]; t: Translate }) {
  return (
    <button
      className="exportCsv"
      disabled={!all.length}
      title={t("Exporter tous les essais", "Export all attempts")}
      onClick={() => {
        const url = URL.createObjectURL(
          new Blob([csv(all)], { type: "text/csv;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download =
          "tracube-" + new Date().toISOString().slice(0, 10) + ".csv";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }}
    >
      <Download /> CSV
    </button>
  );
}
export function Stats({ list, t }: { list: Attempt[]; t: Translate }) {
  const times = list.map(time).filter(Number.isFinite);
  if (!times.length) return null;
  const sorted = times.slice().sort((x, y) => x - y);
  const quantile = (p: number) => {
    const index = (sorted.length - 1) * p;
    const a = sorted[Math.floor(index)];
    return Math.round(a + (sorted[Math.ceil(index)] - a) * (index % 1));
  };
  return (
    <div className="stats">
      {times.length > 1 && (
        <div
          className="miniTrend"
          title={t("20 derniers temps valides", "Last 20 valid times")}
        >
          <Trace times={times} />
        </div>
      )}
      <div>
        <small>{t("Meilleur", "Best")}</small>
        <b>{format(sorted[0])}</b>
      </div>
      <div>
        <small>{t("Médiane", "Median")}</small>
        <b>{format(quantile(0.5))}</b>
      </div>
      {times.length >= 4 && (
        <div title={t("Écart interquartile", "Interquartile range")}>
          <small>{t("Dispersion", "Spread")}</small>
          <b>{format(quantile(0.75) - quantile(0.25))}</b>
        </div>
      )}
      {([3, 50, 100, 1000] as const).map((n) => {
        if (list.length < n) return null;
        const value = average(list, n);
        return (
          <div key={n}>
            <small>
              {n === 3 ? "Mo" : "Ao"}
              {n}
            </small>
            <b>{value === undefined ? "—" : format(value)}</b>
          </div>
        );
      })}
    </div>
  );
}
