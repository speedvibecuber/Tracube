import "fake-indexeddb/auto";
import { it, expect, vi } from "vitest";
import {
  apply,
  faces,
  inverse,
  pll,
  scramble,
  setup,
  solved,
  target,
  turn,
} from "./cube";
import { Timer, format, inspectionPenalty } from "./timer";
import { average, eligible } from "./analysis";
import { Drill, type Attempt } from "./training";
import { attempts, backup, restore, variants, sessions } from "./storage";
import { normalize, Simulator } from "./adapters";

const create = (strict = false, auf = false) => new Drill("gan", strict, auf);
function feed(d: Drill, seq: string[]) {
  return seq
    .map((move) =>
      d.feed({
        move,
        serial: ((d.serial ?? 250) + 1) % 256,
        at: ++now,
        cubeMs: null,
        recovered: false,
      }),
    )
    .filter(Boolean);
}
let now = 0;
function run(seq = pll, d = create()) {
  feed(d, [...setup, ...seq]);
  return d.result!;
}
it("maps quarter turns and reverses scrambles", () => {
  for (const f of faces) expect(apply([f, f, f, f])).toBe(solved);
  expect(turn(solved, "R").slice(0, 9)).toBe("UUFUUFUUF");
  const mix = scramble();
  expect(apply(inverse(mix), apply(mix))).toBe(solved);
  expect(() => turn(solved, "x")).toThrow();
});
it("swaps just two top corners and two edges with the T permutation", () => {
  expect(target.slice(0, 9)).toBe("UUUUUUUUU");
  expect(target.slice(27, 36)).toBe("DDDDDDDDD");
  for (const start of [9, 18, 36, 45])
    expect(target.slice(start + 3, start + 9)).toBe(
      solved.slice(start + 3, start + 9),
    );
  expect(apply(pll)).toBe(target);
  expect(apply(pll, target)).toBe(solved);
  expect(target).not.toBe(solved);
});
it("corrects a wrong turn and accepts R R for R2", () => {
  const d = create();
  feed(d, ["B", "U"]);
  expect(apply(d.route, d.state)).toBe(target);
  feed(
    d,
    d.route.flatMap((m) => (m === "R2" ? ["R", "R"] : [m])),
  );
  expect(d.readyAt).toBeDefined();
  expect(d.moves).toHaveLength(0);
});
it("handles burst, rollover, duplicate and exactly one finish", () => {
  const d = create(true);
  feed(d, setup);
  const duplicate = {
    move: "R",
    serial: d.serial!,
    at: 0,
    cubeMs: null,
    recovered: false,
  };
  expect(d.feed(duplicate)).toBeUndefined();
  expect(feed(d, [...pll, "R", "R'"])).toHaveLength(1);
  expect(d.result?.ms).toBe(pll.length - 1);
  expect(d.result?.reaction).toBe(1);
  expect(d.result?.status).toBe("ok");
  d.repeat(now);
  expect(run(pll, d).status).toBe("ok");
});
it("keeps lost and interrupted solves outside records", () => {
  for (const reason of ["disconnect", "lost"] as const) {
    const d = create();
    feed(d, [...setup, "R"]);
    if (reason === "disconnect") d.interrupt(reason);
    else
      d.feed({
        move: "U",
        serial: d.serial! + 2,
        at: 1,
        cubeMs: null,
        recovered: false,
      });
    expect(d.result?.status).toBe(reason);
    expect(eligible(d.result!)).toBe(false);
    expect(feed(d, pll.slice(1))).toEqual([]);
  }
});
it("refuses alternate solutions only in strict mode", () => {
  expect(run(setup, create(true)).status).toBe("strict");
  expect(run(setup).status).toBe("ok");
  expect(
    run(
      pll.flatMap((m) => (m === "R2" ? ["R'", "R'"] : [m])),
      create(true),
    ).status,
  ).toBe("ok");
});
it("accepts a final AUF when enabled and repeats from the current state", () => {
  const d = create(false, true);
  // Insert (F U F′ U′)⁶ between the final F′ and U, then cancel both ends.
  const path = [
    ...pll.slice(0, -1),
    ...Array(6).fill(["F", "U", "F'", "U'"]).flat().slice(1, -1),
  ];
  expect(apply(path, target)).toBe(turn(solved, "U"));
  expect(run(path)).toBeUndefined();
  run(path, d);
  expect(d.result?.status).toBe("ok");
  d.repeat(now);
  expect(apply(d.route, d.state)).toBe(target);
});
it("filters simulated and recovered data and trims one DNF", () => {
  const ok = run();
  const rows: Attempt[] = [1, 2, 3, 4, 5].map((n) => ({ ...ok, ms: n * 1000 }));
  rows[0].penalty = "DNF";
  expect(average([{ ...ok, source: "sim" }, ...rows], 5)).toBe(4000);
  rows[1].penalty = "DNF";
  expect(average(rows, 5)).toBe(Infinity);
  expect(average(rows, 12)).toBeUndefined();
  expect(
    eligible({ ...ok, moves: [{ ...ok.moves[0], recovered: true }] }),
  ).toBe(false);
});
it("starts on release after hold, stops once on press", () => {
  const t = new Timer();
  t.press(0);
  t.release(100, 300);
  expect(t.start).toBeUndefined();
  t.press(200);
  t.press(400);
  t.release(500, 300);
  expect(t.press(2500)).toBe(2000);
  t.release(2600, 300);
  expect(t.start).toBeUndefined();
  expect(format(63789)).toBe("1:03.78");
});
it("imports a backup atomically and skips existing IDs", async () => {
  const rows = [run(), run()];
  const data = backup(rows);
  expect(await restore(data)).toBe(2);
  expect(await restore(data)).toBe(0);
  expect(await attempts.bulkGet(rows.map((r) => r.id))).toEqual(rows);
  await expect(
    restore(backup([run(), { ...run(), ms: -5 }])),
  ).rejects.toThrow();
  expect(await attempts.count()).toBe(2);
});
it("normalizes hardware messages and keeps the simulator independent", () => {
  expect(
    normalize({
      timestamp: 0,
      type: "MOVE",
      move: "R",
      serial: 2,
      cubeTimestamp: 5,
      localTimestamp: null,
      face: 1,
      direction: 0,
    }),
  ).toMatchObject({
    kind: "turn",
    event: { move: "R", recovered: true, cubeMs: 5 },
  });
  const send = vi.fn();
  new Simulator(send).turn("B");
  expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: "turn" }));
});
it("preserves actual preparation with corrections and separates assistance", () => {
  const d = create();
  feed(d, ["B", "B'", ...setup]);
  d.assisted = true;
  feed(d, pll);
  const row = d.result!;
  expect(
    apply(
      row.preparation!.map((m) => m.move),
      row.preparedFrom,
    ),
  ).toBe(target);
  expect(eligible(row)).toBe(false);
  d.repeat(now);
  expect(run(pll, d).assisted).toBe(false);
});
it("computes Ao12 with a penalty and ignores missing or invalid data", () => {
  const row = run();
  const list: Attempt[] = Array.from({ length: 12 }, (_, i) => ({
    ...row,
    ms: (i + 1) * 1000,
  }));
  list[2].penalty = "+2";
  expect(average(list, 12)).toBe(6700);
  expect(
    average([...list.slice(0, 11), { ...row, status: "lost" }], 12),
  ).toBeUndefined();
});

