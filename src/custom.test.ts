import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, expect, it } from "vitest";
import { catalog } from "./catalog";
import { apply, solved } from "./cube";
import { customTask, groupTasks, parseMoves, validGroup } from "./custom";
import {
  db,
  attempts,
  backup,
  variants,
  customCases,
  studyGroups,
  restore,
  storeCase,
  storeGroup,
  removeCase,
  learning,
  setLevel,
} from "./storage";
import { Drill } from "./training";
import { variantKey } from "./variants";

const example = {
  id: "custom:one",
  name: "Insertion",
  moves: parseMoves("R U R’ U′"),
  fingertricks: "Index",
};
const group = {
  id: "group:one",
  name: "Matin",
  ids: [example.id, "OLL 27", "PLL T"],
};
const task = customTask(example)!;
afterEach(async () => {
  await customCases.clear();
  await learning.clear();
  await studyGroups.clear();
  await attempts.clear();
  await variants.clear();
});

it("upgrades an existing v2 database without losing times or variants", async () => {
  await db.delete();
  const legacy = new Dexie(db.name);
  legacy.version(1).stores({ attempts: "id,date,source" });
  legacy.version(2).stores({ variants: "[caseId+name]" });
  const previous = {
    id: "before",
    date: 1000,
    ms: 18300,
    source: "keyboard",
    penalty: "+2",
  };
  const variant = {
    caseId: catalog[0].id,
    name: "My solution",
    moves: catalog[0].solution,
  };
  await legacy.table("attempts").add(previous);
  await legacy.table("variants").add(variant);
  legacy.close();
  await db.open();
  await storeCase(example);
  await storeGroup(group);
  expect(await attempts.get(previous.id)).toEqual(previous);
  expect(await variants.get([variant.caseId, variant.name])).toEqual(variant);
  expect(await studyGroups.get(group.id)).toEqual(group);
});

it("generates a real scramble and rejects redundant or untrackable cases", () => {
  expect(task.scramble).toEqual(["U", "R", "U'", "R'"]);
  expect(apply(task.solution, task.target)).toBe(solved);
  for (const alg of [
    "",
    "R",
    "M U",
    "x U",
    "R U r",
    "R R'",
    "U R R'",
    "R R' U",
    "U U U2",
    "R ".repeat(81),
  ]) {
    expect(
      customTask({ ...example, moves: parseMoves(alg) }),
      alg,
    ).toBeUndefined();
  }
  expect(customTask({ ...example, name: "pll t" })).toBeUndefined();
  expect(customTask({ ...example, id: "PLL H" })).toBeUndefined();
  expect(customTask({ ...example, moves: ["R", "U2", "R'"] })).toBeDefined();
});
it("checks mixed groups and follows their selected order", () => {
  expect(groupTasks(group, [...catalog, task]).map((t) => t.id)).toEqual(
    group.ids,
  );
  const ids = new Set(group.ids);
  for (const extra of ["PLL T", "not-there"])
    expect(validGroup({ ...group, ids: [...group.ids, extra] }, ids)).toBe(
      false,
    );
});
it("keeps a replay's original solution separate after an edit or deletion", async () => {
  const drill = new Drill("gan", true, true, task);
  let serial = 0;
  for (const move of [...task.scramble, ...task.solution]) {
    serial++;
    drill.feed({
      serial,
      move,
      at: serial * 100,
      cubeMs: serial * 100,
      recovered: false,
    });
  }
  const attempt = drill.result!;
  expect(attempt.status).toBe("ok");
  expect(attempt.auf).toBe(false);
  expect(attempt.custom).toEqual(example);
  await storeCase(example);
  await storeGroup(group);
  const edited = { ...example, moves: ["U", "R"] };
  await storeCase(edited);
  expect(variantKey(attempt)).not.toEqual(variantKey(customTask(edited)!));
  await removeCase(example.id);
  expect((await studyGroups.get(group.id))?.ids).toEqual(group.ids.slice(1));
  expect(await restore(backup([attempt]))).toBe(1);
  expect((await attempts.get(attempt.id))?.custom).toEqual(example);
  await expect(
    restore(backup([{ ...attempt, custom: edited }])),
  ).rejects.toThrow();
});
it("round-trips custom cases and groups atomically and rejects conflicts", async () => {
  const file = backup([], [], [example], [group]);
  await restore(file);
  await restore(file);
  expect(await customCases.toArray()).toEqual([example]);
  expect(await studyGroups.toArray()).toEqual([group]);
  await expect(
    storeCase({ ...example, id: "custom:other", name: "INSERTION" }),
  ).rejects.toThrow("Duplicate name");
  const extra = { ...example, id: "custom:new", name: "Extra" };
  for (const data of [
    backup([], [], [extra, { ...example, moves: ["U", "L"] }]),
    backup([], [], [extra], [{ ...group, name: "new" }]),
    backup([], [], [extra], [{ ...group, ids: ["custom:gone"] }]),
  ]) {
    await expect(restore(data)).rejects.toThrow();
    expect(await customCases.get(extra.id)).toBeUndefined();
  }
});
it("round-trips event notation and trigger priority without duplicating times", async () => {
  const { triggers } = await import("./storage");
  const { initialTriggers } = await import("./triggers");
  const ordered = initialTriggers.slice().reverse();
  const a = {
    id: "sq",
    event: "sq1" as const,
    source: "keyboard" as const,
    date: 1,
    ms: 20000,
    initial: solved,
    moves: [],
    clock: "manual" as const,
    status: "ok" as const,
    penalty: "ok" as const,
    scramble: ["(0, -3)", "/", "(6, 0)"],
  };
  const data = backup([a], [], [], [], ordered);
  expect(await restore(data)).toBe(1);
  expect(await restore(data)).toBe(0);
  expect(await attempts.get(a.id)).toEqual(a);
  expect(await triggers.get("order")).toEqual(ordered);
  await expect(restore(data.replace('"sq1"', '"333"'))).rejects.toThrow();
  await expect(restore(data.replace('"sq1"', '"unknown"'))).rejects.toThrow();
  await triggers.clear();
});

it("updates cases together, restores statuses and retains newer explicit resets", async () => {
  await storeCase(example);
  await setLevel(["PLL T", "OLL 27", example.id], "learning");
  const file = backup(
    [],
    [],
    [example],
    [],
    undefined,
    await learning.toArray(),
  );
  await learning.clear();
  await restore(file);
  expect(await learning.count()).toBe(3);
  expect((await learning.get(example.id))?.level).toBe("learning");
  await setLevel(["PLL T"], "new");
  await setLevel(["OLL 27"], "learned");
  await restore(file);
  await restore(backup([]));
  expect((await learning.get("PLL T"))?.level).toBe("new");
  expect((await learning.get("OLL 27"))?.level).toBe("learned");
  await removeCase(example.id);
  expect(await learning.get(example.id)).toBeUndefined();
});

it("rejects unknown case IDs and invalid progress without a partial import", async () => {
  await expect(setLevel(["PLL T", "ghost"], "learned")).rejects.toThrow();
  const valid = { id: "PLL T", level: "new", updated: 12 };
  for (const bad of [
    valid,
    { ...valid, id: "ghost" },
    { ...valid, level: "lost" },
    { ...valid, updated: -1 },
  ]) {
    const file = JSON.stringify({
      ...JSON.parse(backup([], [], [example])),
      progress: [valid, bad],
    });
    await expect(restore(file)).rejects.toThrow();
    expect(await learning.count()).toBe(0);
    expect(await customCases.count()).toBe(0);
  }
});
