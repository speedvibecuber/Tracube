import { expect, it } from "vitest";
import { accentPair } from "./appearance";
it("preserves the custom hue when readable and adjusts extremes", () => {
  expect(accentPair("#000000")).toContain("light-dark(rgb(0 0 0), rgb(");
  expect(accentPair("#ffffff")).toContain(", rgb(255 255 255))");
  expect(accentPair("#000000")).not.toContain(", rgb(0 0 0))");
  expect(accentPair("#ffffff")).not.toContain("light-dark(rgb(255 255 255)");
  expect(accentPair("#f4c64e")).toBe("");
  expect(accentPair("red")).toBe("");
});
