import { caseLabel } from "./infinite";
import { useEffect, useState, type ReactNode } from "react";
import { RotateCcw, SlidersHorizontal, Eye, Pause, Play } from "lucide-react";
import type { InfiniteOptions, Infinite } from "./infinite";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { time } from "./analysis";
import { format } from "./timer";
import { faces } from "./cube";
export function FlowOptions({
  config,
  t,
  submit,
}: {
  config: InfiniteOptions;
  t: Translate;
  submit: (value: InfiniteOptions) => void;
}) {
  const [value, set] = useState(config);
  return (
    <form
      className="flowSettings"
      onSubmit={(e) => {
        e.preventDefault();
        submit(value);
      }}
    >
      <label>
        {t("Emplacements", "Slots")}
        <select
          value={value.mode}
          onChange={(e) =>
            set({ ...value, mode: e.target.value as InfiniteOptions["mode"] })
          }
        >
          <option value="all">{t("Les quatre", "All four")}</option>
          <option value="three">{t("Sans BL", "Exclude BL")}</option>
          <option value="ru">2-gen · R U</option>
        </select>
      </label>
      <label>
        {t("Défi", "Time attack")}
        <select
          value={value.limit}
          onChange={(e) => set({ ...value, limit: +e.target.value })}
        >
          <option value={0}>{t("Sans limite", "Unlimited")}</option>
          {[1, 3, 5].map((n) => (
            <option key={n} value={n * 60}>
              {n} min
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Chrono par insertion", "Time each insertion")}
        <input
          type="checkbox"
          checked={value.timed}
          onChange={(e) => set({ ...value, timed: e.target.checked })}
        />
      </label>
      <label>
        {t("Régénération différée", "Delayed regeneration")}
        <input
          type="checkbox"
          checked={value.delayed}
          onChange={(e) => set({ ...value, delayed: e.target.checked })}
        />
      </label>
      <small>
        {t(
          "La paire insérée reste en place jusqu’à la suivante.",
          "Keep the inserted pair in place until the next one.",
        )}
      </small>
      <button className="primary">{t("Nouvelle série", "New set")}</button>
    </form>
  );
}
const qtm = (a: Attempt) =>
  a.moves.reduce((n, m) => n + (m.move.endsWith("2") ? 2 : 1), 0);
export function FlowReview({
  rows,
  t,
  detail,
}: {
  rows: Attempt[];
  t: Translate;
  detail: (a: Attempt) => void;
}) {
  const [filter, choose] = useState("");
  const [sort, order] = useState("count");
  const data = new Map<string, Attempt[]>();
  for (const a of rows) {
    if (!a.flow) continue;
    const key = caseLabel(a)!;
    if (!data.has(key)) data.set(key, []);
    data.get(key)!.push(a);
  }
  if (!data.size) return null;
  const groups = [...data].map(([key, list]) => {
    const times = list.filter(
      (a) =>
        !a.assisted &&
        a.flow?.timed &&
        a.ms > 0 &&
        a.clock !== "estimated" &&
        a.clock !== "unavailable" &&
        a.penalty !== "DNF",
    );
    return {
      key,
      count: list.length,
      moves: list.reduce((n, a) => n + qtm(a), 0) / list.length,
      mean: times.length
        ? times.reduce((n, a) => n + time(a), 0) / times.length
        : 0,
    };
  });
  groups.sort((a, b) =>
    sort === "count"
      ? b.count - a.count
      : sort === "moves"
        ? b.moves - a.moves
        : b.mean - a.mean,
  );
  return (
    <div className="pairReview">
      <label>
        {t("Trier par", "Sort by")}
        <select value={sort} onChange={(e) => order(e.target.value)}>
          <option value="count">{t("Fréquence", "Frequency")}</option>
          <option value="moves">{t("Coups", "Moves")}</option>
          <option value="mean">{t("Temps", "Time")}</option>
        </select>
      </label>
      <div>
        <span>{t("Paire", "Pair")}</span>
        <span>{t("Essais", "Tries")}</span>
        <span>Ø QTM</span>
        <span>Ø s</span>
      </div>
      {groups.map((g) => (
        <button
          key={g.key}
          aria-pressed={filter === g.key}
          onClick={() => choose(filter === g.key ? "" : g.key)}
        >
          <span>{g.key}</span>
          <span>{g.count}</span>
          <span>{g.moves.toFixed(1)}</span>
          <span>{g.mean ? format(g.mean) : "—"}</span>
        </button>
      ))}
      <small>
        {t(
          "Temps moyens hors aides, DNF et estimations.",
          "Mean times exclude hints, DNFs and estimates.",
        )}
      </small>
      {(data.get(filter) ?? rows).map((a) => (
        <button key={a.id} onClick={() => detail(a)}>
          <span>{caseLabel(a)}</span>
          <span>{a.assisted ? t("Aide", "Hint") : <Play />}</span>
          <span>{qtm(a)}</span>
          <span>
            {a.clock === "unavailable"
              ? "—"
              : (a.clock === "estimated" ? "≈" : "") + format(time(a))}
          </span>
        </button>
      ))}
    </div>
  );
}
export function InfinitePanel({
  flow,
  t,
  picker,
  cube,
  recenter,
  sim,
  move,
  settings,
  history,
  again,
  paused,
  toggle,
  exit,
  latest,
}: {
  flow: Infinite;
  t: Translate;
  picker: ReactNode;
  cube: ReactNode;
  recenter: ReactNode;
  sim: boolean;
  move: (m: string) => void;
  settings: () => void;
  history: ReactNode;
  again: () => void;
  paused: boolean;
  toggle: () => void;
  exit: () => void;
  latest?: Attempt;
}) {
  const [, refresh] = useState(0);
  const now = performance.now();
  const left = flow.remaining(now);
  const start = flow.moves[0]?.at;
  const done = left === 0;
  useEffect(() => {
    if (
      paused ||
      done ||
      (!flow.options.limit && (!flow.options.timed || start === undefined))
    )
      return;
    const id = setInterval(
      () => refresh((i) => i + 1),
      start === undefined ? 250 : 60,
    );
    return () => clearInterval(id);
  }, [flow, paused, done, start]);
  const row = latest ?? flow.last;
  const visible = !!row && row.id === flow.last?.id;
  const [show, setShow] = useState<MoveList>();
  const hint = show?.initial === flow.moves;
  const reveal = () => {
    if (hint) {
      setShow(undefined);
      return;
    }
    flow.assisted = true;
    setShow({ initial: flow.moves });
  };
  return (
    <>
      <main className="infinity">
        <div className="flowTitle">
          {picker}
          <button onClick={settings} title={t("Options F2L", "F2L options")}>
            <SlidersHorizontal />
          </button>
        </div>
        <div className="flowBody">
          <div className="flowCube">
            {cube}
            {recenter}
          </div>
          <section className="flowScore">
            <div className="flowSlots">
              {flow.active.map((s) => (
                <span
                  key={s}
                  data-held={flow.held.includes(s)}
                  data-last={flow.last?.flow?.slots.includes(s)}
                >
                  {s}
                </span>
              ))}
            </div>
            <div className="flowCount" aria-live="polite">
              <b>{flow.count}</b>{" "}
              {flow.count < 2 ? t("paire", "pair") : t("paires", "pairs")}
            </div>
            {Number.isFinite(left) && (
              <strong>
                {done
                  ? t("Défi terminé", "Time’s up")
                  : Math.ceil(left / 1000) + " s"}
              </strong>
            )}
            <div className="flowTime">
              {flow.options.timed && (
                <span>
                  {start !== undefined && !done
                    ? format(flow.elapsed(now))
                    : visible && row?.clock !== "unavailable"
                      ? (row?.clock === "estimated" ? "≈ " : "") +
                        format(row!.ms)
                      : "—"}
                </span>
              )}
              <small>
                {flow.moves.length || flow.last?.moves.length || 0}{" "}
                {t("gestes", "moves")}
              </small>
            </div>
            <small className="flowInstruction">
              {done
                ? t("Série terminée", "Set complete")
                : paused
                  ? t("En pause", "Paused")
                  : !flow.cross
                    ? t(
                        "Rétablissez la croix blanche.",
                        "Restore the white cross.",
                      )
                    : flow.blocked
                      ? t(
                          "Rétablissez la paire protégée.",
                          "Restore the protected pair.",
                        )
                      : flow.outsideRU
                        ? t(
                            "Hors R/U · essai assisté",
                            "Outside R/U · assisted attempt",
                          )
                        : flow.options.mode === "ru"
                          ? t(
                              "Seulement R et U · FR ou BR",
                              "Only R and U · FR or BR",
                            )
                          : t(
                              "Insérez une paire au choix sur le cube à l’écran.",
                              "Insert any pair on the on-screen cube.",
                            )}
            </small>
            {!done && (
              <div className="flowActions">
                <button onClick={toggle}>
                  {paused ? <Play /> : <Pause />}
                  {paused ? t("Reprendre", "Resume") : "Pause"}
                </button>
                <button disabled={paused} aria-pressed={hint} onClick={reveal}>
                  <Eye />
                  {t("Indice", "Hint")}
                </button>
              </div>
            )}
            {hint && (
              <code className="pairHint">
                {flow.hint.join(" ") ||
                  t("Essayez une autre paire.", "Try another pair.")}
              </code>
            )}
            {sim && !done && (
              <div className="keys">
                {[...faces].map((f) => (
                  <div key={f}>
                    {["", "'", "2"].map((s) => (
                      <button
                        key={s}
                        disabled={paused}
                        onClick={() => move(f + s)}
                      >
                        {f + s}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <small>
              {sim
                ? t("Simulateur · hors records", "Simulator · no records")
                : t(
                    "GAN · suivez les couleurs à l’écran",
                    "GAN · follow the on-screen colours",
                  )}
            </small>
          </section>
        </div>
      </main>
      <footer>
        {history}
        <div>
          <button onClick={again}>
            <RotateCcw />
            {t("Nouvelle série", "New set")}
          </button>
          <button onClick={exit}>{t("Quitter", "Exit")}</button>
        </div>
      </footer>
    </>
  );
}
type MoveList = { initial: Infinite["moves"] };
