import { it, expect } from "vitest";
import { groups, question, checkAnswer, permutation, speffz } from "./workouts";
import { solved, apply, faces } from "./cube";
import { recognize } from "./splits";
import { findCase } from "./catalog";
import { ranges, initialTriggers, normalize, validTriggers } from "./triggers";
import { events, manualFor, validScramble } from "./events";
import type { Attempt } from "./training";
const t = (fr: string) => fr;
for (const mode of groups.flat()) {
  it("generates verifiable " + mode + " exercises", () => {
    for (let i = 0; i < 20; i++) {
      const q = question(mode, t);
      const end = apply(q.solution, q.initial);
      if (q.goal) {
        expect(q.goal(q.initial)).toBe(false);
        expect(checkAnswer(q, q.solution.join(" "))?.ok).toBe(true);
        expect(checkAnswer(q, "R @ U")).toBeUndefined();
      } else {
        expect(q.options).toContain(q.answer);
        expect(new Set(q.options).size).toBe(q.options!.length);
        if (q.models)
          expect(
            recognize(end, faces, q.models[0].family as "OLL" | "PLL"),
          ).toBe(q.answer);
      }
    }
  });
}
it("classifies corner permutations and Speffz targets", () => {
  expect(permutation(solved)).toBe(0);
  expect(permutation(findCase("PLL T").target)).toBe(1);
  expect(permutation(findCase("PLL Y").target)).toBe(2);
  expect(speffz(solved, false)).toBe("A");
  expect(speffz(solved, true)).toBe("C");
});
it("resolves trigger conflicts by priority, including later starts and repetitions", () => {
  const moves = normalize("R U R’ U’ R U R' U'");
  const trigger = { name: "Slice", moves: normalize("U R'"), enabled: true };
  expect(validTriggers([trigger, ...initialTriggers])).toBe(true);
  expect(
    ranges(moves, [trigger, ...initialTriggers])
      .filter((r) => r.name)
      .map((r) => r.name),
  ).toEqual(["Slice", "Slice"]);
  expect(
    ranges(moves, [...initialTriggers, trigger]).map((r) => r.name),
  ).toEqual(["Sexy move", "Sexy move"]);
  expect(validTriggers([trigger, trigger])).toBe(false);
});
it("keeps historical solves in 333 and its OH counterpart separate", () => {
  expect(events.length).toBe(17);
  const old = { source: "entry" } as Attempt;
  expect(manualFor(old, "333")).toBe(true);
  expect(manualFor(old, "333oh")).toBe(false);
  expect(manualFor({ ...old, event: "333oh" }, "333")).toBe(false);
  expect(validScramble("333", ["Rw"])).toBe(false);
  expect(validScramble("777", ["3Rw2"])).toBe(true);
  expect(validScramble("sq1", ["(0, -3)", "/"])).toBe(true);
  expect(validScramble("clock", ["y2", "UR3-"])).toBe(true);
});
