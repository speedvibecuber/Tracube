import { describe, expect, it } from "vitest";
import { layout, move, type Widget } from "./layout";
describe("timer widgets", () => {
  it("keeps the cube and means slots free of other panels", () => {
    const full = layout("full");
    expect(move(full, "recent", "center")).toBe(full);
    const left = move(full, "cube", "left", "recent");
    expect(left.filter((w) => w.lane === "left").map((w) => w.id)).toEqual([
      "cube",
      "recent",
      "splits",
      "distribution",
      "last",
    ]);
    expect(
      move(left, "cube", "center").find((w) => w.id === "cube")?.lane,
    ).toBe("center");
  });
  it("ignores moves of pinned panels and does not change the preset", () => {
    const simple = layout("simple");
    const full = layout("full");
    full[0].pinned = true;
    expect(move(full, "cube", "left")).toBe(full);
    expect(simple.filter((w) => w.visible).map((w) => w.id)).toEqual([
      "means",
      "scramble",
    ]);
    expect(layout("full")[0].pinned).toBe(false);
  });
  it("restores saved order and safely completes an older layout", () => {
    const saved = [
      { id: "stats", size: 500, lane: "center" },
      { id: "recent", lane: "right", visible: false },
      { id: "stats" },
      { id: "old" },
    ] as unknown as Widget[];
    const items = layout("full", saved);
    expect(items).toHaveLength(14);
    expect(items[0]).toMatchObject({ id: "stats", lane: "right", size: 125 });
    expect(items[1]).toMatchObject({
      id: "recent",
      visible: false,
      lane: "right",
    });
    expect(layout("full", JSON.parse(JSON.stringify(items)))).toEqual(items);
  });
});
it("swaps 2D and 3D previews, protecting pinned panels", () => {
  const widgets = layout("full");
  const swapped = move(widgets, "net", "center");
  expect(swapped.find((w) => w.id === "cube")?.lane).toBe("bottom");
  expect(swapped.find((w) => w.id === "net")?.lane).toBe("center");
  expect(layout("full", swapped)).toEqual(swapped);
  widgets.find((w) => w.id === "cube")!.pinned = true;
  expect(move(widgets, "net", "center")).toBe(widgets);
});
it("restores a minimized widget in its lane and migrates an older layout", () => {
  const saved = layout("full");
  saved[0].minimized = true;
  const restored = layout(
    "full",
    saved.filter((w) => w.id !== "net"),
  );
  expect(restored[0].minimized).toBe(true);
  expect(restored.find((w) => w.id === "net")).toMatchObject({
    lane: "bottom",
    minimized: false,
  });
});
it("accepts any single widget below the timer and respects pins across swaps", () => {
  const items = move(layout("full"), "recent", "bottom");
  expect(layout("full", items)).toEqual(items);
  const next = move(items, "cube", "bottom");
  expect(next.find((w) => w.id === "recent")?.lane).toBe("right");
  expect(next.filter((w) => w.lane === "bottom").map((w) => w.id)).toEqual([
    "cube",
  ]);
  next.find((w) => w.id === "cube")!.pinned = true;
  expect(move(next, "net", "bottom")).toBe(next);
});
it("unfolds the former default below the clock but respects occupied or pinned layouts", () => {
  const old = layout("full").filter((w) => w.id !== "connected");
  const net = old.find((w) => w.id === "net")!;
  net.lane = "right";
  net.minimized = true;
  const restored = () => layout("full", old).find((w) => w.id === "net");
  expect(restored()).toMatchObject({ lane: "bottom", minimized: false });
  net.pinned = true;
  expect(restored()).toMatchObject({ lane: "right", minimized: true });
  net.pinned = false;
  old[0].lane = "bottom";
  expect(restored()).toMatchObject({ lane: "right", minimized: true });
});
it("keeps a single central preview when the live cube displaces the net", () => {
  const items = move(layout("full"), "connected", "bottom");
  expect(items.find((w) => w.id === "net")?.lane).toBe("right");
  expect(layout("full", items)).toEqual(items);
});

it("reserves the upper space independently and honours saved previews, goals and pins", () => {
  const defaults = layout("full");
  expect(defaults.find((w) => w.id === "cube")?.visible).toBe(false);
  const placed = move(defaults, "goals", "top");
  const item = placed.find((w) => w.id === "goals")!;
  Object.assign(item, {
    seconds: 10.8,
    quota: 40,
    accent: "#ffa775",
    pinned: true,
  });
  placed.find((w) => w.id === "cube")!.visible = true;
  const restored = layout("full", placed);
  expect(restored.find((w) => w.id === "goals")).toEqual(item);
  expect(restored.find((w) => w.id === "net")?.lane).toBe("bottom");
  expect(restored.find((w) => w.id === "cube")?.visible).toBe(true);
  expect(move(restored, "recent", "top")).toBe(restored);
});
