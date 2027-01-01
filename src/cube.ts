// Facelets in URFDLB order. Right, up and front point along +X, +Y and +Z.
export const faces = "URFDLB";
export const solved = [...faces].map((f) => f.repeat(9)).join("");
export const pll = "R U R' U' R' F R2 U' R' U' R U R' F'".split(" ");
export const validMove = (m: string) => /^[URFDLB]['2]?$/.test(m);
export type Vec = [number, number, number];
// Rotate the entire cube and its moving slices, keeping notation in sensor coordinates.
export function crossDown([x, y, z]: Vec, base: string): Vec {
  switch (base) {
    case "U":
      return [-x, -y, z];
    case "R":
      return [y, -x, z];
    case "L":
      return [-y, x, z];
    case "F":
      return [x, -z, y];
    case "B":
      return [x, z, -y];
    default:
      return [x, y, z];
  }
}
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
export const stickers = [...solved].map((face, i) => {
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
export function dailyScramble(date = new Date()) {
  let seed = Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
  return scramble(
    () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  );
}
export function scramble(random = Math.random) {
  const result: string[] = [];
  while (result.length < 20) {
    const face = Math.floor(random() * 6);
    if (faces.indexOf(result.at(-1)?.[0] ?? "!") % 3 !== face % 3)
      result.push(token(faces[face], 1 + Math.floor(random() * 3)));
  }
  return result;
}

// Half turn about F. Both the top/bottom and left/right centres change.
export const yellowFrame = "DLFURB";
export const flipFrame = (frame = faces) =>
  [...yellowFrame].map((f) => frame[faces.indexOf(f)]).join("");

// A fresh GAN snapshot is expressed in the sensor frame. Rotate both
// sticker positions and colour names back into the calibrated frame.
export function fromSensor(state: string, frame = faces) {
  if (frame === faces) return state;
  const axes = [..."RUF"].map(
    (f) => normals[faces.indexOf(frame[faces.indexOf(f)])],
  );
  const inSensor = (v: Vec) =>
    axes[0].map(
      (_, i) => v[0] * axes[0][i] + v[1] * axes[1][i] + v[2] * axes[2][i],
    ) as Vec;
  return stickers
    .map(({ p, n }) => {
      const f = normals.findIndex((v) => dot(v, inSensor(n)) === 1);
      const pos = inSensor(p);
      const index = f * 9 + 4 + dot(right[f], pos) + 3 * dot(down[f], pos);
      return faces[frame.indexOf(state[index])];
    })
    .join("");
}
