import { usePanelFit } from "./usePanelFit";
import { PanelData } from "./Panels";
import { Arrange, Preferences } from "./Arrange";

import { PuzzleView } from "./Session";
import { localCube, type EventID } from "./events";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  SlidersHorizontal,
  Shuffle,
  Bluetooth,
  Search,
  Plus,
  Target,
  ChartColumn,
  ChartNoAxesColumn,
  Layers,
  ChartBar,
  ArrowDown,
  ArrowUp,
  Minus,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Grid2x2,
  Pin,
  RotateCcw,
  History,
  ChartNoAxesCombined,
  Box,
  List,
  Gauge,
  Split,
} from "lucide-react";
import { solved } from "./cube";
import { average, time, eligible } from "./analysis";
import { format } from "./timer";
import { useWidgetDrag } from "./useWidgetDrag";
import { Cube, CubeNet } from "./Cube";
import { Trace } from "./Sillage";
import { Timeline } from "./Timeline";
import { trend } from "./Studio";
import {
  setStyle,
  canPlace,
  layout,
  preview,
  move,
  type Lane,
  type Layouts,
  type Widget,
  type Panel,
} from "./layout";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";

function names(t: Translate) {
  return {
    scramble: t("Mélange", "Scramble"),
    goals: t("Objectifs", "Goals"),
    distribution: t("Distribution", "Distribution"),
    summary: t("Bilan de série", "Summary"),
    ladder: t("Paliers", "Time thresholds"),
    last: t("Temps récents", "Recent bars"),
    cube: t("Aperçu 3D", "3D preview"),
    means: t("Moyennes", "Averages"),
    recent: t("Derniers temps", "Recent solves"),
    stats: t("Statistiques", "Statistics"),
    net: t("Aperçu 2D", "2D preview"),
    trend: t("Tendance", "Trend"),
    splits: t("Détails", "Details"),
    connected: t("Cube connecté", "Smart cube"),
  };
}
function toggleLabel(w: Widget, t: Translate, label: string) {
  return (
    (w.minimized ? t("Développer", "Expand") : t("Réduire", "Minimize")) +
    " · " +
    label
  );
}
const windows = [1, 5, 12, 50, 100];
const icons = {
  scramble: Shuffle,
  cube: Box,
  means: Gauge,
  recent: History,
  stats: List,
  net: Grid2x2,
  trend: ChartNoAxesCombined,
  splits: Split,
  connected: Bluetooth,
  goals: Target,
  distribution: ChartColumn,
  summary: Layers,
  ladder: ChartBar,
  last: ChartNoAxesColumn,
};

export function ModelPicker({
  model,
  set,
  t,
}: {
  model: string;
  set: (value: string) => void;
  t: Translate;
}) {
  return (
    <label>
      {t("Modèle du cube", "Cube model")}
      <select value={model} onChange={(e) => set(e.target.value)}>
        <option value="speed">Speed</option>
        <option value="classic">{t("Classique", "Classic")}</option>
      </select>
    </label>
  );
}

type PreviewProps = Pick<Props, "event" | "mix" | "step" | "state" | "t">;

