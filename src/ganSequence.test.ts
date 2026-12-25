import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { eligible } from "./analysis";
import { apply, faces, pll, setup, solved, turn } from "./cube";
import { GanSequence } from "./ganSequence";
import { Drill } from "./training";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function fixture(serial = 0) {
  const d = new Drill("gan", true);
  d.serial = serial;
  const save = vi.fn(),
    lost = vi.fn(),
    request = vi.fn();
  const stream = new GanSequence(d, save, lost, request, vi.fn());
  function move(serial: number, move: string, recovered = false) {
    stream.receive({
      kind: "turn",
      event: {
        serial: serial % 256,
        move,
        at: performance.now(),
        cubeMs: recovered ? null : serial * 50,
        recovered,
      },
    });
  }
  function state(serial: number, state: string) {
    stream.receive({ kind: "state", serial: serial % 256, state });
  }
  function run(moves: string[]) {
    for (const step of moves) {
      vi.advanceTimersByTime(35);
      move(d.serial! + 1, step);
    }
  }
  return { d, stream, save, lost, request, move, state, run };
}

it("keeps a burst in sensor order despite old, duplicate and early notifications across 255/0", () => {
  const { d, move, state, request, lost } = fixture(254);
  state(255, turn(solved, "R"));
  move(0, "U");
  move(0, "U");
  vi.advanceTimersByTime(40);
  move(255, "R");
  state(255, turn(solved, "R"));
  move(255, "R");
  state(0, apply(["R", "U"]));
  vi.advanceTimersByTime(2000);
  expect(d.synced).toBe(true);
  expect(d.preparation.map((m) => m.move)).toEqual(["R", "U"]);
  expect(d.preparation.map((m) => m.at)).toEqual([40, 40]);
  expect(d.preparation[1].receivedAt).toBe(0);
  expect(request).not.toHaveBeenCalled();
  expect(lost).not.toHaveBeenCalled();
});

it("ignores an unchanged state at rollover, without swallowing the next real move", () => {
  const { d, move, state } = fixture(255);
  state(0, solved);
  vi.advanceTimersByTime(2000);
  move(0, "R");
  expect(d.sensorState).toBe(turn(solved, "R"));
  expect(d.synced).toBe(true);
});

it("accepts a delayed driver history burst, saves once and excludes recovered execution from records", () => {
  const { d, move, state, run, request, save, lost } = fixture();
  run(setup);
  const first = d.serial! + 1;
  state(first + 3, apply(pll.slice(0, 4), d.sensorState));
  move(first + 3, pll[3]);
  vi.advanceTimersByTime(850);
  expect(request).toHaveBeenCalledOnce();
  move(first + 2, pll[2], true);
  move(first + 1, pll[1], true);
  move(first, pll[0], true);
  run(pll.slice(4));
  vi.advanceTimersByTime(2000);
  expect(lost).not.toHaveBeenCalled();
  expect(save).toHaveBeenCalledOnce();
  expect(d.result?.moves.map((m) => m.move)).toEqual(pll);
  expect(eligible(d.result!)).toBe(false);
});

it("infers only a unique missing quarter turn, after waiting for live notifications", () => {
  for (const f of faces)
    for (const m of [f, f + "'"]) {
      const { d, move, state } = fixture();
      state(1, turn(solved, m));
      vi.advanceTimersByTime(15);
      move(2, "F");
      vi.advanceTimersByTime(1484);
      expect(d.preparation).toHaveLength(0);
      vi.advanceTimersByTime(1);
      move(1, m);
      expect(d.preparation).toHaveLength(2);
      expect(d.preparation[0]).toMatchObject({
        move: m,
        recovered: true,
        cubeMs: null,
      });
      expect(d.state).toBe(apply([m, "F"]));
    }
});

it("interrupts a real gap only once and never guesses a half turn or multiple missing moves", () => {
  for (const kind of ["gap", "double", "multiple"]) {
    const { d, move, state, save, run, lost } = fixture();
    run([...setup, "R"]);
    const next = d.serial! + 1;
    if (kind === "gap") move(next + 1, "F");
    if (kind === "double") state(next, turn(d.sensorState, "R2"));
    if (kind === "multiple") state(next + 1, apply(["F", "B"], d.sensorState));
    vi.advanceTimersByTime(1499);
    expect(d.synced).toBe(true);
    vi.advanceTimersByTime(1);
    move(next, "U");
    expect(lost).toHaveBeenCalledWith("gap");
    expect(save).toHaveBeenCalledOnce();
    expect(d.result?.status).toBe("lost");
    expect(eligible(d.result!)).toBe(false);
  }
});

it("checks a contradictory snapshot at its own serial before saving a finish", () => {
  const { d, run, move, state, save, lost } = fixture();
  run([...setup, ...pll.slice(0, -1)]);
  const last = d.serial! + 1;
  state(last, turn(solved, "R"));
  move(last, pll.at(-1)!);
  expect(lost).toHaveBeenCalledWith("mismatch");
  expect(d.result?.status).toBe("lost");
  expect(save).toHaveBeenCalledOnce();
});

it("rejects a divergent current snapshot but cancels pending recovery after disconnect", () => {
  const bad = fixture();
  bad.state(0, turn(solved, "R"));
  expect(bad.lost).toHaveBeenCalledWith("mismatch");
  const { stream, d, state, request, lost } = fixture();
  state(1, turn(solved, "R"));
  stream.close();
  vi.advanceTimersByTime(2000);
  expect(request).not.toHaveBeenCalled();
  expect(lost).not.toHaveBeenCalled();
  expect(d.state).toEqual(solved);
});

it("recovers a single hole from a later state and a known suffix, without counting the time", () => {
  const { d, run, move, state, save } = fixture(236);
  run(setup);
  const next = d.serial! + 1;
  for (let i = 1; i < 8; i++) move(next + i, pll[i]);
  state(next + 7, apply(pll.slice(0, 8), d.sensorState));
  vi.advanceTimersByTime(1500);
  run(pll.slice(8));
  expect(d.result?.moves.map((m) => m.move)).toEqual(pll);
  expect(d.result?.moves[0]).toMatchObject({ recovered: true, cubeMs: null });
  expect(d.result?.status).toBe("ok");
  expect(save).toHaveBeenCalledOnce();
  expect(eligible(d.result!)).toBe(false);
});

it("keeps a complete reordered PLL in the replay but protects records when timing boundaries are uncertain", () => {
  for (const swapped of [0, 4, pll.length - 2]) {
    const { d, run, move } = fixture();
    run([...setup, ...pll.slice(0, swapped)]);
    const next = d.serial! + 1;
    move(next + 1, pll[swapped + 1]);
    vi.advanceTimersByTime(35);
    move(next, pll[swapped]);
    run(pll.slice(swapped + 2));
    expect(d.result?.moves.map((m) => m.move)).toEqual(pll);
    expect(d.result?.status).toBe("ok");
    expect(eligible(d.result!)).toBe(swapped === 4);
  }
});
