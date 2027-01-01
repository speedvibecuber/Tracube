import "fake-indexeddb/auto";
import { beforeEach, expect, it } from "vitest";
import { packet, phoneEvents, type PhoneSolve } from "./exchange";
import { mergePhone, phoneSnapshot, asAttempt } from "./mobile";
import { db, attempts, sessions, backup, restore } from "./storage";
import { apply, solved } from "./cube";
import { replayTimes, timedAttempt } from "./timing";
import { time } from "./analysis";
import { profile, standardSolves } from "./profile";
import { catalog, oriented } from "./catalog";
import { mobileChoice, phoneCase, twoStep } from "./phoneCases";

const example: PhoneSolve = {
  event: 0,
  session: 0,
  timeMs: 8450,
  date: 1700000000000,
  penalty: "none",
  scramble: "U R",
  verified: true,
  smartCube: true,
  moves: [
    { move: "R'", tMs: 0 },
    { move: "U'", tMs: 8450 },
  ],
};
const data = (...solves: PhoneSolve[]) => ({
  version: 1,
  sessions: ["Session 1", "Soir"],
  solves,
  prefs: { nickname: "privé" },
  learned: ["oll-1"],
});
beforeEach(async () => {
  await db.transaction("rw", sessions, attempts, async () => {
    await attempts.clear();
    await sessions.clear();
  });
});

