import { it, expect } from "vitest";
import { measureGan, timedAttempt, replayTimes, receptionMs } from "./timing";
import { eligible, time, timingIssue, average } from "./analysis";
import { Drill, type Move } from "./training";
import { setup, pll } from "./cube";

const series = (stamps: (number | null)[], receipts: number[]): Move[] =>
  stamps.map((cubeMs, i) => ({
    cubeMs,
    move: "U",
    serial: (254 + i) % 256,
    at: receipts[i],
    recovered: cubeMs == null,
  }));

function attempt() {
  const d = new Drill("gan");
  [...setup, ...pll].forEach((move, i) => {
    const recovered = i === setup.length + 4 || i === setup.length + 5;
    d.feed({
      move,
      serial: (230 + i) % 256,
      at: i < setup.length ? 100 * i : 3000,
      cubeMs: recovered ? null : 400000 + 80 * i,
      recovered,
    });
  });
  return d.result!;
}

it("times a single batch on the cube, interpolates only replay frames, and keeps raw data", () => {
  const a = attempt();
  expect(a).toMatchObject({ ms: 1040, clock: "cube" });
  expect(receptionMs(a.moves)).toBe(0);
  expect(replayTimes(a)).toEqual(pll.map((_, i) => 80 * i));
  expect(a.moves[4].cubeMs).toBeNull();
  expect(eligible(a)).toBe(true);
  expect(average(Array(5).fill(a), 5)).toBe(1040);
  expect(time({ ...a, penalty: "+2" })).toBe(3040);
  expect(eligible({ ...a, assisted: true })).toBe(false);
  expect(eligible({ ...a, status: "strict" })).toBe(false);
});
it("projects historical GAN times without updating stored values or manual times", () => {
  const original = { ...attempt(), clock: "reception" as const, ms: 2350 };
  const fixed = timedAttempt(original);
  expect(fixed.ms).toBe(1040);
  expect(original.ms).toBe(2350);
  expect(fixed.moves).toBe(original.moves);
  for (const source of ["entry", "keyboard", "sim"] as const) {
    const other = { ...original, source };
    expect(timedAttempt(other)).toBe(other);
  }
});
it("distinguishes a hardware clock wrap from a reset, duplicate, corrupt or missing timestamp", () => {
  const moves = series([2 ** 32 - 80, null, 20, 110], [120, 170, 215, 320]);
  expect(measureGan(moves)).toEqual({ clock: "cube", ms: 190 });
  for (const stamps of [
    [100, 80, 500],
    [100, 100, 500],
    [100, NaN, 500],
    [100, 101, 1e9],
    [null, 100, 500],
  ]) {
    const list = series(stamps, [50, 60, 190]).map((m) => ({
      ...m,
      recovered: false,
    }));
    expect(measureGan(list)).toEqual({ clock: "reception", ms: 140 });
  }
});
it("uses original driver arrival boundaries when a callback queue stalls without a cube clock", () => {
  const a = attempt();
  const moves = series([null, null, null, null], [300, 300, 300, 300]);
  moves[0] = { ...moves[0], driverMs: 3000, recovered: false };
  moves[3] = { ...moves[3], driverMs: 3270, recovered: false };
  const result = timedAttempt({ ...a, moves });
  expect(result).toMatchObject({ clock: "driver", ms: 270 });
  expect(replayTimes(result)).toEqual([0, 90, 180, 270]);
  expect(eligible(result)).toBe(true);
});
it("never guesses missing timing edges or admits an incomplete serial sequence", () => {
  const a = attempt();
  for (const [index, issue] of [
    [0, "start"],
    [2, "end"],
  ] as const) {
    const moves = series([50, null, 310], [200, 600, 900]);
    moves[index] = { ...moves[index], cubeMs: null, recovered: true };
    const result = timedAttempt({ ...a, moves });
    expect(timingIssue(result)).toBe(issue);
    expect(eligible(result)).toBe(false);
  }
  const moves = series([30, 60, 90], [100, 200, 300]);
  moves[2].serial = 4;
  expect(measureGan(moves).clock).toBe("unavailable");
});
it("keeps the browser fallback conservative if the first or last pair was reordered", () => {
  for (const index of [0, 1, 2, 3]) {
    const moves = series([null, null, null, null], [0, 70, 140, 210]).map(
      (m) => ({ ...m, recovered: false }),
    );
    moves[index].receivedAt = moves[index].at - 20;
    expect(measureGan(moves).clock).toBe(
      index === 2 ? "reception" : "unavailable",
    );
  }
});
it("estimates only a missing final interval, keeps the replay aligned and excludes estimates", () => {
  const a = attempt();
  const moves = series(
    [200, 280, 365, 1100, 1180, 1260, null],
    [100, 180, 265, 1000, 1080, 1160, 4500],
  );
  const result = timedAttempt({ ...a, moves });
  expect(result).toMatchObject({ clock: "estimated", ms: 1140 });
  expect(replayTimes(result)).toEqual([0, 80, 165, 900, 980, 1060, 1140]);
  expect(moves.at(-1)?.cubeMs).toBeNull();
  expect(eligible(result)).toBe(false);
  expect(average(Array(5).fill(result), 5)).toBeUndefined();
  moves[5].cubeMs = null;
  expect(measureGan(moves).clock).toBe("unavailable");
});

it("measures the median cadence on the cube, including a wrap, and refuses slow or broken sequences", () => {
  const edge = 2 ** 32;
  const moves = series(
    [edge - 160, edge - 100, 10, 90, 180, null],
    [2, 2, 2, 2, 2, 4000],
  );
  expect(measureGan(moves)).toEqual({ clock: "estimated", ms: 425 });
  moves[4].serial++;
  expect(measureGan(moves).clock).toBe("unavailable");
  expect(
    measureGan(series([10, 600, 1200, 1800, null], [10, 600, 1200, 1800, 4100]))
      .clock,
  ).toBe("unavailable");
});
