import { validMove } from "./cube";
import type { Attempt } from "./training";

export const eventNames = {
  "222bf": "2×2 Blind",
  fto: "FTO",
  "333": "3×3",
  "333oh": "3×3 OH",
  "222": "2×2",
  "444": "4×4",
  "555": "5×5",
  "666": "6×6",
  "777": "7×7",
  pyram: "Pyraminx",
  skewb: "Skewb",
  minx: "Megaminx",
  sq1: "Square-1",
  clock: "Clock",
  "333bf": "3×3 BLD",
  "444bf": "4×4 BLD",
  "555bf": "5×5 BLD",
  "333fm": "3×3 FMC",
  "333mbf": "Multi-Blind",
};
export type EventID = keyof typeof eventNames;
// Keep 3×3 and one-handed adjacent. Object.keys sorts numeric ids first.
export const events: EventID[] = [
  "333",
  "333oh",
  "222",
  "444",
  "555",
  "666",
  "777",
  "pyram",
  "skewb",
  "minx",
  "sq1",
  "clock",
  "333bf",
  "444bf",
  "555bf",
  "333fm",
  "333mbf",
];
export const isEvent = (id: unknown): id is EventID =>
  typeof id === "string" && Object.hasOwn(eventNames, id);
export const eventOf = (a: Attempt) => a.event ?? "333";
export const localCube = (id: EventID) => id === "333" || id === "333oh";
export function manualFor(a: Attempt, id: EventID) {
  return (
    !a.caseId &&
    (a.source === "entry" || a.source === "keyboard") &&
    eventOf(a) === id
  );
}
export const puzzle = {
  "222bf": "2x2x2",
  fto: "fto",
  "333": "3x3x3",
  "333oh": "3x3x3",
  "222": "2x2x2",
  "444": "4x4x4",
  "555": "5x5x5",
  "666": "6x6x6",
  "777": "7x7x7",
  pyram: "pyraminx",
  skewb: "skewb",
  minx: "megaminx",
  sq1: "square1",
  clock: "clock",
  "333bf": "3x3x3",
  "444bf": "4x4x4",
  "555bf": "5x5x5",
  "333fm": "3x3x3",
  "333mbf": "3x3x3",
} as const;
export function validScramble(id: EventID, moves: string[]) {
  if (!Array.isArray(moves) || moves.length > 200) return false;
  return moves.every((m) => {
    if (typeof m !== "string") return false;
    if (localCube(id)) return validMove(m);
    if (id === "fto") return /^(?:B?[LR]|[UBDF])'?$/.test(m);
    if (id === "sq1") return m === "/" || /^\(-?[0-6], ?-?[0-6]\)$/.test(m);
    if (id === "clock")
      return /^(y2|(?:UR|DR|DL|UL|U|R|D|L|ALL)(?:[0-6][+-])?)$/.test(m);
    if (id === "minx") return /^(?:[RD](?:\+\+|--)|U'?)$/.test(m);
    if (id === "pyram") return /^[ULRBulrb]'?$/.test(m);
    if (id === "skewb") return /^[ULRB]'?$/.test(m);
    return /^(?:[UDFBRLxyz]|[23]?[UDFBRL]w)['2]?$/.test(m);
  });
}
export async function makeScramble(id: EventID) {
  const { randomScrambleForEvent }: typeof import("cubing/scramble") =
    await import(
      /* @vite-ignore */ import.meta.env.BASE_URL + "event-worker/scramble.js"
    );
  const alg = (await randomScrambleForEvent(id)).toString();
  const moves = alg.match(/\([^)]*\)|\S+/g) ?? [];
  if (!moves.length || !validScramble(id, moves))
    throw Error("Invalid scramble for " + id);
  return moves;
}
