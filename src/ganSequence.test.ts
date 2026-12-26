import { findCase } from "./catalog";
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
  const correct = vi.fn();
  const stream = new GanSequence(d, save, lost, request, vi.fn(), correct);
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
  return { d, stream, save, lost, request, move, state, run, correct };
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

it("saves once and excludes an unstamped first move in a driver history burst", () => {
  const { d, move, state, run, request, save, lost } = fixture();
  run(setup);
  const first = d.serial! + 1;
  state(first + 3, apply(pll.slice(0, 4), d.sensorState));
  move(first + 3, pll[3]);
  vi.advanceTimersByTime(850);
  expect(request).toHaveBeenCalledTimes(2);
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
      vi.advanceTimersByTime(29);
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

it("keeps the hardware duration even when Bluetooth reorders the first or last pair", () => {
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
    expect(d.result).toMatchObject({
      clock: "cube",
      ms: (pll.length - 1) * 50,
    });
    expect(eligible(d.result!)).toBe(true);
  }
});

it("excludes the recovery wait from a PLL with a hole between two timestamped ends", () => {
  const { d, run, move, state, save } = fixture();
  run([...setup, ...pll.slice(0, 5)]);
  const missing = d.serial! + 1;
  state(missing, turn(d.sensorState, pll[5]));
  move(missing + 1, pll[6]);
  vi.advanceTimersByTime(1500);
  run(pll.slice(7));
  expect(d.result!.moves[5]).toMatchObject({ cubeMs: null, recovered: true });
  expect(d.result!.moves.at(-1)!.at - d.result!.moves[0].at).toBeGreaterThan(
    1500,
  );
  expect(d.result).toMatchObject({ clock: "cube", ms: 650, status: "ok" });
  expect(eligible(d.result!)).toBe(true);
  expect(save).toHaveBeenCalledOnce();
});
it("repairs a late finish timestamp exactly once without applying the turn again", () => {
  const { d, run, move, state, save, correct } = fixture();
  run([...setup, ...pll.slice(0, -1)]);
  const last = d.serial! + 1;
  state(last, solved);
  vi.advanceTimersByTime(1500);
  expect(d.result).toMatchObject({ clock: "estimated", ms: 650 });
  expect(eligible(d.result!)).toBe(false);
  const id = d.result!.id;
  move(last, "B");
  expect(correct).not.toHaveBeenCalled();
  move(last, pll.at(-1)!);
  move(last, pll.at(-1)!);
  expect(correct).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ id, clock: "cube", ms: 650 }),
  );
  expect(save).toHaveBeenCalledOnce();
  expect(d.result!.moves).toHaveLength(pll.length);
  expect(d.state).toBe(solved);
  expect(eligible(d.result!)).toBe(true);
});
it("can repair a recovered first move while a solve is still in progress", () => {
  const { d, run, move, save, correct } = fixture();
  run(setup);
  const first = d.serial! + 1;
  move(first, pll[0], true);
  run(pll.slice(1, 6));
  move(first, pll[0]);
  run(pll.slice(6));
  expect(d.result).toMatchObject({ clock: "cube", ms: 650 });
  expect(eligible(d.result!)).toBe(true);
  expect(save).toHaveBeenCalledOnce();
  expect(correct).not.toHaveBeenCalled();
});

it("stops a silent final turn after one snapshot, then accepts its real stamp", () => {
  const { d, run, request, state, move, save, correct } = fixture();
  run([...setup, ...pll.slice(0, -1)]);
  const last = d.serial! + 1;
  vi.advanceTimersByTime(119);
  expect(request).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(request).toHaveBeenCalledOnce();
  state(last, solved);
  vi.advanceTimersByTime(45);
  expect(save).toHaveBeenCalledOnce();
  expect(d.result).toMatchObject({ clock: "estimated", ms: 650 });
  move(last, pll.at(-1)!);
  expect(correct).toHaveBeenCalledOnce();
  expect(d.result?.ms).toBe(650);
  vi.advanceTimersByTime(2000);
  expect(request).toHaveBeenCalledOnce();
});

