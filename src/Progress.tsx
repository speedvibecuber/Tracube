import { Insights } from "./Insights";
import { breakDown } from "./splits";
import { useMemo, useState, type ReactNode } from "react";
import { History, ChevronDown, Timer } from "lucide-react";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { average, time } from "./analysis";
import { format } from "./timer";
import type { EventID } from "./events";
import { eventNames } from "./events";
import { EventIcon } from "./Session";
import { Stats, ExportCsv } from "./Stats";

type Series = { key: string; label: string; list: Attempt[] };
type Metric = 1 | 3 | 5 | 12 | 100;
const metrics: Metric[] = [1, 3, 5, 12, 100];
function Chart({
  list,
  detail,
  t,
}: {
  list: Attempt[];
  detail: (a: Attempt) => void;
  t: Translate;
}) {
  const [limit, range] = useState(list.length > 100 ? 100 : 0);
  const [cursor, point] = useState<number>();
  const scoreName =
    list[0].event === "333fm"
      ? t("Coups", "Moves")
      : list[0].event === "333mbf"
        ? t("Points", "Points")
        : "";
  const [scores, selectScore] = useState(!!scoreName);
  const [metric, choose] = useState<Metric>(1);
  const display = (ms: number) => (scores ? String(ms) : format(ms));
  const n = metric > list.length ? 1 : metric;
  const data = useMemo(() => {
    const rows = list.slice(0, limit || list.length);
    return rows
      .map((a, i) => {
        let y: number | undefined;
        if (scores) {
          if (a.penalty !== "DNF" && a.score !== undefined)
            y = a.multi ? a.score * 2 - a.multi.length : a.score;
        } else y = n === 1 ? time(a) : average(list.slice(i, i + n), n);
        return { a, x: list.length - i, y };
      })
      .reverse();
  }, [list, limit, n, scores]);
  const values = data
    .map((p) => p.y)
    .filter((y): y is number => Number.isFinite(y));
  const bottom = values.reduce((a, b) => Math.min(a, b), Infinity);
  const top = values.reduce((a, b) => Math.max(a, b), 0);
  const pad = Math.max(scores ? 1 : 100, (top - bottom) * 0.12);
  const low = scores ? Math.floor(bottom - pad) : Math.max(0, bottom - pad);
  const high = scores ? low + 4 * Math.ceil((top + pad - low) / 4) : top + pad;
  const x = (i: number) =>
    data.length === 1 ? 500 : (i / (data.length - 1)) * 1000;
  const y = (ms: number) => ((high - ms) / (high - low)) * 300;
  const index = Math.min(cursor ?? data.length - 1, data.length - 1);
  const item = data[index];
  let path = "",
    pen = false;
  const stride = Math.max(1, Math.ceil(data.length / 3000));
  for (let i = 0; i < data.length; i++) {
    const ms = data[i].y;
    if (ms === undefined || !Number.isFinite(ms)) {
      pen = false;
      continue;
    }
    if (pen && i % stride && i !== data.length - 1 && ms !== bottom) continue;
    path += (pen ? "L" : "M") + x(i).toFixed(2) + " " + y(ms).toFixed(2);
    pen = true;
  }
  const pos = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(
        data.length - 1,
        Math.round(((e.clientX - rect.left) / rect.width) * (data.length - 1)),
      ),
    );
  };
  const focus =
    item.y !== undefined && Number.isFinite(item.y) ? y(item.y) : undefined;
  return (
    <section className="plot">
      <div className="plotTools">
        <div>
          {scoreName && (
            <button aria-pressed={scores} onClick={() => selectScore(true)}>
              {scoreName}
            </button>
          )}
          {metrics
            .filter((m) => m <= list.length)
            .map((m) => (
              <button
                key={m}
                aria-pressed={!scores && m === n}
                onClick={() => {
                  choose(m);
                  selectScore(false);
                }}
              >
                {m === 1 ? t("Temps", "Single") : m === 3 ? "Mo3" : "Ao" + m}
              </button>
            ))}
        </div>
        {list.length > 20 && (
          <select
            aria-label={t("Période", "Range")}
            value={limit}
            onChange={(e) => {
              range(Number(e.target.value));
              point(undefined);
            }}
          >
            {[20, 50, 100, 0].map((l) => (
              <option key={l} value={l}>
                {l ? l + " " + t("derniers", "latest") : t("Tout", "All")}
              </option>
            ))}
          </select>
        )}
      </div>
      <button className="reading" onClick={() => detail(item.a)}>
        <span>#{item.x}</span>
        <b>{item.y === undefined ? "—" : display(item.y)}</b>
        <time>
          {new Date(item.a.date).toLocaleString(t("fr", "en"), {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </time>
      </button>
      {values.length ? (
        <div
          className="curve"
          role="slider"
          aria-label={t("Résolution", "Solve")}
          aria-valuenow={item.x}
          aria-valuetext={item.y === undefined ? "—" : display(item.y)}
          aria-valuemin={data[0].x}
          aria-valuemax={list.length}
          tabIndex={0}
          onPointerMove={(e) => point(pos(e))}
          onPointerDown={(e) => point(pos(e))}
          onClick={(e) => {
            if (e.detail) detail(item.a);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") detail(item.a);
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              point(
                Math.max(
                  0,
                  Math.min(
                    data.length - 1,
                    index + (e.key === "ArrowLeft" ? -1 : 1),
                  ),
                ),
              );
            }
          }}
        >
          {[0, 1, 2, 3, 4].map((k) => (
            <div key={k} className="axis" style={{ top: k * 25 + "%" }}>
              <small>{display(high - ((high - low) * k) / 4)}</small>
            </div>
          ))}
          <svg
            viewBox="0 0 1000 300"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="chartAccent">
                <stop stopColor="var(--accent)" />
                <stop offset="1" stopColor="var(--accentEnd)" />
              </linearGradient>
            </defs>
            <path
              d={path}
              stroke="url(#chartAccent)"
              fill="none"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          {data.length <= 150 &&
            data.map(
              (v, i) =>
                v.y !== undefined &&
                Number.isFinite(v.y) && (
                  <i
                    key={i}
                    style={{ left: x(i) / 10 + "%", top: y(v.y) / 3 + "%" }}
                  />
                ),
            )}
          <div className="cursor" style={{ left: x(index) / 10 + "%" }}>
            {focus !== undefined && <i style={{ top: focus / 3 + "%" }} />}
          </div>
          {[
            ...new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]),
          ].map((i) => (
            <small className="tick" key={i} style={{ left: x(i) / 10 + "%" }}>
              #{data[i].x}
            </small>
          ))}
        </div>
      ) : (
        <p>
          {t(
            "Aucun résultat valide pour cette période.",
            "No valid results for this range.",
          )}
        </p>
      )}
    </section>
  );
}

