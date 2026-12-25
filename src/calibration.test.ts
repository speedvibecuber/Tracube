import { expect, it } from "vitest";
import { calibrationSteps, frames } from "./calibration";
import { apply, faces, pll, setup, solved, target } from "./cube";
import { compareClocks } from "./analysis";
import { Drill, type Move } from "./training";

const sample = (move: string, i: number): Move => ({
  move,
  at: 20_000 + i * 120,
  serial: (249 + i) % 256,
  cubeMs: i * 115,
  recovered: false,
});

it("calibrates every proper rotation and preserves the physical and replay states independently", () => {
  expect(new Set(frames).size).toBe(24);
  expect(frames).toContain("UBRDFL");
  expect(frames).not.toContain("ULFDRB");
  for (const frame of frames) {
    const d = new Drill("gan", true);
    d.startCalibration();
    const raw = (move: string) => frame[faces.indexOf(move[0])] + move.slice(1);
    let i = 0;
    for (const step of calibrationSteps) {
      const event = sample(raw(step), i++);
      d.feed(event);
      d.feed(event);
      expect(d.result).toBeUndefined();
    }
    expect(d.sensorFaces).toBe(frame);
    expect(d.calibration).toBeUndefined();
    expect(d.sensorState).toBe(solved);
    expect(d.preparation).toEqual([]);
    expect(d.readyAt).toBeUndefined();
    for (const move of setup) d.feed(sample(raw(move), i++));
    expect(d.sensorState).toBe(apply(setup.map(raw)));
    expect(d.state).toBe(target);
    for (const move of pll) d.feed(sample(raw(move), i++));
    expect(d.result?.status).toBe("ok");
    expect(d.result?.moves.map((m) => m.move)).toEqual(pll);
    expect(d.sensorState).toBe(solved);
    expect(d.result?.preparation?.map((m) => m.move)).toEqual(setup);
    expect(d.result?.sensorFaces).toEqual(frame);
    d.repeat(45_000);
    d.feed(sample(raw(setup[0]), i++));
    expect(d.state).toBe(apply([setup[0]]));
  }
});
it("rejects wrong direction, opposite faces, mirrored frames, gaps and recovered turns without an attempt", () => {
  for (const seq of [
    ["U'"],
    ["U", "U"],
    ["U", "U'", "D"],
    ["U", "U'", "F", "F'", "L"],
  ]) {
    const d = new Drill("gan");
    d.startCalibration();
    seq.forEach((move, i) => d.feed(sample(move, i)));
    expect(d.synced).toBe(false);
    expect(d.result).toBeUndefined();
  }
  for (const event of [
    sample("U'", 2),
    { ...sample("U'", 1), recovered: true },
  ]) {
    const d = new Drill("gan");
    d.startCalibration();
    d.feed(sample("U", 0));
    d.skipCalibration();
    expect(d.calibration?.step).toBe(1);
    d.feed(event);
    expect(d.synced).toBe(false);
    expect(d.result).toBeUndefined();
  }
});

it("compares clock intervals independently of epoch and flags unusable timestamps", () => {
  const moves = ["U", "R", "F"].map(sample);
  moves[1].at += 50;
  expect(compareClocks(moves)).toEqual({
    kind: "comparable",
    cubeMs: 230,
    maxOffset: 55,
  });
  expect(compareClocks([]).kind).toBe("missing");
  for (const [cubeMs, kind] of [
    [null, "missing"],
    [0, "invalid"],
    [115, "invalid"],
  ] as const) {
    expect(compareClocks([...moves, { ...sample("R", 3), cubeMs }]).kind).toBe(
      kind,
    );
  }
  expect(compareClocks([{ ...moves[0], recovered: true }, moves[1]]).kind).toBe(
    "recovered",
  );
});