function WidgetSample({ id, source }: { id: Panel; source: PreviewProps }) {
  const { t, event, mix, step, state } = source;
  switch (id) {
    case "scramble":
      return (
        <span className="sampleMix">
          R U2 L’ F<br />
          D2 R’ B U
        </span>
      );
    case "connected":
      return (
        <span className="pairSample">
          <Cube state={solved} label="" interactive={false} />
          <Bluetooth />
        </span>
      );
    case "cube":
    case "net":
      if (!localCube(event))
        return (
          <PuzzleView
            event={event}
            net={id === "net"}
            alg={mix.slice(0, step).join(" ")}
            t={t}
          />
        );
      return id === "net" ? (
        <CubeNet state={state} label="" />
      ) : (
        <Cube state={state} label="" interactive={false} />
      );
    case "trend":
      return (
        <Trace
          times={[18, 20, 19, 17, 20, 18, 19, 18, 17, 19, 16, 18, 15, 16, 15]}
        />
      );
    case "means":
      return (
        <span className="sampleMeans">
          <span>
            Ao5<b>18.52</b>
          </span>
          <span>
            Ao12<b>19.04</b>
          </span>
        </span>
      );
    case "splits":
      return (
        <span className="sampleSplits">
          {["Cross", "F2L", "OLL", "PLL"].map((phase, i) => (
            <span key={phase}>
              {phase}
              <i style={{ width: [19, 49, 32, 14][i] }} />
            </span>
          ))}
        </span>
      );
    case "goals":
    case "ladder":
      return (
        <span className="sampleMeter">
          {[80, 45, 65].map((n) => (
            <i key={n} style={{ width: n + "%" }} />
          ))}
        </span>
      );
    case "last":
    case "distribution":
      return (
        <span className="sampleBars">
          {(id === "last"
            ? [54, 61, 83, 42, 68, 88, 60, 74, 51]
            : [15, 28, 58, 77, 91, 65, 41, 20, 6]
          ).map((v, i) => (
            <i key={i} style={{ height: v + "%" }} />
          ))}
        </span>
      );
    case "summary":
    case "stats":
      return (
        <span className="sampleTable">
          <span>Ao5</span>18.52<b>16.12</b>
          <span>Ao12</span>19.04<b>17.09</b>
        </span>
      );
    case "recent":
      return (
        <span className="sampleTable">
          {[
            ["12", "17.22", "18.52"],
            ["11", "19.33", "18.46"],
            ["10", "18.90", "18.91"],
          ].map(([n, time, avg]) => (
            <span key={n} className="sampleRow">
              <span>{n}</span>
              {time}
              <span>{avg}</span>
            </span>
          ))}
        </span>
      );
  }
}

