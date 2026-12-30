import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  Box,
  Check,
  ChevronDown,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  Grid2x2,
  ListChecks,
  Star,
  X,
} from "lucide-react";
import { Diagram } from "./Cube";
import type { Task } from "./catalog";
import { caseName } from "./custom";
import { variantKey, variantLabel } from "./variants";
import { levels, type Level } from "./storage";
import type { Translate } from "./Replay";

export const Learning = createContext<{
  level: (id: string) => Level;
  mark: (ids: string[], level: Level) => Promise<boolean>;
}>({ level: () => "new", mark: async () => false });

function names(t: Translate) {
  return {
    new: t("Non appris", "Not learned"),
    learning: t("En cours", "Learning"),
    learned: t("Appris", "Learned"),
  };
}
const markers = {
  new: CircleDashed,
  learning: CircleDot,
  learned: CircleCheck,
};

export function CaseStatus({ task, t }: { task: Task; t: Translate }) {
  const { level, mark } = useContext(Learning);
  const state = level(task.id);
  const text = names(t);
  const Icon = markers[state];
  return (
    <label className="caseStatus" data-level={state}>
      <Icon />
      {text[state]}
      <ChevronDown />
      <select
        aria-label={
          t("Apprentissage", "Learning status") + " · " + caseName(task)
        }
        value={state}
        onChange={(e) => void mark([task.id], e.target.value as Level)}
      >
        {levels.map((s) => (
          <option key={s} value={s}>
            {text[s]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CaseGrid({
  list,
  task,
  scoped,
  ordered,
  review,
  stars,
  choose,
  t,
}: {
  list: Task[];
  task: Task;
  scoped: boolean;
  ordered: boolean;
  review: boolean;
  stars: string[];
  choose: (item: Task) => void;
  t: Translate;
}) {
  const { level, mark } = useContext(Learning);
  const [picked, pick] = useState<Set<string>>();
  const [filter, show] = useState<Level>();
  const [view, changeView] = useState(() => {
    try {
      return localStorage.getItem("tracube.caseView") ?? "auto";
    } catch {
      return "auto";
    }
  });
  const grid = useRef<HTMLDivElement>(null);
  const text = names(t);
  const selecting = !!picked;
  const buckets = levels
    .map((state) => ({
      state,
      items: list.filter((item) => level(item.id) === state),
    }))
    .filter((b) => b.items.length);
  const active = buckets.find((b) => b.state === filter);
  const visible = active?.items ?? list;
  const ids = new Set(visible.map((item) => item.id));
  const all = !!picked && [...ids].every((id) => picked.has(id));
  // User-curated groups and due dates keep their intentional order.
  const sections =
    ordered || active || buckets.length < 2
      ? [{ state: undefined, items: visible }]
      : buckets;
  useEffect(() => {
    if (!selecting) return;
    function cancel(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        pick(undefined);
    }
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [selecting]);
  const current = level(task.id);
  useLayoutEffect(() => {
    if (filter && current !== filter) show(undefined);
    // Keep a reclassified case visible without scrolling the whole page.
    const host = grid.current;
    if (!host || selecting) return;
    const target = host.querySelector('button[aria-pressed="true"]');
    if (!target) return;
    const cell = target.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    if (cell.top < box.top) host.scrollTop += cell.top - box.top;
    else if (cell.bottom > box.bottom)
      host.scrollTop += cell.bottom - box.bottom;
  }, [filter, current, task.id, selecting]);
  function press(e: MouseEvent, item: Task) {
    if (!picked && !e.shiftKey) return choose(item);
    const next = new Set(picked);
    if (next.has(item.id)) next.delete(item.id);
    else next.add(item.id);
    pick(next);
  }
  async function assign(state: Level) {
    if (!picked?.size) return;
    const saved = await mark([...picked], state);
    if (saved) {
      pick(undefined);
      show(undefined);
      const first = visible.find((c) => picked.has(c.id));
      if (first && !picked.has(task.id)) choose(first);
    }
  }
  function toggle(value?: Level) {
    show(value);
    const first = buckets.find((b) => b.state === value)?.items[0];
    if (first && level(task.id) !== value) choose(first);
    if (grid.current) grid.current.scrollTop = 0;
  }
  const in3d =
    view === "3d" ||
    (view === "auto" && (task.family === "F2L" || task.family === "custom"));
  const viewLabel = in3d
    ? t("Vue de dessus", "Top view")
    : t("Vue 3D", "3D view");
  const selection = t("Sélectionner", "Select");
  return (
    <>
      {picked ? (
        <div className="studyBar assigning">
          <button
            aria-pressed={all}
            onClick={() => pick(all ? new Set() : ids)}
            title={t("Tout sélectionner", "Select all")}
            aria-label={t("Tout sélectionner", "Select all")}
          >
            <ListChecks />
            {picked.size}
          </button>
          {levels.map((state) => {
            const Icon = markers[state];
            return (
              <button
                key={state}
                data-level={state}
                disabled={!picked.size}
                onClick={() => void assign(state)}
              >
                <Icon />
                {text[state]}
              </button>
            );
          })}
          <button
            title={t("Annuler la sélection", "Cancel selection")}
            onClick={() => pick(undefined)}
          >
            <X />
          </button>
        </div>
      ) : (
        <div className="studyBar">
          <button aria-pressed={!active} onClick={() => toggle()}>
            {t("Tous", "All")} <small>{list.length}</small>
          </button>
          {buckets.map(({ state, items }) => {
            const Icon = markers[state];
            return (
              <button
                key={state}
                data-level={state}
                aria-pressed={state === active?.state}
                onClick={() =>
                  toggle(state === active?.state ? undefined : state)
                }
                title={text[state]}
                aria-label={text[state] + " · " + items.length}
              >
                <Icon />
                <span>{text[state]}</span>
                <small>{items.length}</small>
              </button>
            );
          })}
          <button
            className="viewToggle"
            title={viewLabel}
            aria-label={viewLabel}
            onClick={() => {
              const next = in3d ? "top" : "3d";
              changeView(next);
              try {
                localStorage.setItem("tracube.caseView", next);
              } catch {
                /* Still usable for this visit. */
              }
            }}
          >
            {in3d ? <Grid2x2 /> : <Box />}
          </button>
          <button
            aria-label={selection}
            title={selection + t(" · Maj + clic", " · Shift + click")}
            onClick={() => pick(new Set())}
          >
            <ListChecks />
            <span>{selection}</span>
          </button>
        </div>
      )}
      <div
        className="diagramGrid"
        data-custom={list.some((item) => item.custom)}
        data-selecting={selecting}
        ref={grid}
      >
        {sections.map(({ state, items }) => (
          <div className="caseSet" key={state ?? "all"}>
            {state && (
              <h3 data-level={state}>
                {text[state]}
                <small>{items.length}</small>
              </h3>
            )}
            {items.map((item) => {
              const name =
                caseName(item) +
                (item.variant ? " · " + variantLabel(item, t) : "");
              const status = level(item.id);
              const checked = picked?.has(item.id);
              const Indicator = selecting
                ? checked
                  ? Check
                  : Circle
                : markers[status];
              return (
                <button
                  key={item.id + "|" + variantKey(item)}
                  aria-label={name}
                  aria-description={text[status]}
                  data-level={status}
                  title={
                    name +
                    " · " +
                    text[status] +
                    (selecting ? "" : t(" · Maj + clic", " · Shift + click"))
                  }
                  aria-pressed={
                    checked ??
                    (task.id === item.id &&
                      (!review || variantKey(item) === variantKey(task)))
                  }
                  onClick={(e) => press(e, item)}
                >
                  <Diagram task={item} perspective={in3d} />
                  <span>
                    {scoped
                      ? item.family === "F2L"
                        ? item.focus?.slot + " " + item.id.slice(-2)
                        : (item.focus?.slot ?? "#" + item.id.slice(-2)) +
                          " · " +
                          item.solution.length +
                          t(" c.", " mv.")
                      : name}
                  </span>
                  {(selecting || status !== "new") && (
                    <Indicator className="levelMark" />
                  )}
                  {stars.includes(item.id) && <Star />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
