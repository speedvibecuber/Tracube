import { twoStep } from "./phoneCases";
import { apply, faces, inverse, scramble, solved, validMove } from "./cube";
import { catalog, findCase, firstLayers, oriented, type Task } from "./catalog";
import { corners, edges, extract } from "./cubies";
import { exercises, rings } from "./cfop";
import { recognize } from "./splits";
import { twoLook } from "./variants";
import type { Translate } from "./Replay";

export const groups = [
  ["predictPLL", "predictOLL", "cp", "eo"],
  [
    "pllRead",
    "ollRead",
    "pair",
    "oll",
    "pll",

    "eg",
    "coll",
    "wv",
    "zbls",
    "zbll",
  ],
  ["pairOLL", "ollPLL"],
  ["inspection", "cross", "xcross", "xxcross"],
  ["corners", "edges"],
  ["oll2", "pll2", "ollEdges", "ollCorners", "pllCorners", "pllEdges"],
] as const;
export type Workout = (typeof groups)[number][number];
export function labels(t: Translate): Record<Workout, string> {
  return {
    predictPLL: "PLL",
    predictOLL: "OLL",
    cp: "CP",
    eo: "EO",
    pllRead: t("Reconnaître la PLL", "Recognize PLL"),
    ollRead: t("Reconnaître l’OLL", "Recognize OLL"),
    pair: "F2L",
    oll: "OLL",
    pll: "PLL",
    oll2: "2-look OLL",
    pll2: "2-look PLL",
    ollEdges: t("OLL · Arêtes", "OLL · Edges"),
    ollCorners: t("OLL · Coins", "OLL · Corners"),
    pllCorners: t("PLL · Coins", "PLL · Corners"),
    pllEdges: t("PLL · Arêtes", "PLL · Edges"),
    eg: "2×2 EG",
    coll: "COLL",
    wv: "Winter Variation",
    zbls: "ZBLS",
    zbll: "ZBLL",
    pairOLL: "F2L → OLL",
    ollPLL: "OLL → PLL",
    inspection: t("Inspection", "Inspection"),
    cross: t("Croix", "Cross"),
    xcross: "X-Cross",
    xxcross: "XX-Cross",
    corners: t("Coins", "Corners"),
    edges: t("Arêtes", "Edges"),
  };
}
export function sections(t: Translate) {
  return [
    t("Prédiction", "Prediction"),
    t("Rappel", "Recall"),
    t("Transitions", "Transitions"),
    t("Planification", "Planning"),
    t("À l’aveugle", "Blindfolded"),
    t("En deux temps", "Two-look"),
  ];
}
const pick = <T>(set: T[]) => set[Math.floor(Math.random() * set.length)];
const pll = catalog.filter((t) => t.family === "PLL");
const oll = catalog.filter((t) => t.family === "OLL");
const crossOLL = oll.filter((t) => /^OLL 2[1-7]$/.test(t.id));
const pairs = exercises.filter((t) => t.family === "F2L");
const insert = pairs.filter((t) => t.solution.length <= 4);
const auf = [[], ["U"], ["U'"], ["U2"]];
const done = (state: string) => auf.some((alg) => apply(alg, state) === solved);
const eo = (state: string) =>
  [1, 3, 5, 7].filter((i) => state[i] === "U").length;
const allCorners = (state: string) =>
  corners.flat().every((i) => state[i] === solved[i]);
const solvedCorners = (state: string) =>
  auf.some((a) => allCorners(apply(a, state)));
