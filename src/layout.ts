export type Panel =
  | "cube"
  | "means"
  | "recent"
  | "net"
  | "stats"
  | "trend"
  | "splits"
  | "connected"
  | "goals"
  | "distribution"
  | "summary"
  | "ladder"
  | "last"
  | "scramble";
export type Lane = "left" | "center" | "right" | "top" | "bottom";
export type Widget = {
  id: Panel;
  lane: Lane;
  visible: boolean;
  size: number;
  width?: number;
  height?: number;
  subCount?: number;
  ao5?: number;
  thresholds?: number[];
  pinned: boolean;
  minimized: boolean;
  accent?: string;
  limit?: number;
  seconds?: number;
  quota?: number;
  hidden?: string[];
};
export type Preset = "simple" | "full";
export type Align = "start" | "center" | "end";
type Style = {
  clock?: number;
  rail?: number;
  left?: Align;
  right?: Align;
  flat?: boolean;
};
export type Layouts = Record<Preset, Widget[]> & {
  current: Preset;
  style?: Partial<Record<Preset, Style>>;
};
export function setStyle(layouts: Layouts, patch: Style): Layouts {
  const id = layouts.current;
  return {
    ...layouts,
    style: { ...layouts.style, [id]: { ...layouts.style?.[id], ...patch } },
  };
}
const defaults: [Panel, Lane][] = [
  ["cube", "center"],
  ["means", "center"],
  ["recent", "left"],
  ["net", "bottom"],
  ["stats", "right"],
  ["trend", "right"],
  ["splits", "left"],
  ["connected", "center"],
  ["goals", "right"],
  ["distribution", "left"],
  ["summary", "right"],
  ["ladder", "right"],
  ["last", "left"],
  ["scramble", "center"],
];

export function preview(id: Panel) {
  return id === "cube" || id === "net";
}
export function canPlace(id: Panel, lane: Lane, items: Widget[] = []) {
  return (
    ((lane === "bottom" || lane === "top") &&
      !items.some((w) => w.lane === lane && w.id !== id && w.pinned)) ||
    lane === "left" ||
    lane === "right" ||
    (lane === "center" &&
      (id === "means" ||
        id === "scramble" ||
        id === "connected" ||
        (preview(id) &&
          !items.some(
            (w) =>
              w.lane === "center" && preview(w.id) && w.id !== id && w.pinned,
          ))))
  );
}

export function layout(mode: Preset, saved?: Widget[]): Widget[] {
  const order = Array.isArray(saved) ? saved : [];
  const index = (id: Panel) => {
    const n = order.findIndex((w) => w?.id === id);
    return n === -1 ? order.length : n;
  };
  // Move the previous folded default only when its new position is free.
  const migrateNet = !order.some(
    (w) => w?.id === "connected" || w?.lane === "bottom",
  );
  const result = defaults
    .map(([id, lane]) => {
      const item = order[index(id)];
      const migrate =
        id === "net" &&
        migrateNet &&
        item?.lane === "right" &&
        item.minimized &&
        !item.pinned &&
        item.size === 100;
      return {
        id,
        lane: !migrate && item && canPlace(id, item.lane) ? item.lane : lane,
        width:
          item?.width && Number.isFinite(item.width)
            ? Math.max(55, Math.min(100, item.width))
            : undefined,
        height:
          item?.height && Number.isFinite(item.height)
            ? Math.max(84, Math.min(640, item.height))
            : undefined,
        subCount:
          item?.subCount && Number.isInteger(item.subCount) && item.subCount > 0
            ? item.subCount
            : undefined,
        ao5:
          item?.ao5 && Number.isFinite(item.ao5) && item.ao5 > 0
            ? item.ao5
            : undefined,
        thresholds:
          Array.isArray(item?.thresholds) &&
          item.thresholds.length <= 10 &&
          item.thresholds.every((n) => Number.isFinite(n) && n > 0)
            ? item.thresholds
            : undefined,
        size:
          item && Number.isFinite(item.size)
            ? Math.min(125, Math.max(75, item.size))
            : 100,
        visible:
          typeof item?.visible === "boolean"
            ? item.visible
            : id === "scramble" ||
              (mode === "simple"
                ? id === "means"
                : ["means", "recent", "net", "stats", "trend"].includes(id) ||
                  (["goals", "splits"].includes(id) && !order.length)),
        accent:
          typeof item?.accent === "string" &&
          /^#[a-f0-9]{6}$/i.test(item.accent)
            ? item.accent
            : undefined,
        limit:
          item && [5, 10, 12, 20, 25, 50, 100, 500, 0].includes(item.limit!)
            ? item.limit
            : undefined,
        seconds:
          item?.seconds && Number.isFinite(item.seconds) && item.seconds > 0
            ? item.seconds
            : undefined,
        quota:
          item?.quota && Number.isInteger(item.quota) && item.quota > 0
            ? item.quota
            : undefined,
        hidden: Array.isArray(item?.hidden)
          ? item.hidden.filter((v) => typeof v === "string")
          : undefined,
        minimized: !migrate && item?.minimized === true,
        pinned: item?.pinned === true,
      };
    })
    .sort((a, b) => index(a.id) - index(b.id));
  const centered = result.filter((w) => preview(w.id) && w.lane === "center");
  if (centered.length > 1) centered[1].lane = "right";
  for (const slot of ["top", "bottom"])
    for (const w of result.filter((w) => w.lane === slot).slice(1))
      w.lane = "right";
  return result;
}

