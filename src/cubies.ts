// Adapted from mogbang/tracube, packages/core/src/route-solver.ts (MIT, see KHUBE-LICENSE.txt).
import { solved } from "./cube";
export type Cubies = { cp: number[]; co: number[]; ep: number[]; eo: number[] };
export const corners = [
  [8, 9, 20],
  [6, 18, 38],
  [0, 36, 47],
  [2, 45, 11],
  [29, 26, 15],
  [27, 44, 24],
  [33, 53, 42],
  [35, 17, 51],
];
export const edges = [
  [5, 10],
  [7, 19],
  [3, 37],
  [1, 46],
  [32, 16],
  [28, 25],
  [30, 43],
  [34, 52],
  [23, 12],
  [21, 41],
  [50, 39],
  [48, 14],
];
const identity = solved;
export const ids = (n: number) => Array.from({ length: n }, (_, i) => i);
export function extract(key: string): Cubies {
  if (
    key.length !== 54 ||
    [4, 13, 22, 31, 40, 49].some((i) => key[i] !== identity[i])
  )
    throw Error("Centres du cube incompatibles");
  const read = (pieces: number[][]) => {
    const perm: number[] = [],
      ori: number[] = [];
    for (const pos of pieces) {
      const colors = pos.map((i) => key[i]);
      let found = false;
      for (let i = 0; i < pieces.length; i++)
        for (let o = 0; o < pos.length; o++) {
          if (
            pieces[i]!.every(
              (p, j) => identity[p] === colors[(j + o) % pos.length],
            )
          ) {
            perm.push(i);
            ori.push(o);
            found = true;
          }
        }
      if (!found || perm.length !== ori.length) throw Error("Pièce invalide");
    }
    if (
      new Set(perm).size !== pieces.length ||
      perm.length !== pieces.length ||
      ori.reduce((a, b) => a + b, 0) % pieces[0]!.length
    )
      throw Error("État du cube invalide");
    return [perm, ori] as const;
  };
  const [cp, co] = read(corners),
    [ep, eo] = read(edges);
  const parity = (a: number[]) =>
    a.reduce((s, v, i) => s + a.slice(i + 1).filter((w) => w < v).length, 0) %
    2;
  if (parity(cp) !== parity(ep)) throw Error("Parité invalide");
  return { cp, co, ep, eo };
}