export function WidgetEditor({
  layouts,
  save,
  t,
  children,
  source,
}: {
  source: PreviewProps;
  layouts: Layouts;
  save: (layouts: Layouts) => void;
  t: Translate;
  children: ReactNode;
}) {
  const [query, search] = useState("");
  const mode = layouts.current;
  const items = layouts[mode];
  const labels = names(t);
  const descriptions = {
    scramble: t(
      "Séquence et commandes du mélange",
      "Move sequence and scramble controls",
    ),
    goals: t("Volume et temps cible du jour", "Daily count and time targets"),
    distribution: t("Répartition par durée", "Time histogram"),
    summary: t("Médiane, dispersion et DNF", "Median, spread and DNFs"),
    ladder: t("Part des temps sous chaque seuil", "Solve rates by threshold"),
    last: t("Un bâton par résolution", "One bar per solve"),
    cube: t("Mélange interactif", "Interactive scramble"),
    means: t("Ao5, Ao12, moyenne et PB", "Ao5, Ao12 and personal best"),
    recent: t("Historique de la session", "Session history"),
    net: t("Les six faces à plat", "All six faces unfolded"),
    trend: t("Courbe dès deux temps", "Graph after two solves"),
    stats: t(
      "Moyennes et records dès un temps",
      "Averages and bests after a solve",
    ),
    connected: t(
      "Suivi 3D et mélange guidé",
      "3D tracking and guided scramble",
    ),
    splits: t("Détail d’un 3×3 connecté", "Breakdown of a smart 3×3 solve"),
  };
  const lanes = {
    left: t("Gauche", "Left"),
    center: t("Centre", "Centre"),
    right: t("Droite", "Right"),
    top: t("Au-dessus du chrono", "Above timer"),
    bottom: t("Sous le chrono", "Below timer"),
  };
  const update = (next: Widget[]) => save({ ...layouts, [mode]: next });
  const clean = (value: string) =>
    value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
  const results = items.filter(({ id }) =>
    clean(labels[id] + " " + descriptions[id]).includes(clean(query)),
  );
  return (
    <div className="widgetEditor">
      <div className="planPane">
        <div className="presets">
          {(["simple", "full"] as const).map((id) => (
            <button
              key={id}
              aria-pressed={id === mode}
              onClick={() => save({ ...layouts, current: id })}
            >
              {id === "simple" ? "Simple" : t("Complet", "Full")}
            </button>
          ))}
          <button
            title={t("Réinitialiser cette disposition", "Reset this layout")}
            onClick={() =>
              save(
                setStyle(
                  { ...layouts, [mode]: layout(mode) },
                  {
                    left: "start",
                    right: "start",
                    flat: false,
                    clock: 100,
                    rail: 20,
                  },
                ),
              )
            }
          >
            <RotateCcw />
          </button>
        </div>
        <Arrange
          key={mode}
          layouts={layouts}
          save={save}
          labels={labels}
          lanes={lanes}
          t={t}
        />
        {children}
      </div>
      <div className="inventory" key={mode}>
        <div className="galleryIntro">
          <label className="searchBox">
            <Search />
            <input
              type="search"
              placeholder={t("Filtrer les widgets", "Filter widgets")}
              aria-label={t("Filtrer les widgets", "Filter widgets")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <span>
            {t("Affichés", "Visible")} · {items.filter((w) => w.visible).length}
            /{items.length}
          </span>
          <span>{t("Temps d’exemple", "Sample times")}</span>
        </div>
        {!results.length && (
          <p>{t("Aucun widget trouvé.", "No matching widgets.")}</p>
        )}
        {results.map((item) => {
          const { id, lane, pinned, size, visible } = item;
          const label = labels[id];
          const patch = (p: Partial<Widget>) =>
            update(items.map((w) => (w.id === id ? { ...w, ...p } : w)));
          const siblings = items.filter((w) => w.visible && w.lane === lane);
          const index = siblings.indexOf(item);
          return (
            <div
              key={id}
              className="widgetChoice"
              data-panel={id}
              data-enabled={visible}
            >
              <div className="widgetInfo">
                <label>
                  <span className="widgetSample" aria-hidden>
                    <WidgetSample id={id} source={source} />
                  </span>
                  <span className="widgetCaption">
                    {label}
                    <small>
                      {visible && item.minimized
                        ? t("Réduit", "Minimized")
                        : descriptions[id]}
                    </small>
                  </span>
                  <input
                    type="checkbox"
                    aria-label={label}
                    checked={visible}
                    disabled={pinned}
                    onChange={() =>
                      patch({ visible: !visible, minimized: false })
                    }
                  />
                </label>
                {visible && (
                  <button
                    aria-expanded={!item.minimized}
                    title={toggleLabel(item, t, label)}
                    onClick={() => patch({ minimized: !item.minimized })}
                  >
                    {item.minimized ? <ChevronDown /> : <Minus />}
                  </button>
                )}
                {visible && (
                  <button
                    aria-pressed={pinned}
                    title={t("Épingler", "Pin") + " · " + label}
                    onClick={() => patch({ pinned: !pinned })}
                  >
                    <Pin />
                  </button>
                )}
              </div>
              {visible && (
                <div className="widgetControls">
                  <select
                    aria-label={t("Position", "Position") + " · " + label}
                    value={lane}
                    disabled={pinned}
                    onChange={(e) =>
                      update(move(items, id, e.target.value as Lane))
                    }
                  >
                    {(Object.keys(lanes) as Lane[])
                      .filter((l) => canPlace(id, l, items))
                      .map((l) => (
                        <option key={l} value={l}>
                          {lanes[l]}
                        </option>
                      ))}
                  </select>
                  {(lane === "left" || lane === "right") && (
                    <>
                      <button
                        disabled={pinned || index <= 0}
                        title={t("Monter", "Move up") + " · " + label}
                        onClick={() =>
                          update(move(items, id, lane, siblings[index - 1].id))
                        }
                      >
                        <ArrowUp />
                      </button>
                      <button
                        disabled={pinned || index === siblings.length - 1}
                        title={t("Descendre", "Move down") + " · " + label}
                        onClick={() =>
                          update(move(items, id, lane, siblings[index + 2]?.id))
                        }
                      >
                        <ArrowDown />
                      </button>
                    </>
                  )}
                  <select
                    disabled={pinned}
                    aria-label={t("Taille", "Size") + " · " + label}
                    value={size}
                    onChange={(e) => patch({ size: Number(e.target.value) })}
                  >
                    {Array.from({ length: 11 }, (_, n) => 75 + 5 * n).map(
                      (n) => (
                        <option key={n} value={n}>
                          {n}%
                        </option>
                      ),
                    )}
                  </select>
                </div>
              )}
              {visible && (
                <Preferences item={item} patch={patch} t={t} label={label} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Props = {
  layouts: Layouts;
  connected: ReactNode;
  tracking: boolean;
  items: Widget[];
  update: (items: Widget[]) => void;
  event: EventID;
  mix: string[];
  manual: Attempt[];
  gan?: Attempt;
  state: string;
  step?: number;
  reset: () => void;
  detail: (a: Attempt, n?: number) => void;
  last?: Attempt;
  history: () => void;
  addTime?: () => void;

  t: Translate;
  running: boolean;
  means: ReactNode;
  scramble: ReactNode;
  actions: ReactNode;
  requireMix: boolean;
  stacked: boolean;
  isolate: boolean;
  children?: ReactNode;
  compact?: boolean;
};

const smallScreen = window.matchMedia("(max-width: 960px)");
function subscribeWidth(notify: () => void) {
  smallScreen.addEventListener("change", notify);
  return () => smallScreen.removeEventListener("change", notify);
}

export function Desk({
  layouts,
  connected,
  tracking,
  items,
  update,
  event,
  mix,
  manual,
  last,
  gan,
  state,
  step,
  reset,
  detail,
  history,
  addTime,
  t,
  running,
  means,
  scramble,
  actions,
  requireMix,
  stacked,
  isolate,
  children,
  compact,
}: Props) {
  const [tuning, tune] = useState<Panel>();
  const { drag, handle, commit, remember } = useWidgetDrag(
    items,
    update,
    running,
    tuning,
  );
  usePanelFit(items, manual.length, compact, tuning);
  const recentList = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Follow new solves, never reset the scroll position for a timer tick
    // or when the user adjusts the current layout.
    if (recentList.current) recentList.current.scrollTop = 0;
  }, [manual[0]?.id]);
  function toggleTune(el: HTMLElement, id: Panel) {
    remember(el);
    tune(tuning === id ? undefined : id);
  }
  const target = drag?.target;
  const style = layouts.style?.[layouts.current];
  const hasLive = items.some(
    (w) => w.id === "connected" && w.lane === "center" && w.visible,
  );
  const narrow = useSyncExternalStore(
    subscribeWidth,
    () => smallScreen.matches,
  );
  // Transient views never rewrite the saved layout. A hidden column must
  // not take the scramble, calibration or the way out of focus with it.
  const visible = items.flatMap((w): Widget[] => {
    if (isolate) {
      if ((tracking && w.id === "connected") || w.id === "scramble")
        return [
          {
            ...w,
            visible: true,
            minimized: false,
            pinned: true,
            lane: "center",
          },
        ];
      return [];
    }
    const inRail = w.lane === "left" || w.lane === "right";
    if (
      w.id === "scramble" &&
      ((narrow && inRail && w.visible) ||
        (requireMix && (!w.visible || w.minimized || stacked)))
    ) {
      return [
        { ...w, visible: true, minimized: false, pinned: true, lane: "center" },
      ];
    }
    if (
      !w.visible ||
      (tracking && hasLive && w.lane === "center" && preview(w.id))
    )
      return [];
    return [w];
  });
  const primary =
    visible.find((w) => preview(w.id) && !w.minimized && w.lane === "center") ??
    visible.find((w) => preview(w.id) && !w.minimized);
  const labels = names(t);
  const hasStats = items.some((w) => w.id === "stats" && w.visible);
  const times = useMemo(() => manual.filter(eligible).map(time), [manual]);
  const summary = useMemo(
    () =>
      hasStats
        ? windows.filter((n) => times.length >= n).map((n) => trend(times, n))
        : [],
    [times, hasStats],
  );

  const recap = last ?? manual[0] ?? gan;
  function content(item: Widget) {
    const { id } = item;
    switch (id) {
      case "scramble":
        return scramble;
      case "connected":
        return connected;
      case "net":
      case "cube":
        return (
          <div className={"benchCube " + (id === "net" ? "netPreview" : "")}>
            {!localCube(event) ? (
              mix.length > 0 && (
                <PuzzleView
                  event={event}
                  net={id === "net"}
                  alg={mix.slice(0, step).join(" ")}
                  t={t}
                />
              )
            ) : id === "net" ? (
              <CubeNet
                state={state}
                label={t("Mélange à plat", "Scramble net")}
              />
            ) : (
              <Cube
                state={state}
                label={t("Mélange en 3D", "Scramble preview")}
              />
            )}
            {step !== undefined && primary?.id === id && (
              <button className="backToMix" onClick={reset}>
                {step} / {mix.length} · {t("Fin", "End")}
              </button>
            )}
          </div>
        );
      case "means":
        return means;
      case "recent":
        return (
          <>
            <button className="panelTitle" onClick={history}>
              <History />
              {labels.recent}
              <ChevronRight />
            </button>
            <div className="recentRow">
              <span>#</span>
              <span>{t("Temps", "Time")}</span>
              <span>Ao5</span>
              <span>Ao12</span>
            </div>
            <div ref={recentList} className="timeList">
              {manual
                .slice(0, item.limit === 0 ? undefined : (item.limit ?? 50))
                .map((a, i) => {
                  const ao = average(manual.slice(i, i + 5), 5);
                  const ao12 = average(manual.slice(i, i + 12), 12);
                  return (
                    <button
                      className="recentRow"
                      key={a.id}
                      onClick={() => detail(a)}
                    >
                      <span>{manual.length - i}</span>
                      <span>
                        {format(time(a))}
                        {a.penalty === "+2" && "+"}
                      </span>
                      <span>{ao === undefined ? "—" : format(ao)}</span>
                      <span>{ao12 === undefined ? "—" : format(ao12)}</span>
                    </button>
                  );
                })}
            </div>
            {!manual.length && (
              <div className="emptyTimes">
                <span>{t("Aucun temps", "No solves yet")}</span>
                {addTime && (
                  <button onClick={addTime}>
                    <Plus />
                    {t("Ajouter un temps", "Add a time")}
                  </button>
                )}
              </div>
            )}
          </>
        );
      case "stats":
        return (
          <table>
            <thead>
              <tr>
                <th></th>
                <th>{t("Actuel", "Now")}</th>
                <th>{t("Record", "Best")}</th>
              </tr>
            </thead>
            <tbody>
              {windows.slice(0, Math.max(3, summary.length)).map((n, i) => {
                const [now, best] = summary[i] ?? ["—", "—"];
                return (
                  <tr key={i}>
                    <th>{i ? "Ao" + n : t("Temps", "Single")}</th>
                    <td>{now}</td>
                    <td>{best}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      case "trend":
      case "goals":
      case "summary":
      case "ladder":
      case "last":
      case "distribution":
        return <PanelData item={item} manual={manual} t={t} />;
      case "splits":
        return (
          <>
            <button
              className="panelTitle"
              disabled={!recap}
              onClick={() => recap && detail(recap)}
            >
              <Split />
              {labels.splits}
              <ChevronRight />
            </button>
            {recap ? (
              <>
                <div className="recap">
                  <b>{format(time(recap))}</b>
                  {recap.moves.length > 0 ? (
                    <span>
                      {recap.moves.length} HTM ·{" "}
                      {recap.ms > 0
                        ? ((recap.moves.length * 1000) / recap.ms).toFixed(2)
                        : "—"}{" "}
                      TPS
                    </span>
                  ) : (
                    <span>{t("Sans capteur", "No sensor")}</span>
                  )}
                </div>
                {recap.moves.length > 0 ? (
                  <Timeline
                    attempt={recap}
                    t={t}
                    open={(n) => detail(recap, n)}
                  />
                ) : (
                  <small>{recap.scramble.join(" ")}</small>
                )}
              </>
            ) : (
              <div className="pendingSplit">
                <span>{t("Dernier temps", "Last time")}</span>
                <b>—</b>
              </div>
            )}
          </>
        );
    }
  }
  function widget(w: Widget) {
    const body = content(w);
    if (!body) return null;
    const Icon = icons[w.id];
    const label = labels[w.id];
    const toggle = toggleLabel(w, t, label);
    return (
      <section
        className="widget"
        data-flat={!!style?.flat}
        data-surface={[
          "stats",
          "trend",
          "recent",
          "splits",
          "goals",
          "distribution",
          "summary",
          "ladder",
          "last",
        ].includes(w.id)}
        key={w.id}
        data-widget={w.id}
        data-fixed={!!w.height && !w.minimized && tuning !== w.id}
        data-mini={w.minimized}
        data-tuning={tuning === w.id && !w.minimized}
        data-lane={w.lane}
        inert={w.id === "scramble" && running}
        data-moving={drag?.id === w.id}
        style={
          {
            "--scale": w.size / 100,
            "--accent": w.accent,
            "--panelHeight": w.height ? w.height + "px" : undefined,
            "--panelWidth": (tuning === w.id ? 100 : (w.width ?? 100)) + "%",
          } as CSSProperties
        }
      >
        {!compact && !w.pinned && (
          <span
            className="handle"
            title={t("Déplacer", "Move") + " · " + label}
            {...handle(w.id)}
          >
            <GripVertical />
          </span>
        )}
        <button
          className="fold"
          aria-expanded={!w.minimized}
          title={toggle}
          aria-label={toggle}
          onClick={(e) =>
            commit(
              e.currentTarget,
              items.map((other) =>
                other.id === w.id ? { ...w, minimized: !w.minimized } : other,
              ),
            )
          }
        >
          {w.minimized ? (
            <>
              <Icon />
              {label}
              <ChevronDown />
            </>
          ) : (
            <Minus />
          )}
        </button>
        {!w.minimized &&
          [
            "trend",
            "summary",
            "ladder",
            "goals",
            "distribution",
            "stats",
            "last",
          ].includes(w.id) && (
            <div className="dataTitle">
              <Icon />
              {label}
              {!w.pinned && (
                <button
                  className="inlineTune"
                  aria-pressed={tuning === w.id}
                  title={t("Régler", "Configure") + " · " + label}
                  onClick={(e) => toggleTune(e.currentTarget, w.id)}
                >
                  <SlidersHorizontal />
                </button>
              )}
            </div>
          )}
        {!w.minimized && w.id === "scramble" && !w.pinned && (
          <button
            type="button"
            className="mixTune"
            aria-expanded={tuning === w.id}
            title={t("Régler", "Configure") + " · " + label}
            onClick={(e) => toggleTune(e.currentTarget, w.id)}
          >
            <SlidersHorizontal />
          </button>
        )}
        {!w.minimized && tuning === w.id && !w.pinned && (
          <Preferences
            quick
            item={w}
            t={t}
            label={label}
            patch={(patch) =>
              update(
                items.map((item) =>
                  item.id === w.id ? { ...w, ...patch } : item,
                ),
              )
            }
          />
        )}
        {w.id === "cube" ? (
          <div className="cameraSlot" hidden={w.minimized}>
            {body}
          </div>
        ) : (
          !w.minimized && body
        )}
      </section>
    );
  }
  const laneEvents = (lane: Lane) => ({
    "data-zone": lane,
    "data-accept": !!drag && canPlace(drag.id, lane, items),
    "data-hover": target?.lane === lane,
  });
  const panels = (lane: Lane) => visible.filter((w) => w.lane === lane);
  if (compact)
    return (
      <div className="compactWidgets">
        {[...panels("left"), ...panels("right")].map(widget)}
        {!panels("left").length && !panels("right").length && (
          <small>
            {t(
              "Ajoutez des widgets dans les colonnes de gauche ou de droite.",
              "Add widgets to the left or right columns.",
            )}
          </small>
        )}
      </div>
    );
  const center = panels("center");
  const mixPanel = center.filter((w) => w.id === "scramble").map(widget);
  const top = (
    <div className="topSlot" inert={running} {...laneEvents("top")}>
      {panels("top").map(widget)}
      {drag && canPlace(drag.id, "top", items) && !panels("top").length && (
        <small>{t("Au-dessus du chrono", "Above timer")}</small>
      )}
    </div>
  );
  const above = (
    <div className="above" inert={running}>
      {center.filter((w) => preview(w.id) || w.id === "connected").map(widget)}
    </div>
  );
  const below = (
    <div className="below" inert={running}>
      {center.filter((w) => w.id === "means").map(widget)}
    </div>
  );
  const bottom = (
    <div className="bottomSlot" inert={running} {...laneEvents("bottom")}>
      {panels("bottom").map(widget)}
      {drag &&
        canPlace(drag.id, "bottom", items) &&
        !panels("bottom").length && (
          <small>{t("Sous le chrono", "Below timer")}</small>
        )}
    </div>
  );
  return (
    <>
      {stacked && mixPanel}
      <aside data-align={style?.left} inert={running} {...laneEvents("left")}>
        {panels("left").map(widget)}
      </aside>
      <div className="deskCore">
        {stacked ? (
          <>
            {top}
            <div className="midSlot" {...laneEvents("center")}>
              {above}
              {children}
              {actions}
              {below}
            </div>
            {bottom}
          </>
        ) : (
          <div className="midSlot balanced" {...laneEvents("center")}>
            <div className="deskNorth">
              {mixPanel}
              {top}
              {above}
            </div>
            {children}
            <div className="deskSouth">
              {actions}
              {below}
              {bottom}
            </div>
          </div>
        )}
      </div>
      <aside data-align={style?.right} inert={running} {...laneEvents("right")}>
        {panels("right").map(widget)}
      </aside>
      {drag && target && (
        <div
          className="placeMarker"
          data-lane={target.lane}
          style={{
            top: target.top,
            left: target.left,
            width: target.width,
            height: target.height,
          }}
        >
          <span>
            {labels[drag.id]} ·{" "}
            {target.lane === "top"
              ? t("Au-dessus du chrono", "Above timer")
              : target.lane === "bottom"
                ? t("Sous le chrono", "Below timer")
                : target.lane === "center"
                  ? drag.id === "scramble"
                    ? labels.scramble
                    : drag.id === "means"
                      ? t("Moyennes", "Averages")
                      : center.some((w) => preview(w.id) && w.id !== drag.id)
                        ? t("Échanger les aperçus", "Swap previews")
                        : t("Au-dessus du chrono", "Above timer")
                  : (target.lane === "left"
                      ? t("Gauche", "Left")
                      : t("Droite", "Right")) +
                    " " +
                    target.position}
          </span>
        </div>
      )}
    </>
  );
}