function Profile({ list, t }: { list: Attempt[]; t: Translate }) {
  const stats = useMemo(() => {
    const recent = list
      .filter((a) => isFinite(time(a)) && a.ms > 0)
      .slice(0, 50);
    const sensed = recent.filter(
      (a) =>
        a.moves.length && !a.manualStop && (!a.mobile || a.mobile.verified),
    );
    const total = recent.reduce((sum, a) => sum + time(a), 0);
    const phases = new Map<
      string,
      { count: number; ms: number; turns: number }
    >();
    for (const a of sensed) {
      const report = breakDown(a);
      if (!report?.measured) continue;
      for (const s of report.splits) {
        if (!s.count || !s.ms || s.name === "AUF") continue;
        const name = s.name.startsWith("F2L")
          ? "F2L"
          : s.name.replace("X-", "");
        const item = phases.get(name) ?? { count: 0, ms: 0, turns: 0 };
        item.count++;
        item.ms += s.ms;
        item.turns += s.count;
        phases.set(name, item);
      }
    }
    const ranked = [...phases]
      .filter(([, v]) => v.count >= 3)
      .map(([name, v]) => ({ name, rate: (v.turns * 1000) / v.ms }))
      .sort((a, b) => b.rate - a.rate);
    return {
      ranked,
      sensed: sensed.length,
      tps:
        sensed.reduce((sum, a) => sum + (a.moves.length * 1000) / a.ms, 0) /
        sensed.length,
      recent: recent.length,
      mean: total / recent.length,
      success: Math.round(
        (100 * list.filter((a) => a.penalty !== "DNF").length) / list.length,
      ),
    };
  }, [list]);
  return (
    <section className="solveProfile">
      <h3>{t("Profil de la série", "Series profile")}</h3>
      <div>
        <span>
          {t("Réussite", "Success")}
          <b>{stats.success} %</b>
        </span>
        <span>
          {t("Moyenne", "Mean")}
          <b>{stats.recent ? format(stats.mean) : "—"}</b>
        </span>
        <span>
          {t("TPS moyen", "Avg TPS")}
          <b>{stats.sensed ? stats.tps.toFixed(2) : "—"}</b>
        </span>
      </div>
      {stats.ranked.length >= 2 ? (
        <>
          {[stats.ranked[0], stats.ranked.at(-1)!].map((p, i) => (
            <p key={p.name}>
              {i
                ? t("À travailler", "To improve")
                : t("Point fort", "Strongest")}
              <b>
                {p.name} · {p.rate.toFixed(2)} TPS
              </b>
            </p>
          ))}
        </>
      ) : null}
    </section>
  );
}
export function Progress({
  session,
  event,
  series,
  detail,
  t,
  averages,
  globalSolves,
  change,
  openHistory,
}: {
  event: EventID;
  session: ReactNode;
  series: Series[];
  detail: (a: Attempt) => void;
  t: Translate;
  averages: (a: Attempt[]) => ReactNode;
  globalSolves: Attempt[];
  change: () => void;
  openHistory: () => void;
}) {
  const [selected, pick] = useState("");
  const available = series.filter((s) => s.list.length);
  const active =
    available.find((s) => s.key === selected) ??
    available.find((s) => s.key === "regular") ??
    available.find((s) => s.key === "manual") ??
    available.find((s) => s.key === "free") ??
    available[0] ??
    series[0];
  const { list, label } = active;
  const [showGlobal, toggle] = useState(false);
  const global = showGlobal && event === "333" && globalSolves.length > 0;
  return (
    <main className="sub progress">
      <div className="row">
        <h1>{t("Progression", "Progress")}</h1>
        <div className="chartActions">
          <button className="border" onClick={openHistory}>
            <History />
            {t("Historique", "History")}
          </button>
          <ExportCsv all={global ? globalSolves : list} t={t} />
        </div>
      </div>
      <div className="seriesHead">
        {event === "333" && globalSolves.length > 0 && (
          <button
            className="allSessions"
            aria-pressed={global}
            onClick={() => toggle(!global)}
          >
            {t("Profil global", "Global profile")}
          </button>
        )}
        {!global && session}
        <button
          onClick={() => {
            toggle(false);
            change();
          }}
        >
          <EventIcon id={event} />
          {eventNames[event]}
          <ChevronDown />
        </button>
        {!global && available.some((s) => s.key !== "manual") && (
          <select
            aria-label={t("Série", "Series")}
            value={active.key}
            onChange={(e) => {
              pick(e.target.value);
              toggle(false);
            }}
          >
            {series
              .filter((s) => s.key === "manual" || s.list.length)
              .map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
          </select>
        )}
      </div>
      {global ? (
        <article key="global">
          <div className="row">
            <h3>3×3 · {t("Toutes les sessions", "All sessions")}</h3>
            {averages(globalSolves)}
          </div>
          <Chart list={globalSolves} detail={detail} t={t} />
          <div className="reportBody">
            <Insights list={globalSolves} t={t} global />
          </div>
        </article>
      ) : !list.length ? (
        <div className="firstSolve">
          <h2>
            {t("Aucun temps en ", "No solves for ")}
            {eventNames[event]}
          </h2>
          <a href="#timer">
            <Timer />
            {t("Ouvrir le chrono", "Open timer")}
          </a>
        </div>
      ) : (
        <article key={active.key}>
          <div className="row">
            <h3>
              {label.replace(eventNames[event] + " · ", "")}
              <span className="count">{list.length}</span>
            </h3>
            {averages(list)}
          </div>
          <Chart list={list} detail={detail} t={t} />
          <div className="reportBody">
            <Profile list={list} t={t} />
            <Stats list={list} t={t} />
            <Insights list={list} t={t} />
          </div>
        </article>
      )}
    </main>
  );
}
