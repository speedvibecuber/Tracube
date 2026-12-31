import { freeTask } from "./catalog";
import { expect, it } from "vitest";
import { calibrationSteps, frames } from "./calibration";
import {
  apply,
  fromSensor,
  flipFrame,
  yellowFrame,
  inverse,
  faces,
  pll,
  setup,
  solved,
  target,
} from "./cube";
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
    expect(fromSensor(d.sensorState, frame)).toBe(target);
    expect(
      fromSensor(apply(["R", "D", "L", "B", "U", "F"].map(raw)), frame),
    ).toBe(apply(["R", "D", "L", "B", "U", "F"]));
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
it("keeps calibration progress on mistakes and guides the inverse moves without losing sync", () => {
  for (const seq of [
    ["U'"],
    ["U", "U"],
    ["U", "U'", "D"],
    ["U", "U'", "F", "F'", "L"],
  ]) {
    const d = new Drill("gan");
    d.startCalibration();
    let serial = 0;
    for (const move of seq) d.feed(sample(move, serial++));
    expect(d.synced).toBe(true);
    const step = seq.length - 1;
    const undo = inverse(seq.slice(-1))[0];
    expect(d.calibration?.undo).toBe(undo);
    d.feed(sample("B", serial++));
    d.feed(sample("B'", serial++));
    d.feed(sample(undo, serial++));
    expect(d.calibration?.step).toBe(step);
    expect(d.calibration?.undo).toBeUndefined();
    for (const move of calibrationSteps.slice(step))
      d.feed(sample(move, serial++));
    expect(d.sensorFaces).toBe(faces);
    expect(d.state).toBe(solved);
    expect(d.sensorState).toBe(solved);
    expect(d.preparation).toHaveLength(0);
    expect(d.result).toBeUndefined();
  }
});
it("can leave calibration mid-pair, keeps real position and still detects missing counters", () => {
  const d = new Drill("gan");
  d.startCalibration();
  d.feed(sample("U", 0));
  d.feed(sample("R", 1));
  d.skipCalibration(100);
  expect(d.synced).toBe(true);
  expect(d.state).toBe(apply(["U", "R"]));
  expect(d.plan?.from).toBe(d.state);
  const gap = new Drill("gan");
  gap.startCalibration();
  gap.feed(sample("U", 0));
  gap.feed(sample("U'", 2));
  expect(gap.synced).toBe(false);
  expect(gap.result).toBeUndefined();
});
it("keeps tracking turns while away without starting a timer or recording a phantom solve", () => {
  const d = new Drill("gan");
  d.setPaused(true, 30);
  [...setup, ...pll, "D"].forEach((m, i) => d.feed(sample(m, i)));
  expect(d.readyAt).toBeUndefined();
  expect(d.result).toBeUndefined();
  expect(d.moves).toHaveLength(0);
  d.setPaused(false, 90);
  expect(d.plan?.from).toBe(apply(["D"]));
  expect(d.synced).toBe(true);
});
it("restarts an unfinished solve once without losing the device, position or counter", () => {
  const d = new Drill("gan");
  [...setup, "L"].forEach((m, i) => d.feed(sample(m, i)));
  const before = d.state;
  const serial = d.serial;
  expect(d.restart(100)?.status).toBe("cancel");
  expect(d.restart(101)).toBeUndefined();
  expect(d.plan?.from).toBe(before);
  expect(d.synced).toBe(true);
  expect(d.serial).toBe(serial);
  d.feed(sample("L'", setup.length + 1));
  expect(d.readyAt).toBeDefined();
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
    "comparable",
  );
  expect(
    compareClocks([{ ...moves[0], recovered: true, cubeMs: null }, moves[1]])
      .kind,
  ).toBe("recovered");
});

it("warns about a strict deviation without rejecting the first half of a double turn", () => {
  const d = new Drill("gan", true);
  const i = pll.indexOf("R2");
  const steps = [...setup, ...pll.slice(0, i), "R'"];
  steps.forEach((move, n) => d.feed(sample(move, n)));
  expect(d.offSequence).toBe(false);
  d.feed(sample("U", steps.length));
  expect(d.offSequence).toBe(true);
  expect(d.synced).toBe(true);
  expect(d.result).toBeUndefined();
  expect(d.restart(100)?.status).toBe("cancel");
  expect(d.offSequence).toBe(false);
});

it("keeps the raw GAN position when alternating yellow-up drills and white-up solves", () => {
  const d = new Drill("gan", true);
  d.alignSensor();
  expect(d.sensorFaces).toBe(yellowFrame);
  const raw = (move: string) =>
    yellowFrame[faces.indexOf(move[0])] + move.slice(1);
  const snapshot = apply(setup.map(raw));
  d.startAt(snapshot, 10);
  expect(d.state).toBe(target);
  expect(d.readyAt).toBe(10);
  const task = d.task;
  d.repeat(12, freeTask(["F"]));
  expect(d.sensorFaces).toBeUndefined();
  expect(d.state).toBe(snapshot);
  d.repeat(15, task);
  expect(d.sensorState).toBe(snapshot);
  expect(d.state).toBe(target);
  pll.forEach((move, i) => d.feed(sample(raw(move), i)));
  expect(d.result?.status).toBe("ok");
  expect(d.result?.moves.map((m) => m.move)).toEqual(pll);
  for (const frame of frames) {
    expect(frames).toContain(flipFrame(frame));
    expect(flipFrame(flipFrame(frame))).toBe(frame);
  }
});
