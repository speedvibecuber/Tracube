export type Panel =
  | "cube"
  | "means"
  | "recent"
  | "net"
  | "stats"
  | "trend"
  | "splits"
  | "connected";
export type Lane = "left" | "center" | "right" | "bottom";
export type Widget = {
  id: Panel;
  lane: Lane;
  visible: boolean;
  size: number;
  pinned: boolean;
  minimized: boolean;
};
export type Preset = "simple" | "full";
export type Layouts = Record<Preset, Widget[]> & { current: Preset };
const defaults: [Panel, Lane][] = [
  ["cube", "center"],
  ["means", "center"],
  ["recent", "left"],
  ["net", "bottom"],
  ["stats", "right"],
  ["trend", "right"],
  ["splits", "left"],
  ["connected", "center"],
];

export function preview(id: Panel) {
  return id === "cube" || id === "net";
}
export function canPlace(id: Panel, lane: Lane, items: Widget[] = []) {
  return (
    (lane === "bottom" &&
      !items.some((w) => w.lane === "bottom" && w.id !== id && w.pinned)) ||
    lane === "left" ||
    lane === "right" ||
    (lane === "center" &&
      (id === "means" ||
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
        size:
          item && Number.isFinite(item.size)
            ? Math.min(125, Math.max(75, item.size))
            : 100,
        visible:
          typeof item?.visible === "boolean"
            ? item.visible
            : mode === "simple"
              ? id === "means"
              : id !== "splits" && id !== "connected",
        minimized: !migrate && item?.minimized === true,
        pinned: item?.pinned === true,
      };
    })
    .sort((a, b) => index(a.id) - index(b.id));
  const centered = result.filter((w) => preview(w.id) && w.lane === "center");
  if (centered.length > 1) centered[1].lane = "right";
  for (const w of result.filter((w) => w.lane === "bottom").slice(1))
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
  return {
    current: saved?.current === "simple" ? "simple" : "full",
    simple: layout("simple", saved?.simple),
    full: layout("full", saved?.full),
  };
}

// Drop before another widget or append to a lane. The central positions
// above and below the timer remain reserved for the cube and averages.
export function move(items: Widget[], id: Panel, lane: Lane, before?: Panel) {
  const item = items.find((w) => w.id === id);
  if (!item || item.pinned || !canPlace(id, lane, items) || before === id)
    return items;
  if (lane === "bottom") {
    const other = items.find((w) => w.id !== id && w.lane === "bottom");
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
