import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronRight,
  GripVertical,
  Infinity as Loop,
  Pin,
  RotateCcw,
  History,
  ChartNoAxesCombined,
  Box,
  List,
  Gauge,
  Split,
  Zap,
} from "lucide-react";
import { average, time, eligible } from "./analysis";
import { format } from "./timer";
import { Cube } from "./Cube";
import { Trace } from "./Sillage";
import { breakDown } from "./splits";
import { trend } from "./Studio";
import {
  canPlace,
  layout,
  move,
  type Lane,
  type Layouts,
  type Panel,
  type Widget,
} from "./layout";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";

function names(t: Translate) {
  return {
    cube: t("Aperçu 3D", "3D preview"),
    means: t("Moyennes", "Averages"),
    recent: t("Derniers temps", "Recent solves"),
    stats: t("Statistiques", "Statistics"),
    shortcuts: t("Accès rapides", "Quick links"),
    trend: t("Tendance", "Trend"),
    splits: t("Phases GAN", "GAN phases"),
  };
}
const windows = [1, 5, 12, 50, 100];
const icons = {
  cube: Box,
  means: Gauge,
  recent: History,
  stats: List,
  shortcuts: Zap,
  trend: ChartNoAxesCombined,
  splits: Split,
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

export function WidgetEditor({
  layouts,
  save,
  t,
  children,
}: {
  layouts: Layouts;
  save: (layouts: Layouts) => void;
  t: Translate;
  children: ReactNode;
}) {
  const mode = layouts.current;
  const items = layouts[mode];
  const labels = names(t);
  const lanes = {
    left: t("Gauche", "Left"),
    center: t("Centre", "Centre"),
    right: t("Droite", "Right"),
  };
  const update = (next: Widget[]) => save({ ...layouts, [mode]: next });
  return (
    <div className="widgetEditor">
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
          onClick={() => update(layout(mode))}
        >
          <RotateCcw />
        </button>
      </div>
      {children}
      {items.map((item) => {
        const { id, lane, pinned, size, visible } = item;
        const label = labels[id],
          Icon = icons[id];
        const patch = (p: Partial<Widget>) =>
          update(items.map((w) => (w.id === id ? { ...w, ...p } : w)));
        const siblings = items.filter((w) => w.visible && w.lane === lane);
        const index = siblings.indexOf(item);
        return (
          <div key={id} className="widgetChoice" data-panel={id}>
            <div>
              <label>
                <input
                  type="checkbox"
                  checked={visible}
                  disabled={pinned}
                  onChange={() => patch({ visible: !visible })}
                />
                <Icon />
                {label}
              </label>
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
              <div>
                <select
                  aria-label={t("Position", "Position") + " · " + label}
                  value={lane}
                  disabled={pinned}
                  onChange={(e) =>
                    update(move(items, id, e.target.value as Lane))
                  }
                >
                  {(Object.keys(lanes) as Lane[])
                    .filter((l) => canPlace(id, l))
                    .map((l) => (
                      <option key={l} value={l}>
                        {lanes[l]}
                      </option>
                    ))}
                </select>
                {lane !== "center" && (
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
                <input
                  type="range"
                  min="75"
                  max="125"
                  step="5"
                  disabled={pinned}
                  aria-label={t("Taille", "Size") + " · " + label}
                  value={size}
                  onChange={(e) => patch({ size: Number(e.target.value) })}
                />
                <output>{size}%</output>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

type Props = {
  items: Widget[];
  update: (items: Widget[]) => void;
  manual: Attempt[];
  gan?: Attempt;
  state: string;
  step?: number;
  reset: () => void;
  detail: (a: Attempt) => void;
  history: () => void;
  infinite: () => void;
  daily: () => void;
  t: Translate;
  running: boolean;
  means: ReactNode;
  children?: ReactNode;
  compact?: boolean;
};

export function Desk({
  items,
  update,
  manual,
  gan,
  state,
  step,
  reset,
  detail,
  history,
  infinite,
  daily,
  t,
  running,
  means,
  children,
  compact,
}: Props) {
  const [drag, setDrag] = useState<Panel>();
  const labels = names(t);
  const hasStats = items.some((w) => w.id === "stats" && w.visible);
  const times = useMemo(() => manual.filter(eligible).map(time), [manual]);
  const summary = useMemo(
    () => (hasStats ? windows.map((n) => trend(times, n)) : []),
    [times, hasStats],
  );
  const samples = useMemo(
    () => times.filter(Number.isFinite).slice(0, 20),
    [times],
  );
  const report = useMemo(() => gan && breakDown(gan), [gan]);
  function content({ id, size }: Widget) {
    switch (id) {
      case "cube":
        return (
          <div className="benchCube">
            <Cube
              state={state}
              label={t("Mélange en 3D", "Scramble preview")}
            />
            {step !== undefined && (
              <button className="backToMix" onClick={reset}>
                {step} / 20 · {t("Fin", "End")}
              </button>
            )}
          </div>
        );
      case "means":
        return means;
      case "shortcuts":
        return (
          <div className="quickPlay">
            <button onClick={infinite}>
              <Loop />
              Infinite F2L
            </button>
            <button onClick={daily}>
              <CalendarDays />
              {t("Mélange du jour", "Daily scramble")}
            </button>
          </div>
        );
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
              <span>ao5</span>
            </div>
            {manual.slice(0, Math.round(size / 10)).map((a, i) => {
              const ao = average(manual.slice(i, i + 5), 5);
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
                </button>
              );
            })}
            {!manual.length && (
              <small>{t("Aucun temps", "No solves yet")}</small>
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
              {summary.map(([now, best], i) => (
                <tr key={i}>
                  <th>{i ? "ao" + windows[i] : t("Temps", "Single")}</th>
                  <td>{now}</td>
                  <td>{best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      case "trend":
        return (
          samples.length > 1 && (
            <a
              className="trace"
              href="#progress"
              title={labels.trend}
              aria-label={labels.trend}
            >
              <Trace times={samples} />
            </a>
          )
        );
      case "splits":
        return (
          <>
            <button
              className="panelTitle"
              disabled={!gan || !report}
              onClick={() => gan && detail(gan)}
            >
              <Split />
              {labels.splits}
              <ChevronRight />
            </button>
            {!report ? (
              <small>
                {t("Après un 3×3 connecté", "After a smart cube solve")}
              </small>
            ) : (
              report.splits.map((s) => (
                <div key={s.name} className="splitRow">
                  <span>{s.name}</span>
                  <span>
                    {report.measured
                      ? (report.interpolated ? "≈ " : "") + format(s.ms)
                      : s.count + " HTM"}
                  </span>
                </div>
              ))
            )}
          </>
        );
    }
  }
  function drop(lane: Lane, before?: Panel) {
    if (drag) update(move(items, drag, lane, before));
    setDrag(undefined);
  }
  function widget(w: Widget) {
    const body = content(w);
    if (!body && !drag) return null;
    return (
      <section
        className="widget"
        key={w.id}
        data-widget={w.id}
        style={{ "--scale": w.size / 100 } as CSSProperties}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          drop(w.lane, w.id);
        }}
      >
        {!compact && !w.pinned && (
          <span
            className="handle"
            draggable
            title={t("Déplacer", "Move") + " · " + labels[w.id]}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", w.id);
              setDrag(w.id);
            }}
            onDragEnd={() => setDrag(undefined)}
          >
            <GripVertical />
          </span>
        )}
        {body}
      </section>
    );
  }
  const visible = items.filter((w) => w.visible);
  const laneEvents = (lane: Lane) => ({
    "data-zone": lane,
    "data-accept": !!drag && canPlace(drag, lane),
    onDragOver: (e: React.DragEvent) => {
      if (drag && canPlace(drag, lane)) e.preventDefault();
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      drop(lane);
    },
  });
  const panels = (lane: Lane) => visible.filter((w) => w.lane === lane);
  if (compact)
    return (
      <div className="compactWidgets">
        {[...panels("left"), ...panels("right")].map(widget)}
        {panels("left")
          .concat(panels("right"))
          .every((w) => w.id === "trend") &&
          samples.length < 2 && (
            <small>
              {t(
                "La courbe apparaît après deux temps valides.",
                "The chart appears after two valid times.",
              )}
            </small>
          )}
      </div>
    );
  const center = panels("center");
  return (
    <>
      <aside inert={running} {...laneEvents("left")}>
        {panels("left").map(widget)}
      </aside>
      <div className="deskCore" {...laneEvents("center")}>
        <div className="above" inert={running}>
          {center.filter((w) => w.id === "cube").map(widget)}
        </div>
        {children}
        <div className="below" inert={running}>
          {center.filter((w) => w.id === "means").map(widget)}
        </div>
      </div>
      <aside inert={running} {...laneEvents("right")}>
        {panels("right").map(widget)}
      </aside>
    </>
  );
}
