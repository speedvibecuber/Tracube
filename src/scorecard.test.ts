import { it, expect } from "vitest";
import { parseCard, cardStats, toggleStat, metricName } from "./scorecard";
import { format } from "./timer";
import { faces, crossDown, normals, apply, inverse } from "./cube";
import { question, classifyLead } from "./workouts";
import { findCase } from "./catalog";
import { customTask } from "./custom";
it("keeps between one and four valid metrics, including a custom window", () => {
  expect(toggleStat(["best"], "best")).toEqual(["best"]);
  expect(toggleStat(["tps", "ao5", "best", "mean"], "aox")).toEqual([
    "tps",
    "ao5",
    "best",
    "aox",
  ]);
  expect(metricName("aox", 47)).toBe("Ao47");
  expect(parseCard({ fields: ["unknown"], n: 25 })).toBeUndefined();
  expect(parseCard({ fields: ["best", "best"], n: 20 })).toBeUndefined();
  for (const n of [4, 1001, NaN])
    expect(parseCard({ fields: ["aox"], n })).toBeUndefined();
});
it("trims DNFs for rolling averages and excludes unmeasured solves from TPS", () => {
  const records = [
    { time: 10000, tps: 3.5 },
    { time: 9000, tps: 4.5 },
    { time: 12000 },
    { time: 11000 },
    { time: Infinity, tps: 10 },
  ];
  const stats = cardStats(records, format);
  expect(stats("aox", 5)).toBe("11.00");
  expect(stats("ao5", 25)).toBe("11.00");
  expect(stats("ao12", 25)).toBe("—");
  expect(stats("mean", 25)).toBe("10.50");
  expect(stats("tps", 25)).toBe("4.00");
  expect(stats("best", 25)).toBe("9.00");
  expect(stats("count", 25)).toBe("5");
  expect(cardStats([{ time: Infinity }, ...records], format)("aox", 6)).toBe(
    "DNF",
  );
  expect(cardStats([], format)("tps", 5)).toBe("—");
});
it("rotates each possible cross down without mirroring the cube", () => {
  for (const [i, f] of [...faces].entries()) {
    expect(crossDown(normals[i], f).map((n) => n || 0)).toEqual([0, -1, 0]);
    const [a, b, c] = [1, 0, 2].map((j) => crossDown(normals[j], f));
    expect(
      [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ].map((n) => n || 0),
    ).toEqual(c.map((n) => n || 0));
  }
});
it("uses the learned or named lead without giving away the prediction", () => {
  const oll = findCase("OLL 27");
  const pair = customTask({
    id: "custom:example",
    moves: "R U R'".split(" "),
    name: "Insertion",
  })!;
  const lead = classifyLead(pair)!;
  expect(lead.family).toBe("F2L");
  const pllQ = question("predictPLL", (fr) => fr, [oll, lead]);
  expect(pllQ.name).toBe(oll.id);
  expect(pllQ.solution).toEqual(oll.solution);
  expect(classifyLead(findCase("PLL T"))).toBeUndefined();
  const ollQ = question("predictOLL", (fr) => fr, [oll, lead]);
  expect(ollQ.name).toBe("Insertion");
  expect(ollQ.solution).toEqual(pair.solution);
  expect(
    apply(inverse(ollQ.solution), apply(ollQ.solution, ollQ.initial)),
  ).toBe(ollQ.initial);
});
