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
    expect(simple.filter((w) => w.visible).map((w) => w.id)).toEqual(["means"]);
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
    expect(items).toHaveLength(7);
    expect(items[0]).toMatchObject({ id: "stats", lane: "right", size: 125 });
    expect(items[1]).toMatchObject({
      id: "recent",
      visible: false,
      lane: "right",
    });
    expect(layout("full", JSON.parse(JSON.stringify(items)))).toEqual(items);
  });
});
