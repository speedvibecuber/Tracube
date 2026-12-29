import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { apply, inverse, solved, turn } from "./cube";
import { extract } from "./cubies";
import { findCase } from "./catalog";
import { eligible } from "./analysis";
import { Drill, type Attempt } from "./training";
import { infiniteTask, standard, Infinite, validFlow } from "./infinite";
import { backup, restore, attempts } from "./storage";
import { GanSequence } from "./ganSequence";
import { rings } from "./cfop";
const ring = rings.find((r) => r.base === "D")!;
let at = 100;
function event(move: string) {
  at += 100;
  return { move, at, cubeMs: at, serial: (at / 100) % 256, recovered: false };
}
for (const mode of ["all", "three", "ru"] as const)
  for (const delayed of [true, false]) {
    it(`regenerates legal positions in ${mode}, deferred ${delayed}`, () => {
      const f = new Infinite({ ...standard, mode, delayed });
      for (let i = 0; i < 60; i++) {
        const before = f.state;
        extract(before);
        expect(ring.cross(before)).toBe(true);
        const seq = f.hint;
        if (mode === "ru")
          expect(seq.every((m) => "RU".includes(m[0]))).toBe(true);
        expect(seq.length).toBeGreaterThan(0);
        let row: Attempt | undefined;
        for (const m of seq) {
          row = f.feed(event(m), "gan");
          if (row) break;
        }
        expect(row?.flow).toBeDefined();
        expect(row!.initial).toBe(before);
        expect(validFlow(row!)).toBe(true);
        expect(eligible(row!)).toBe(false);
        expect(f.held.length).toBe(delayed ? 1 : 0);
        expect(ring.pairs.filter((p) => p.done(f.state)).length).toBe(
          4 - f.active.length + f.held.length,
        );
        expect(f.count).toBe(i + 1);
      }
    });
  }
it("keeps GAN snapshots physical across virtual resets, blocked slots, a pause and a case change", async () => {
  const d = new Drill(
    "gan",
    true,
    false,
    infiniteTask({ ...standard, mode: "ru" }),
  );
  const rows: Attempt[] = [];
  const stream = new GanSequence(
    d,
    (row) => rows.push(row),
    () => {
      throw Error("unexpected loss");
    },
    () => {},
    () => {},
  );
  let physical = solved;
  function send(seq: string[]) {
    for (const m of seq) {
      const e = event(m);
      physical = turn(physical, m);
      stream.receive({ kind: "turn", event: e });
      stream.receive({ kind: "state", state: physical, serial: e.serial });
    }
  }
  const before = d.flow!.state;
  d.flow!.pause(true, at);
  send(["B", "F"]);
  expect(d.flow!.state).toBe(before);
  d.flow!.pause(false, at);
  send(["U", "R"]);
  send(inverse(["U", "R"]));
  send(d.flow!.hint);
  expect(rows.length).toBe(1);
  expect(d.state).toBe(physical);
  expect(d.sensorState).toBe(physical);
  expect(rows[0].clock).toBe("cube");
  expect(d.flow!.state).not.toBe(physical);
  d.restart(at, findCase("PLL T"));
  expect(d.flow).toBeUndefined();
  expect(d.synced).toBe(true);
  expect(d.state).toBe(physical);
  const replay = new Drill(
    "sim",
    false,
    false,
    infiniteTask(rows[0].flow, rows[0]),
  );
  expect(replay.flow?.state).toBe(before);
  expect(replay.flow?.held).toEqual(rows[0].flow?.held);
  stream.close();
  await restore(backup(rows));
  expect(await attempts.get(rows[0].id)).toEqual(rows[0]);
  await expect(
    restore(
      backup([{ ...rows[0], flow: { ...rows[0].flow!, slots: ["BL"] } }]),
    ),
  ).rejects.toThrow();
  await attempts.clear();
});
it("counts simultaneous pairs, guards the cross, and stops a timed challenge even without UI frames", () => {
  const f = new Infinite({
    ...standard,
    limit: 60,
    timed: false,
    mode: "three",
    delayed: true,
  });
  f.held = ["BR"];
  const run = inverse(["R", "U", "L'", "U", "L", "R'"]);
  f.state = f.initial = apply(run);
  for (const m of inverse(run)) f.feed(event(m), "gan");
  expect(f.count).toBe(2);
  expect(f.last?.clock).toBe("unavailable");
  const held = f.state;
  f.pause(true, at);
  at += 65000;
  f.pause(false, at);
  expect(f.remaining(at)).toBeGreaterThan(0);
  at += 61000;
  f.feed(event("R"), "gan");
  expect(f.state).toBe(held);
});

it("replaces a solved pair without shifting other F2L pieces on U", () => {
  const f = new Infinite(standard);
  for (let i = 0; i < 30; i++) {
    const before = f.state;
    for (const m of f.hint) {
      const row = f.feed(event(m), "sim");
      if (!row) continue;
      const end = extract(
        apply(
          row.moves.map((m) => m.move),
          before,
        ),
      );
      const next = extract(f.state);
      for (const p of [0, 1, 2, 3]) {
        if (end.cp[p] >= 4)
          expect([next.cp[p], next.co[p]]).toEqual([end.cp[p], end.co[p]]);
        if (end.ep[p] >= 8)
          expect([next.ep[p], next.eo[p]]).toEqual([end.ep[p], end.eo[p]]);
      }
      break;
    }
  }
  expect(f.count).toBe(30);
});
