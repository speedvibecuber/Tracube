import "fake-indexeddb/auto";
import { it, expect } from "vitest";
import { catalog } from "./catalog";
import { frames } from "./calibration";
import { breakDown, recognize, practiceSplit, longestSplit } from "./splits";
import { faces, inverse, apply, solved, pll } from "./cube";
import { Drill, type Attempt } from "./training";
import { average, csv, schedule } from "./analysis";
import { backup, restore, attempts } from "./storage";
function solve(seq: string[]): Attempt {
  const scramble = inverse(seq);
  return {
    id: "test",
    source: "gan",
    status: "ok",
    caseId: "3×3",
    ms: (seq.length - 1) * 100,
    penalty: "ok",
    date: 100,
    initial: apply(scramble),
    clock: "cube",
    scramble,
    moves: seq.map((move, i) => ({
      serial: i,
      move,
      at: i * 100,
      cubeMs: i * 100,
      recovered: false,
    })),
  };
}
const cross = ["L", "F", "R"];
const insert = ["R", "U", "R'"];
it("separates X-Cross, simultaneous pairs and a PLL skip with a final AUF", () => {
  const a = solve([...cross, ...insert, "U"]);
  const report = breakDown(a, "D")!;
  expect(report.splits.map((s) => [s.name, s.count])).toEqual([
    ["X-Cross", 3],
    ["F2L FR", 3],
    ["OLL", 0],
    ["PLL", 0],
    ["AUF", 1],
  ]);
  expect(report.included.length).toBe(3);
  expect(report.splits.reduce((v, s) => v + s.ms, 0)).toEqual(a.ms);
});
it("measures gaps and selects the longest repeatable phase, with no advice from incomplete clocks", () => {
  const a = solve([...cross, ...insert, ...pll]);
  a.moves.slice(3).forEach((m) => (m.cubeMs! += 2100));
  a.ms += 2100;
  const report = breakDown(a, "D")!;
  const phase = longestSplit(a, report)!;
  expect(phase.name).toBe("F2L FR");
  expect(phase.gap).toBe(2200);
  expect(report.splits.find((s) => s.name === "PLL")!.count).toBe(pll.length);
  expect(breakDown({ ...a, status: "cancel" })).toBeUndefined();
  a.moves[2].cubeMs = null;
  expect(longestSplit(a, breakDown(a))).toBeUndefined();
  a.clock = "estimated";
  expect(breakDown(a)!.measured).toBe(false);
});
it("restores a phase drill with its real start and end even without the parent solve", async () => {
  const a = solve([...cross, ...insert, ...pll]);
  const phase = breakDown(a, "D")!.splits[1];
  const task = practiceSplit(a, phase)!;
  expect(task.target).toEqual(apply(cross, a.initial));
  expect(task.finish).not.toEqual(solved);
  const drill = new Drill("gan", true, false, task);
  for (const move of [...task.scramble, ...task.solution]) {
    const serial = (drill.serial ?? 0) + 1;
    drill.feed({
      serial,
      move,
      at: serial * 100,
      cubeMs: serial * 100,
      recovered: false,
    });
  }
  expect(drill.result?.status).toBe("ok");
  const result = drill.result!;
  await restore(backup([result]));
  expect(await attempts.get(result.id)).toEqual(result);
  await expect(
    restore(backup([{ ...result, initial: solved }])),
  ).rejects.toThrow();
  await attempts.clear();
});
it("trims 5 percent per side for extended averages and counts every value for Mo3", () => {
  const a = solve(insert);
  const list = Array.from({ length: 1000 }, (_, i) => ({
    ...a,
    ms: (i + 1) * 1000,
  }));
  for (const n of [3, 5, 12, 50, 100, 1000] as const)
    expect(average(list, n)).toBe((n + 1) * 500);
  list[0].penalty = "DNF";
  expect(average(list, 3)).toBe(Infinity);
  expect(average(list, 50)).toBe(26500);
});
it("exports quoted CSV cells safely and reviews verified attempts only", () => {
  const a = solve(insert);
  const custom = { id: "test", name: '=ECHO("unsafe")', moves: insert };
  expect(csv([{ ...a, custom }])).toContain(`"'=ECHO(""unsafe"")"`);
  const b = { ...a, date: 1000 };
  expect(
    schedule([{ ...b, source: "sim" }, { ...b, assisted: true }, b, a]),
  ).toMatchObject({ passed: 2, total: 2, due: 1000 + 3 * 86400000 });
  expect(schedule([{ ...b, status: "strict" }, a])).toMatchObject({
    passed: 1,
    total: 2,
    due: 1000,
  });
});

it("identifies each last-layer case in all 24 orientations, including pre- and post-AUF", () => {
  const errors: string[] = [];
  for (const task of catalog) {
    if (task.family !== "OLL" && task.family !== "PLL") continue;
    for (const frame of frames) {
      const moves = ["U2", ...task.solution, "U'"].map(
        (m) => frame[faces.indexOf(m[0])] + m.slice(1),
      );
      const state = apply(inverse(moves));
      const view = frames.find((f) => f[3] === frame[3])!;
      if (recognize(state, view, task.family) !== task.id)
        errors.push(task.id + " " + frame);
    }
  }
  expect(errors).toEqual([]);
  expect(
    breakDown(solve([...cross, ...insert, ...pll]), "D")!.splits.find(
      (s) => s.name === "PLL",
    )?.caseId,
  ).toBe("PLL T");
});
it("keeps all 57 OLL cases separate from the last insertion even if they temporarily open a slot", () => {
  for (const item of catalog.filter((c) => c.family === "OLL")) {
    const a = solve([...cross, ...insert, ...item.solution, ...pll]);
    const report = breakDown(a, "D")!;
    expect(report.splits.find((s) => s.name === "F2L FR")?.end, item.id).toBe(
      cross.length + insert.length,
    );
    expect(report.splits.find((s) => s.name === "OLL")?.caseId, item.id).toBe(
      item.id,
    );
  }
});