export function readLayouts(): Layouts {
  let saved: Partial<Layouts> | null;
  try {
    saved = JSON.parse(localStorage.getItem("tracube.widgets") || "null");
  } catch {
    saved = null;
  }
  const align = (v?: Align): Align =>
    v === "end" || v === "center" ? v : "start";
  const style = (s?: Style) => ({
    clock:
      s?.clock && Number.isFinite(s.clock)
        ? Math.max(55, Math.min(155, s.clock))
        : 100,
    rail:
      s?.rail && Number.isFinite(s.rail)
        ? Math.max(16, Math.min(26, s.rail))
        : 20,
    left: align(s?.left),
    right: align(s?.right),
    flat: s?.flat === true,
  });
  return {
    style: {
      simple: style(saved?.style?.simple),
      full: style(saved?.style?.full),
    },
    current: saved?.current === "simple" ? "simple" : "full",
    simple: layout("simple", saved?.simple),
    full: layout("full", saved?.full),
  };
}

// Drop before another widget or append to a lane. The central positions
// keep the scramble, cube and averages separate.
export function move(items: Widget[], id: Panel, lane: Lane, before?: Panel) {
  const item = items.find((w) => w.id === id);
  if (!item || item.pinned || !canPlace(id, lane, items) || before === id)
    return items;
  if (lane === "bottom" || lane === "top") {
    const other = items.find((w) => w.id !== id && w.lane === lane);
    if (other) {
      const occupiesPreview =
        item.lane === "center" &&
        preview(other.id) &&
        items.some((w) => w.lane === "center" && preview(w.id) && w !== item);
      const fallback =
        !occupiesPreview && canPlace(other.id, item.lane, items)
          ? item.lane
          : "right";
      return items.map((w) =>
        w === item
          ? { ...other, lane: fallback }
          : w === other
            ? { ...item, lane }
            : w,
      );
    }
  }
  if (lane === "center" && preview(id)) {
    const other = items.find(
      (w) => w.id !== id && preview(w.id) && w.lane === "center",
    );
    if (other)
      return items.map((w) =>
        w === item
          ? { ...other, lane: item.lane }
          : w === other
            ? { ...item, lane }
            : w,
      );
  }
  const next = items.filter((w) => w !== item);
  const target = next.findIndex((w) => w.id === before && w.lane === lane);
  next.splice(target === -1 ? next.length : target, 0, { ...item, lane });
  return next;
}
