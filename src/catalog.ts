import { exercises, type Focus } from "./cfop";
import type { Section } from "./splits";
import type { CustomCase } from "./custom";
// Last-layer algorithms from mogbang/tracube (MIT, KHUBE-LICENSE.txt).
// Regrips, slices and wide turns converted to face turns for the fixed GAN frame.
import { apply, inverse, simplify, solved } from "./cube";
export type Personal = { caseId: string; name: string; moves: string[] };
export type Task = {
  id: string;
  family:
    "PLL" | "OLL" | "3×3" | "custom" | "Cross" | "X-Cross" | "F2L" | "phase";
  section?: Section;
  finish?: string;
  seed?: import("./infinite").Seed;
  flow?: import("./infinite").InfiniteOptions;
  focus?: Focus;
  custom?: CustomCase;
  variant?: "two-look" | "personal" | "mobile";
  phoneIndex?: number;
  split?: number;
  personal?: Personal;
  scramble: string[];
  solution: string[];
  target: string;
};
export const defaultId = "PLL T";
export const freeId = "3×3";
const algorithms: Record<string, string> = {
  "PLL Ua": "R U R' U R' U' R2 U' R' U R' U R",
  "PLL Ub": "R' U R' U' R' U' R' U R U R2",
  "PLL H": "R2 L2 D' R2 L2 U2 R2 L2 D' R2 L2",
  "PLL Z": "R' L F' R2 L2 B' R2 L2 F' R' L D2 R2 L2",
  "PLL Aa": "R' F R' B2 R F' R' B2 R2",
  "PLL Ab": "R2 B2 R F R' B2 R F' R",
  "PLL E": "R B' R' F R B R' F' R B R' F R B' R' F'",
  "PLL T": "R U R' U' R' F R2 U' R' U' R U R' F'",
  "PLL F": "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R",
  "PLL Jb": "R U R' F' R U R' U' R' F R2 U' R'",
  "PLL Ja": "R2 D R D' R F2 L' U L F2",
  "PLL Ra": "R U' R' U' R U R D R' U' R D' R' U2 R'",
  "PLL Rb": "R' U2 R U2 R' F R U R' U' R' F' R2",
  "PLL Y": "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  "PLL Na": "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'",
  "PLL Nb": "R' U R U' R' F' U' F R U R' U' R U' B U B'",
  "PLL V": "R' U R' U' R D' R' D R' U D' R2 U' R2 D R2",
  "PLL Ga": "R2 U R' U R' U' R U' R2 D U' R' U R D'",
  "PLL Gb": "D R' U' R U D' R2 U R' U R U' R U' R2",
  "PLL Gc": "D R2 U' R U' R U R' U R2 D' U R U' R'",
  "PLL Gd": "R U R' U' D R2 U' R U' R' U R' U R2 D'",
  "OLL 1": "R U2 R2 F R F' U2 R' F R F'",
  "OLL 2": "B L U L' U' F B' U R U' R' F'",
  "OLL 3": "L' R2 B R' B L U2 L' B R' L",
  "OLL 4": "R' F2 R2 U2 R' F' R U2 R2 F2 R",
  "OLL 5": "R' F2 L F L' F R",
  "OLL 6": "L F2 R' F' R F' L'",
  "OLL 7": "L F R' F R F2 L'",
  "OLL 8": "R' F' L F' L' F2 R",
  "OLL 9": "R U R' U' R' F R2 U R' U' F'",
  "OLL 10": "R U R' U R' F R F' R U2 R'",
  "OLL 11": "L' R2 B R' B R B2 R' B R' L",
  "OLL 12": "L R2 F' R F' R' F2 R F' R L'",
  "OLL 13": "F U R U' R2 F' R U R U' R'",
  "OLL 14": "R' F R U R' F' R F U' F'",
  "OLL 15": "L F L' R U R' U' L F' L'",
  "OLL 16": "R' F' R L' U' L U R' F R",
  "OLL 17": "F R' F' R U F B' D R' D' F' B",
  "OLL 18": "L F R' F R F2 L' L' B' R B' R' B2 L",
  "OLL 19": "F B' D R D' F' B U' R' F R F'",
  "OLL 20": "F' B U' L' U L U L U L' U' F B'",
  "OLL 21": "R U R' U R U' R' U R U2 R'",
  "OLL 22": "R U2 R2 U' R2 U' R2 U2 R",
  "OLL 23": "R2 D R' U2 R D' R' U2 R'",
  "OLL 24": "R U R D R' U' R D' R2",
  "OLL 25": "R2 D' R U' R' D R U R",
  "OLL 26": "R U2 R' U' R U' R'",
  "OLL 27": "R U R' U R U2 R'",
  "OLL 28": "L F R' F' R L' U R U' R'",
  "OLL 29": "L2 U' L B L' U L2 U' L' B' L",
  "OLL 30": "F U R U2 R' U' R U2 R' U' F'",
  "OLL 31": "R' U' F U R U' R' F' R",
  "OLL 32": "F' B U L U' L' U' F U B'",
  "OLL 33": "R U R' U' R' F R F'",
  "OLL 34": "R U R2 U' R' F R U R U' F'",
  "OLL 35": "R U2 R2 F R F' R U2 R'",
  "OLL 36": "L' U' L U' L' U L U L F' L' F",
  "OLL 37": "F R' F' R U R U' R'",
  "OLL 38": "R U R' U R U' R' U' R' F R F'",
  "OLL 39": "L F' L' U' L U F U' L'",
  "OLL 40": "R' F R U R' U' F' U R",
  "OLL 41": "R U R' U R U2 R' F R U R' U' F'",
  "OLL 42": "R' U' R U' R' U2 R F R U R' U' F'",
  "OLL 43": "R' U' F' U F R",
  "OLL 44": "F U R U' R' F'",
  "OLL 45": "F R U R' U' F'",
  "OLL 46": "R' U' R' F R F' U R",
  "OLL 47": "F R' F' R U2 R U' R' U R U2 R'",
  "OLL 48": "F R U R' U' R U R' U' F'",
  "OLL 49": "L F' L2 B L2 F L2 B' L",
  "OLL 50": "L' B L2 F' L2 B' L2 F L'",
  "OLL 51": "F U R U' R' U R U' R' F'",
  "OLL 52": "R' F' U' F U' R U R' U R",
  "OLL 53": "L' B' R B' R' B R B' R' B2 L",
  "OLL 54": "L F R' F R F' R' F R F2 L'",
  "OLL 55": "R U2 R2 U' R U' R' U2 F R F'",
  "OLL 56": "L F L' U R U' R' U R U' R' L F' L'",
  "OLL 57": "R U R' U' R' L F R F' L'",
};
export function freeTask(mix: string[]): Task {
  return {
    id: freeId,
    family: freeId,
    scramble: mix.slice(),
    solution: inverse(mix),
    target: apply(mix),
  };
}
export const catalog = Object.entries(algorithms).map(([id, alg]): Task => {
  const solution = simplify(alg.split(" "));
  const scramble = inverse(solution);
  return {
    id,
    family: id.startsWith("PLL") ? "PLL" : "OLL",
    solution,
    scramble,
    target: apply(scramble),
  };
});
export const allCases = [...catalog, ...exercises];
export const findCase = (id?: string) =>
  allCases.find((c) => c.id === id) ?? catalog.find((c) => c.id === defaultId)!;
export function firstLayers(state: string) {
  return [...solved].every(
    (c, i) => i < 9 || (i % 9 < 3 && c !== "D") || state[i] === c,
  );
}
export const oriented = (state: string) =>
  state.startsWith("UUUUUUUUU") && firstLayers(state);
