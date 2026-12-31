import { it, expect } from "vitest";
import { exercises, rings, atFocus, pairImage } from "./cfop";
import { apply, solved, turn } from "./cube";
import { Drill } from "./training";

it("validates every target, both quarter-turn paths and all stage goals on the simulated i4", () => {
  const bad = [];
  for (const task of exercises) {
    const end = apply(task.solution, task.target);
    if (
      !atFocus(task, end) ||
      atFocus(task, task.target) ||
      end === solved ||
      task.target !== apply(task.scramble)
    ) {
      bad.push(task.id + " goal");
      continue;
    }
    for (const suffix of ["", "'"]) {
      const d = new Drill("gan", true, true, task);
      const send = (moves: string[]) => {
        for (const move of moves.flatMap((m) =>
          m.endsWith("2") ? [m[0] + suffix, m[0] + suffix] : [m],
        )) {
          const serial = (d.serial ?? 0) + 1;
          d.feed({
            move,
            serial,
            at: serial * 100,
            cubeMs: serial * 100,
            recovered: false,
          });
        }
      };
      send(task.scramble);
      if (!d.readyAt || d.moves.length) bad.push(task.id + " setup");
      send(task.solution);
      if (
        d.result?.status !== "ok" ||
        apply(
          d.result.moves.map((m) => m.move),
          task.target,
        ) !== end
      )
        bad.push(task.id + " result");
    }
  }
  expect(bad).toEqual([]);
  expect(new Set(exercises.map((c) => c.id)).size).toBe(308);
});
it("preserves the cross and the three other pairs in each F2L preparation", () => {
  const ring = rings.find((r) => r.base === "D")!;
  for (const task of exercises.filter((c) => c.family === "F2L")) {
    expect(ring.cross(task.target)).toBe(true);
    expect(
      ring.pairs.filter((p) => !p.done(task.target)).map((p) => p.slot),
    ).toEqual([task.focus!.slot]);
    expect(atFocus(task, turn(solved, "U"))).toBe(true);
    expect(atFocus(task, turn(solved, "R"))).toBe(false);
  }
});

it("keeps the matching side walls and the requested F2L pieces in each slot throughout the solution", () => {
  for (const item of exercises.filter((t) => t.family === "F2L")) {
    const slot = item.focus!.slot!;
    const expected = [...slot, ...slot, "D"].sort();
    for (const state of [
      item.target,
      apply(item.solution.slice(0, 2), item.target),
      apply(item.solution, item.target),
    ]) {
      const mask = [...pairImage(state, slot)];
      expect(mask[4]).toBe("?");
      expect(mask.filter((c) => c === "D")).toHaveLength(1);
      expect(mask.every((c) => c === "?" || expected.includes(c))).toBe(true);
      for (const face of slot) {
        const offset = "URFDLB".indexOf(face) * 9;
        if (state === item.target)
          expect(
            mask.slice(offset + 3, offset + 9).filter((c) => c === face).length,
          ).toBeGreaterThanOrEqual(4);
      }
    }
  }
});