it("drains the queued suffix immediately on receipt of late proof, with no second wait", () => {
  const { d, run, move, request, state, save } = fixture();
  run([...setup, ...pll.slice(0, 7)]);
  const missing = d.serial! + 1;
  for (let i = 8; i < pll.length; i++) move(missing + i - 7, pll[i]);
  vi.advanceTimersByTime(90);
  expect(request).toHaveBeenCalledOnce();
  state(missing + pll.length - 8, solved);
  expect(save).toHaveBeenCalledOnce();
  expect(d.result?.ms).toBe(650);
  vi.advanceTimersByTime(2000);
  expect(request).toHaveBeenCalledOnce();
});

it("leaves room for an out-of-order direct finish and cancels all probes", () => {
  const { d, run, move, request, state } = fixture();
  run([...setup, ...pll.slice(0, -1)]);
  const last = d.serial! + 1;
  state(last, solved);
  vi.advanceTimersByTime(40);
  move(last, pll.at(-1)!);
  vi.advanceTimersByTime(2000);
  expect(request).not.toHaveBeenCalled();
  expect(d.result?.moves.at(-1)?.recovered).toBe(false);
});

it("asks the driver to flush a silent burst only once and cancels on close", () => {
  for (const close of [false, true]) {
    const { run, stream, request } = fixture();
    run([...setup, ...pll.slice(0, 4)]);
    vi.advanceTimersByTime(539);
    expect(request).not.toHaveBeenCalled();
    if (close) stream.close();
    vi.advanceTimersByTime(3000);
    expect(request).toHaveBeenCalledTimes(close ? 0 : 1);
  }
});

it("checks a silent end of setup and never starts timing from the snapshot", () => {
  const { run, d, request, state } = fixture();
  run(setup.slice(0, -1));
  vi.advanceTimersByTime(120);
  expect(request).toHaveBeenCalledOnce();
  expect(d.readyAt).toBeUndefined();
  state(d.serial! + 1, apply(setup));
  vi.advanceTimersByTime(45);
  expect(d.readyAt).toBeDefined();
  expect(d.moves).toHaveLength(0);
  run(pll);
  expect(d.result?.ms).toBe(650);
});

it("updates the original solve after the next scramble has started, even across rollover", () => {
  const { d, run, move, save, correct, stream } = fixture(
    255 - setup.length - pll.length,
  );
  run([...setup, ...pll.slice(0, -1)]);
  move(255, pll.at(-1)!, true);
  const old = d.result!;
  expect(old.clock).toBe("estimated");
  d.restart(performance.now());
  run(setup.slice(0, 4));
  const before = d.state;
  const late = {
    serial: 255,
    move: pll.at(-1)!,
    recovered: false,
    at: performance.now(),
    cubeMs: 255 * 50 + 16,
  };
  stream.receive({ kind: "turn", event: late });
  stream.receive({ kind: "turn", event: late });
  expect(correct).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ id: old.id, ms: 666, clock: "cube" }),
  );
  expect(d.result).toBeUndefined();
  expect(d.state).toBe(before);
  expect(save).toHaveBeenCalledOnce();
});

it("associates a late final timestamp with the correct case only while its counter is unambiguous", () => {
  for (const delay of [4, 128]) {
    const { d, run, move, correct } = fixture();
    run([...setup, ...pll.slice(0, -1)]);
    const final = d.serial! + 1;
    move(final, pll.at(-1)!, true);
    const previous = d.result!;
    d.restart(performance.now(), findCase("PLL H"));
    run(Array(delay).fill("U"));
    move(final, "L");
    expect(correct).not.toHaveBeenCalled();
    move(final, pll.at(-1)!);
    expect(correct).toHaveBeenCalledTimes(delay === 4 ? 1 : 0);
    if (delay === 4)
      expect(correct).toHaveBeenCalledWith(
        expect.objectContaining({ id: previous.id, clock: "cube", ms: 650 }),
      );
    expect(d.task.id).toBe("PLL H");
    expect(d.result).toBeUndefined();
  }
});