it("round-trips variants atomically, rejects conflicting names and still reads v1", async () => {
  const entry = { caseId: "PLL T", name: "Inverse", moves: inverse(pll) };
  const payload = backup([], [entry]);
  await restore(payload);
  await restore(payload);
  expect(await variants.toArray()).toEqual([entry]);
  await expect(
    restore(
      backup(
        [],
        [
          { ...entry, name: "New" },
          { ...entry, moves: pll },
        ],
      ),
    ),
  ).rejects.toThrow();
  expect(await variants.toArray()).toEqual([entry]);
  await expect(
    restore(backup([], [{ ...entry, name: "wrong", moves: ["R"] }])),
  ).rejects.toThrow();
  expect(
    await restore(
      JSON.stringify({ version: 1, format: "tracube", attempts: [] }),
    ),
  ).toBe(0);
});
it("applies inspection penalties at exactly 15 and 17 seconds", () => {
  expect([0, 14999.9, 15000, 16999, 17000].map(inspectionPenalty)).toEqual([
    "ok",
    "ok",
    "+2",
    "+2",
    "DNF",
  ]);
});
it("keeps a manually stopped GAN time and can start the next route", () => {
  const d = create();
  feed(d, [...setup, "R", "U"]);
  const row = d.stop(now + 1200)!;
  expect(row.penalty).toBe("DNF");
  expect(row.ms).toBe(1201);
  expect(row.manualStop).toBe(true);
  expect(d.stop(now + 1300)).toBeUndefined();
  d.restart(now + 1500);
  expect(d.moves).toHaveLength(0);
  expect(d.result).toBeUndefined();
  expect(d.plan || d.route.length).toBeTruthy();
});
it("restores named sessions and attempts together and rejects a dangling reference", async () => {
  const group = { id: crypto.randomUUID(), name: "Routines", created: 12345 };
  const a = { ...run(), sessionId: group.id };
  await expect(restore(backup([a]))).rejects.toThrow();
  await restore(backup([a], [], [], [], undefined, [], [group]));
  expect(await sessions.get(group.id)).toEqual(group);
  expect((await attempts.get(a.id))?.sessionId).toBe(group.id);
});