export function permutation(state: string) {
  const positions = extract(state).cp.slice(0, 4);
  const bars = positions.filter(
    (x, i) => (x + 1) % 4 === positions[(i + 1) % 4],
  ).length;
  return bars === 4 ? 0 : bars === 1 ? 1 : 2;
}
export function speffz(state: string, edge: boolean) {
  const pieces = edge ? edges : corners;
  const pos = edge ? [7, 19] : [0, 36, 47];
  const target = pieces.find((p) =>
    p.every((i) => pos.some((k) => state[k] === solved[i])),
  )!;
  const sticker = target.find((i) => solved[i] === state[pos[0]])!;
  const index =
    "ULFRBD".indexOf(faces[Math.floor(sticker / 9)]) * 4 +
    (edge ? [1, 5, 7, 3] : [0, 2, 8, 6]).indexOf(sticker % 9);
  return String.fromCharCode(65 + index);
}
export type Question = {
  initial: string;
  prompt: string;
  solution: string[];
  name: string;
  answer?: string;
  options?: string[];
  models?: Task[];
  split?: number;
  goal?: (s: string) => boolean;
  mid?: (s: string) => boolean;
};
export function classifyLead(item: Task): Task | undefined {
  const state = apply(inverse(item.solution));
  if (firstLayers(state))
    return oriented(state) ? undefined : { ...item, family: "OLL" };
  const d = rings.find((r) => r.base === "D")!;
  if (d.cross(state) && d.pairs.filter((p) => !p.done(state)).length === 1)
    return { ...item, family: "F2L" };
}
function predict(mode: Workout, t: Translate, preferred: Task[]): Question {
  const afterOLL = mode === "predictPLL" || mode === "cp";
  const read = mode === "pllRead" || mode === "ollRead";
  const family = afterOLL || mode === "pllRead" ? "PLL" : "OLL";
  const pool = family === "PLL" ? pll : oll;
  const models: Task[] = [];
  while (models.length < 4) {
    const task = pick(pool);
    if (!models.includes(task)) models.push(task);
  }
  const end = pick(models);
  const learned = preferred.filter(
    (item) => item.family === (afterOLL ? "OLL" : "F2L"),
  );
  const lead = pick(learned.length ? learned : afterOLL ? oll : insert);
  const solution = read ? [] : lead.solution;
  // Construct the state backwards from the case being predicted.
  const initial = apply(inverse(solution), apply(pick(auf), end.target));
  const result = apply(solution, initial);
  const base = {
    initial,
    solution,
    name: read
      ? ""
      : lead.personal
        ? lead.id + " · " + lead.personal.name
        : (lead.custom?.name ?? lead.id),
  };
  if (mode === "cp") {
    const options = [
      t("Coins placés", "Solved up to AUF"),
      t("Échange adjacent", "Adjacent swap"),
      t("Échange diagonal", "Diagonal swap"),
    ];
    return {
      ...base,
      options,
      answer: options[permutation(result)],
      prompt: t(
        "Quelle permutation des coins restera après l’OLL ?",
        "Which corner permutation will remain after OLL?",
      ),
    };
  }
  if (mode === "eo")
    return {
      ...base,
      options: ["0", "2", "4"],
      answer: String(eo(result)),
      prompt: t(
        "Combien d’arêtes seront orientées en haut après l’insertion ?",
        "How many top edges will be oriented after insertion?",
      ),
    };
  const answer = recognize(result, faces, family)!;
  return {
    ...base,
    models,
    answer,
    options: models.map((m) => m.id),
    prompt: read
      ? t("Identifiez le cas.", "Identify the case.")
      : t(
          "Quel cas apparaîtra après cette séquence ?",
          "Which case follows this sequence?",
        ),
  };
}
function exercise(
  name: string,
  prompt: string,
  solution: string[],
  goal: (state: string) => boolean,
  finish = solved,
): Question {
  return {
    initial: apply(inverse(solution), finish),
    prompt,
    name,
    solution,
    goal,
  };
}
export function question(
  mode: Workout,
  t: Translate,
  preferred: Task[] = [],
): Question {
  if (
    ["predictPLL", "predictOLL", "cp", "eo", "pllRead", "ollRead"].includes(
      mode,
    )
  )
    return predict(mode, t, preferred);
  if (mode === "corners" || mode === "edges") {
    const edge = mode === "edges";
    const initial = apply(scramble());
    const name = edge ? "UF" : "UBL";
    return {
      initial,
      name,
      solution: [],
      prompt:
        t(
          "Quelle est la cible Speffz du sticker U en ",
          "What is the Speffz target of the U sticker at ",
        ) +
        name +
        " ?",
      answer: speffz(initial, edge),
      options: [..."ABCDEFGHIJKLMNOPQRSTUVWX"],
    };
  }
  if (
    mode === "inspection" ||
    mode === "cross" ||
    mode === "xcross" ||
    mode === "xxcross"
  ) {
    const ring = rings.find((r) => r.base === "D")!;
    const count = mode === "xxcross" ? 2 : mode === "xcross" ? 1 : 0;
    const solution = pick(
      exercises.filter(
        (t) =>
          t.family === "Cross" &&
          t.focus?.base === "D" &&
          (mode !== "inspection" || t.solution.length >= 5),
      ),
    ).solution;
    const prefix = Array.from(
      { length: 4 - count },
      (_, i) =>
        pick(pairs.filter((t) => t.focus?.slot === ring.pairs[i].slot))
          .scramble,
    ).flat();
    const keep = ring.pairs.slice(4 - count);
    const name =
      t("Croix blanche", "White cross") +
      (count ? " + " + keep.map((p) => p.slot).join(" + ") : "");
    return exercise(
      name,
      t(
        "Planifiez les coups, puis entrez votre solution.",
        "Plan the moves, then enter your solution.",
      ),
      solution,
      (s) => ring.cross(s) && keep.every((p) => p.done(s)),
      apply(prefix),
    );
  }
  if (mode === "ollPLL" || mode === "pairOLL") {
    const first = mode === "ollPLL" ? pick(oll) : pick(pairs);
    const second = mode === "ollPLL" ? pick(pll) : pick(oll);
    return {
      ...exercise(
        labels(t)[mode],
        t(
          "Résolvez les deux phases à la suite.",
          "Solve both stages in sequence.",
        ),
        [...first.solution, ...second.solution],
        mode === "ollPLL" ? done : oriented,
      ),
      split: first.solution.length,
      mid: mode === "ollPLL" ? oriented : firstLayers,
    };
  }
  if (mode === "eg") {
    const bottom = pick(["CLL", "EG-1", "EG-2"]);
    const exchange =
      bottom === "CLL"
        ? []
        : findCase(bottom === "EG-1" ? "PLL T" : "PLL Y").solution.map(
            (m) => "DRBULF"[faces.indexOf(m[0])] + m.slice(1),
          );
    const solution = [
      ...pick(crossOLL).solution,
      ...pick(pll).solution,
      ...exchange,
    ];
    return exercise(
      bottom,
      t(
        "Résolvez les huit coins du 2×2.",
        "Solve the eight corners of the 2×2.",
      ),
      solution,
      solvedCorners,
    );
  }
  if (mode === "zbll" || mode === "coll") {
    const solution = [
      ...pick(crossOLL).solution,
      ...pick(auf),
      ...pick(pll).solution,
    ];
    return exercise(
      mode.toUpperCase(),
      mode === "coll"
        ? t(
            "Résolvez les coins et gardez les arêtes orientées.",
            "Solve the corners while preserving edge orientation.",
          )
        : t("Résolvez le dernier étage.", "Solve the last layer."),
      solution,
      mode === "coll" ? (s) => oriented(s) && solvedCorners(s) : done,
    );
  }
  if (mode === "wv" || mode === "zbls") {
    const last =
      mode === "wv"
        ? pick(crossOLL)
        : twoLook(pick(oll.filter((o) => eo(o.target) !== 4)).id);
    const approach = mode === "wv" ? ["R", "U", "R'"] : pick(insert).solution;
    const solution = [...approach, ...last.solution.slice(0, last.split)];
    return exercise(
      labels(t)[mode],
      mode === "wv"
        ? t(
            "Insérez la paire et orientez le dernier étage.",
            "Insert the pair and orient the last layer.",
          )
        : t(
            "Insérez la paire et orientez les arêtes.",
            "Insert the pair and orient the edges.",
          ),
      solution,
      mode === "wv" ? oriented : (s) => firstLayers(s) && eo(s) === 4,
    );
  }
  const stage = {
    ollEdges: "edges",
    ollCorners: "orientation",
    pllCorners: "corners",
    pllEdges: "permutation",
  }[mode as "ollEdges" | "ollCorners" | "pllCorners" | "pllEdges"];
  if (stage) {
    const c = pick(twoStep.filter((row) => row.goal === stage));
    const goal =
      stage === "edges"
        ? (s: string) => firstLayers(s) && eo(s) === 4
        : stage === "orientation"
          ? oriented
          : stage === "corners"
            ? (s: string) => oriented(s) && solvedCorners(s)
            : done;
    return {
      name: c.name,
      prompt: labels(t)[mode],
      solution: c.choices[0].turns,
      initial: apply(c.setup),
      goal,
    };
  }
  const selected =
    mode === "pair"
      ? pick(pairs)
      : mode.startsWith("oll")
        ? pick(oll)
        : pick(pll);
  const task = mode.endsWith("2") ? twoLook(selected.id) : selected;
  const goal =
    mode === "pair" ? firstLayers : task.family === "OLL" ? oriented : done;
  return {
    name: task.id,
    prompt:
      mode === "pair"
        ? t("Insérez la dernière paire.", "Insert the final pair.")
        : goal === done
          ? t("Permutez le dernier étage.", "Permute the last layer.")
          : t("Orientez le dernier étage.", "Orient the last layer."),
    solution: task.solution,
    initial: task.target,
    goal,
    split: task.split,
  };
}
export function checkAnswer(q: Question, raw: string) {
  const moves = raw
    .replace(/[’‘′]/g, "'")
    .replace(/[()]/g, " ")
    .trim()
    .split(/\s+/);
  if (moves.length > 160 || !moves.every(validMove)) return;
  const state = apply(moves, q.initial);
  let s = q.initial;
  let transition = !q.mid;
  if (q.mid)
    for (const m of moves.slice(0, -1)) {
      s = apply([m], s);
      if (q.mid(s)) transition = true;
    }
  return { ok: transition && !!q.goal?.(state), state, moves };
}
