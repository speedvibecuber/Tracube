export type Panel =
  "cube" | "means" | "recent" | "shortcuts" | "stats" | "trend" | "splits";
export type Lane = "left" | "center" | "right";
export type Widget = {
  id: Panel;
  lane: Lane;
  visible: boolean;
  size: number;
  pinned: boolean;
};
export type Preset = "simple" | "full";
export type Layouts = Record<Preset, Widget[]> & { current: Preset };
const defaults: [Panel, Lane][] = [
  ["cube", "center"],
  ["means", "center"],
  ["recent", "left"],
  ["shortcuts", "right"],
  ["stats", "right"],
  ["trend", "right"],
  ["splits", "left"],
];

export function canPlace(id: Panel, lane: Lane) {
  return (
    lane === "left" ||
    lane === "right" ||
    (lane === "center" && (id === "cube" || id === "means"))
  );
}

export function layout(mode: Preset, saved?: Widget[]): Widget[] {
  const order = Array.isArray(saved) ? saved : [];
  const index = (id: Panel) => {
    const n = order.findIndex((w) => w?.id === id);
    return n === -1 ? order.length : n;
  };
  return defaults
    .map(([id, lane]) => {
      const item = order[index(id)];
      return {
        id,
        lane: item && canPlace(id, item.lane) ? item.lane : lane,
        size:
          item && Number.isFinite(item.size)
            ? Math.min(125, Math.max(75, item.size))
            : 100,
        visible:
          typeof item?.visible === "boolean"
            ? item.visible
            : mode === "simple"
              ? id === "means"
              : id !== "splits",
        pinned: item?.pinned === true,
      };
    })
    .sort((a, b) => index(a.id) - index(b.id));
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
  if (!item || item.pinned || !canPlace(id, lane) || before === id)
    return items;
  const next = items.filter((w) => w !== item);
  const target = next.findIndex((w) => w.id === before && w.lane === lane);
  next.splice(target === -1 ? next.length : target, 0, { ...item, lane });
  return next;
}