it("imports a 1.63 backup, replays the original clock and round trips through a web backup", async () => {
  const raw = JSON.stringify(data(example));
  expect(await restore(raw)).toBe(1);
  expect(await restore(raw)).toBe(0);
  const a = timedAttempt((await attempts.toArray())[0]);
  expect(a.sessionId).toBe((await sessions.toArray())[0].id);
  expect(a.ms).toBe(8450);
  expect(replayTimes(a)).toEqual([0, 8450]);
  expect(
    apply(
      a.moves.map((m) => m.move),
      a.initial,
    ),
  ).toBe(solved);
  const outbound = await phoneSnapshot();
  expect(outbound.solves[0]).toMatchObject({ ...example, session: 1 });
  expect(outbound).not.toHaveProperty("prefs");
  expect(outbound).not.toHaveProperty("learned");
  const web = backup([a], [], [], [], undefined, [], await sessions.toArray());
  await attempts.clear();
  await sessions.clear();
  expect(await restore(web)).toBe(1);
  expect(await mergePhone(outbound)).toBe(0);
  expect((await attempts.toArray())[0].mobile).toMatchObject({
    verified: true,
  });
});
it("retains distinct same-millisecond attempts, diagnoses broken packets and never partly imports", async () => {
  const input = data(example, { ...example }, { ...example, session: 1 });
  expect(await mergePhone(input)).toBe(3);
  expect(await mergePhone(input)).toBe(0);
  const snapshot = await phoneSnapshot();
  const first = snapshot.solves[0];
  await expect(
    mergePhone({
      ...snapshot,
      solves: [
        { ...first, syncId: "w-new" },
        { ...first, timeMs: 20 },
      ],
    }),
  ).rejects.toThrow("Conflicting solve");
  await expect(mergePhone(data({ ...example, event: 9 }))).rejects.toThrow();
  await expect(
    mergePhone(data({ ...example, moves: [{ move: "?", tMs: 0 }] })),
  ).rejects.toThrow();
  expect(await attempts.count()).toBe(3);
  expect(await sessions.count()).toBe(2);
});
it("converges on the newest penalty, preserves the base time and excludes simulations", async () => {
  const row = asAttempt((await packet(data(example))).solves[0]);
  const solve = {
    ...row,
    source: "keyboard" as const,
    mobile: undefined,
    moves: [],
    id: "123",
    caseId: undefined,
  };
  await attempts.bulkPut([solve, { ...solve, source: "sim", id: "456" }]);
  const sent = await phoneSnapshot();
  expect(sent.solves).toHaveLength(1);
  expect(sent.solves[0].syncId).toBe("w-123");
  sent.solves[0].penalty = "+2";
  sent.solves[0].edited = 100;
  expect(await mergePhone(sent)).toBe(1);
  sent.solves[0].penalty = "DNF";
  sent.solves[0].edited = 90;
  expect(await mergePhone(sent)).toBe(0);
  expect(time((await attempts.get("123"))!)).toBe(10450);
  expect((await phoneSnapshot()).solves[0]).toMatchObject({
    timeMs: 8450,
    penalty: "+2",
    edited: 100,
  });
});
it("keeps all seven disciplines and preserves raw Android scrambles and missing traces", async () => {
  const raw = data(
    ...phoneEvents.map((_, event) => ({
      session: 0,
      event,
      timeMs: 1320,
      penalty: "DNF" as const,
      date: 1234,
      scramble: "Position libre",
    })),
  );
  await mergePhone(raw);
  const rows = await attempts.toArray();
  expect(new Set(rows.map((r) => r.event))).toEqual(new Set(phoneEvents));
  expect(rows.some((r) => r.moves.length)).toBe(false);
  expect(
    (await phoneSnapshot()).solves.every(
      (r) => r.scramble === "Position libre",
    ),
  ).toBe(true);
});
it("converts face names on a yellow-up F2L drill without changing its mobile timeline", async () => {
  const moves = ["D", "L", "D'", "L'"].map((move, i) => ({
    move,
    tMs: i * 200,
  }));
  const drill = { ...example, caseId: "f2l-1", scramble: "R U R' U'", moves };
  await mergePhone(data(drill));
  const row = (await attempts.toArray())[0];
  expect(row.caseId).toBe("F2L FR 01");
  expect(
    apply(
      row.moves.map((m) => m.move),
      row.initial,
    ),
  ).toBe(solved);
  expect((await phoneSnapshot()).solves[0].moves).toEqual(moves);
});
it("maps Android F2L IDs by position even when display numbers and internal keys diverge", async () => {
  // Android labels internal f2l-4-bl as F2L 2. Its position is Web BL 03.
  await mergePhone(
    data({
      ...example,
      caseId: "f2l-4-bl",
      scramble: "B' U' B U",
      moves: undefined,
      verified: undefined,
    }),
  );
  const row = (await attempts.toArray())[0];
  expect(row.caseId).toBe("F2L BL 03");
  await attempts.put({
    ...row,
    id: "bl-3",
    mobile: undefined,
    source: "keyboard",
    date: row.date + 1,
  });
  const sent = (await phoneSnapshot()).solves;
  expect(sent.map((s) => s.caseId)).toEqual(["f2l-4-bl", "f2l-4-bl"]);
});
it("computes regularity and a 12 vs 12 trend across sessions without mixing events or exercises", async () => {
  const rows = Array.from({ length: 24 }, (_, i) => ({
    ...example,
    session: i % 2,
    date: 1700000000000 - i,
    timeMs: i < 12 ? 10000 : 11000,
  }));
  await mergePhone(
    data(...rows, { ...example, event: 2 }, { ...example, caseId: "pll-T" }),
  );
  const list = standardSolves(
    await attempts.orderBy("date").reverse().toArray(),
  );
  expect(profile(list)).toMatchObject({
    valid: 24,
    middle: 10500,
    stable: 24,
    difference: 1000,
  });
});
it("resolves every OLL/PLL variant against the supplied mobile target", () => {
  let count = 0,
    recommended = 0;
  expect(catalog).toHaveLength(78);
  for (const task of catalog) {
    const c = phoneCase(task.id)!;
    expect(c.odds).toBeGreaterThan(1);
    if (c.recommended >= 0) {
      recommended++;
      expect(c.choices[c.recommended]).toBeDefined();
    }
    c.choices.forEach((_, i) => {
      const variant = mobileChoice(task, i);
      const result = apply(variant.solution, variant.target);
      expect(
        task.family === "OLL" ? oriented(result) : result === solved,
        task.id + " #" + i,
      ).toBe(true);
      count++;
    });
  }
  expect({ count, recommended, steps: twoStep.length }).toEqual({
    count: 207,
    recommended: 66,
    steps: 16,
  });
});
