// Facelets in URFDLB order. Right, up and front point along +X, +Y and +Z.
export const faces = "URFDLB";
export const solved = [...faces].map((f) => f.repeat(9)).join("");
export const pll = "R U R' U' R' F R2 U' R' U' R U R' F'".split(" ");
export const validMove = (m: string) => /^[URFDLB]['2]?$/.test(m);
export type Vec = [number, number, number];
export const normals: Vec[] = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
  [-1, 0, 0],
  [0, 0, -1],
];
export const right: Vec[] = [
  [1, 0, 0],
  [0, 0, -1],
  [1, 0, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
];
export const down: Vec[] = [
  [0, 0, 1],
  [0, -1, 0],
  [0, -1, 0],
  [0, 0, -1],
  [0, -1, 0],
  [0, -1, 0],
];
const dot = (a: Vec, b: Vec) => a.reduce((s, n, i) => s + n * b[i], 0);
const stickers = [...solved].map((face, i) => {
  const f = faces.indexOf(face),
    n = normals[f];
  const p = n.map(
    (x, j) =>
      x +
      ((i % 3) - 1) * right[f][j] +
      (Math.floor((i % 9) / 3) - 1) * down[f][j],
  ) as Vec;
  return { p, n };
});
function rotate(v: Vec, axis: Vec) {
  const [x, y, z] = v,
    [a, b, c] = axis,
    proj = dot(v, axis);
  return [
    a * proj + y * c - z * b,
    b * proj + z * a - x * c,
    c * proj + x * b - y * a,
  ];
}
const permutations = normals.map((axis) =>
  stickers.map(({ n, p }, i) => {
    if (dot(p, axis) !== 1) return i;
    const pos = rotate(p, axis).join(),
      normal = rotate(n, axis).join();
    return stickers.findIndex(
      (s) => s.p.join() === pos && s.n.join() === normal,
    );
  }),
);
const turns = (m: string) => (m.endsWith("2") ? 2 : m.endsWith("'") ? 3 : 1);
const token = (face: string, t: number) => face + ["", "", "2", "'"][t % 4];
export function turn(state: string, m: string) {
  if (!validMove(m)) throw Error("Invalid move");
  const perm = permutations[faces.indexOf(m[0])];
  for (let t = 0; t < turns(m); t++) {
    const result: string[] = [];
    perm.forEach((dest, i) => (result[dest] = state[i]));
    state = result.join("");
  }
  return state;
}
export const apply = (seq: string[], initial = solved) =>
  seq.reduce(turn, initial);
export const inverse = (seq: string[]) =>
  seq
    .slice()
    .reverse()
    .map((m) => token(m[0], 4 - turns(m)));
export const setup = inverse(pll);
export const target = apply(setup);
export function simplify(seq: string[]) {
  const out: string[] = [];
  for (const m of seq) {
    const prev = out.at(-1);
    if (prev?.[0] !== m[0]) {
      out.push(m);
      continue;
    }
    out.pop();
    const t = (turns(prev) + turns(m)) % 4;
    if (t) out.push(token(m[0], t));
  }
  return out;
}
export function scramble() {
  const result: string[] = [];
  while (result.length < 20) {
    const face = Math.floor(Math.random() * 6);
    if (faces.indexOf(result.at(-1)?.[0] ?? "!") % 3 !== face % 3)
      result.push(token(faces[face], 1 + Math.floor(Math.random() * 3)));
  }
  return result;
}
