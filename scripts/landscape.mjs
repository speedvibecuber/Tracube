// Procedural scenery for Brume. Run with Node and ImageMagick to rebuild
// the two panoramas and the shared fog texture. No run-time terrain work.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const folder = "public/brume";
mkdirSync(folder, { recursive: true });
const { min, max, exp, abs, floor, sin, pow } = Math;
let seed = 7281;
const rand = () =>
  ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
const grid = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x) => max(0, min(1, x));
const bell = (x) => exp(-x * x);
function noise(x, y) {
  let a = floor(x),
    b = floor(y);
  const dx = ease(x - a),
    dy = ease(y - b);
  a &= 255;
  b &= 255;
  const c = (a + 1) & 255,
    d = (b + 1) & 255;
  return mix(
    mix(grid[b * 256 + a], grid[b * 256 + c], dx),
    mix(grid[d * 256 + a], grid[d * 256 + c], dx),
    dy,
  );
}
function cloud(x, y, n = 6) {
  let v = 0,
    w = 1;
  for (let k = 0; k < n; k++) {
    v += w * noise(x, y);
    const t = x;
    x = x * 1.72 + y * 1.13 + 43;
    y = y * 1.72 - t * 1.13 + 7;
    w *= 0.535;
  }
  return v;
}
function write(name, buf, w, h) {
  const res = spawnSync(
    "convert",
    [
      "-size",
      w + "x" + h,
      "-depth",
      "8",
      "rgba:-",
      "-quality",
      "93",
      folder + "/" + name + ".webp",
    ],
    { input: buf },
  );
  if (res.status) throw Error(res.stderr.toString());
}
function paint(landscape) {
  const w = landscape ? 2880 : 1120,
    h = landscape ? 1680 : 2200,
    H = landscape ? h : h * 0.75;
  const pixels = new Uint8ClampedArray(w * h * 4);
  const save = (key) => {
    write(key + (landscape ? "" : "-mobile"), pixels, w, h);
    pixels.fill(0);
  };
  // Atmospheric scattering above and between the ridges.
  for (let j = 0, k = 0; j < h; j++) {
    const y = j / h;
    for (let i = 0; i < w; i++) {
      const x = i / w,
        d = (x - 0.5) * 2;
      const mist = bell((y - 0.665) / 0.24);
      const folds = cloud(4 * x, 8 * y, 5);
      const detail = cloud(x * 7 + folds * 1.1, 16 * y + folds * 0.9);
      const soft = 0.45 + 0.55 * bell((d - 0.36) / 0.68);
      const v =
        mist * (0.73 + 0.27 * soft) * (0.81 + 0.22 * folds + 0.24 * detail) +
        0.08 * y;
      const g = (rand() - 0.5) * 2;
      pixels[k++] = 7 + v * 75 + g;
      pixels[k++] = 14 + v * 117 + g;
      pixels[k++] = 19 + v * 123 + g;
      pixels[k++] = 255;
    }
  }
  function paintPixel(x, y, c, opacity = 1) {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const p = (x + y * w) * 4;
    const r = 5 + c * 0.53,
      g = 12 + c * 0.92,
      b = 16 + c;
    const a = pixels[p + 3] / 255;
    const blend = opacity + a * (1 - opacity);
    const f = opacity / blend;
    pixels[p] = mix(pixels[p], r, f);
    pixels[p + 1] = mix(pixels[p + 1], g, f);
    pixels[p + 2] = mix(pixels[p + 2], b, f);
    pixels[p + 3] = 255 * blend;
  }
  function pine(i, j, s, c) {
    const tilt = (rand() - 0.5) * s * 0.08,
      width = 0.08 + 0.12 * rand();
    const step = Math.max(1, s * 0.013);
    for (let k = 0; k < s; k += step) {
      const t = k / s,
        x = i + tilt * t;
      const radius = width * s * t ** 0.78;
      const mid = max(0.6, s * 0.011 * t);
      for (let dx = -mid; dx <= mid; dx++)
        paintPixel(Math.round(x + dx), Math.round(j + k), c);
      for (const side of [-1, 1]) {
        const len = radius * (0.21 + 0.84 * rand()),
          slope = rand() * 0.45 + 0.22;
        const base = k + rand() * step;
        for (let dx = 0; dx < len; dx += 0.85) {
          const y =
            base +
            (slope + 0.06 * rand()) * dx +
            0.15 * len * sin((dx / len) * 2.7);
          const l = (len - dx) * 0.37 * rand();
          for (let q = -l; q < l + 1; q++) {
            if (rand() < 0.15 && abs(q) > 0.5) continue;
            paintPixel(
              Math.round(x + side * dx),
              Math.round(j + y + q),
              c + rand() * 1.5,
            );
          }
        }
      }
    }
  }
  function mountain(id, control, rough, base, depth, trees = 0) {
    const heights = new Int32Array(w);
    for (let i = 0; i < w; i++) {
      const x = i / w;
      let a = 0;
      while (control[a + 1][0] < x) a++;
      const [u, p] = control[a],
        [v, q] = control[a + 1];
      let y = mix(p, q, (x - u) / (v - u));
      let amp = rough;
      for (let k = 0; k < 9; k++) {
        y += noise(x * 14 * 2 ** k, id * 3.48 + k * 9.14) * amp;
        amp *= 0.59;
      }
      heights[i] = Math.round((landscape ? y : 0.765 + (y - 0.7) * 0.8) * h);
    }
    for (let i = 0; i < w; i++) {
      const x = i / w;
      for (let j = heights[i]; j < h; j++) {
        const z = (j - heights[i]) / H,
          y = j / h;
        const m = cloud(6 * x + id, 8 * y + id, 5);
        const streak = cloud(70 * x + 24 * y + 3 * m, 25 * y + id, 4);
        const bank = clamp(z * 3.9 + 0.3 * m + 0.1 * streak);
        const fog = depth * (ease(bank) + 0.18 * m);
        const texture = trees === 0 ? 2 * streak : 1.4 * streak + rand() * 1.25;
        paintPixel(i, j, max(-5, base + fog + texture + rand() * 1.8 - 1));
      }
    }
    if (trees) {
      for (let i = 0; i < w;) {
        const patch = clamp(0.65 + noise((i / w) * 29, id + 9.1));
        const s = H * trees * (0.14 + patch * (0.14 + rand() ** 2 * 0.92));
        pine(i, heights[i] - s * 0.86, s * 1.3, base + rand() * 2 - 1);
        i += max(1, floor(s * 0.07 * rand()));
      }
    }
  }
  mountain(
    1,
    [
      [0, 0.44],
      [0.14, 0.42],
      [0.32, 0.56],
      [0.49, 0.62],
      [0.66, 0.53],
      [0.76, 0.46],
      [0.82, 0.5],
      [0.94, 0.39],
      [1, 0.42],
    ],
    0.069,
    56,
    48,
  );
  mountain(
    2,
    [
      [0, 0.35],
      [0.08, 0.385],
      [0.26, 0.55],
      [0.39, 0.615],
      [0.53, 0.686],
      [0.77, 0.57],
      [0.84, 0.5],
      [0.92, 0.47],
      [1, 0.42],
    ],
    0.046,
    39,
    48,
  );
  mountain(
    3,
    [
      [0, 0.41],
      [0.19, 0.535],
      [0.27, 0.613],
      [0.54, 0.712],
      [0.67, 0.656],
      [0.835, 0.51],
      [1, 0.375],
    ],
    0.045,
    25,
    48,
    0.007,
  );
  save("valley");
  mountain(
    4,
    [
      [0, 0.48],
      [0.093, 0.525],
      [0.24, 0.65],
      [0.42, 0.746],
      [0.55, 0.76],
      [0.71, 0.69],
      [0.85, 0.595],
      [0.963, 0.53],
      [1, 0.495],
    ],
    0.038,
    12,
    52,
    0.019,
  );
  mountain(
    5,
    [
      [0, 0.583],
      [0.08, 0.61],
      [0.22, 0.7],
      [0.49, 0.805],
      [0.63, 0.762],
      [0.85, 0.66],
      [1, 0.567],
    ],
    0.026,
    5,
    39,
    0.033,
  );
  save("woods");
  mountain(
    6,
    [
      [0, 0.61],
      [0.13, 0.718],
      [0.32, 0.83],
      [0.53, 0.879],
      [0.77, 0.746],
      [0.92, 0.7],
      [1, 0.6],
    ],
    0.038,
    0,
    17,
    0.058,
  );
  mountain(
    7,
    [
      [0, 0.79],
      [0.14, 0.846],
      [0.32, 0.892],
      [0.59, 0.929],
      [0.84, 0.846],
      [1, 0.766],
    ],
    0.028,
    -5,
    1,
    0.158,
  );
  save("pines");
}
paint(true);
paint(false);
const w = 1560,
  h = 400,
  mist = new Uint8ClampedArray(w * h * 4);
for (let j = 0, k = 0; j < h; j++)
  for (let i = 0; i < w; i++) {
    const x = i / w,
      y = j / h,
      f = cloud(x * 8, y * 3);
    const g = cloud(x * 12 + f * 0.79, y * 6 + f * 0.76, 7);
    const a =
      clamp(0.22 + f * 0.41 + g * 0.42) *
      bell((y - 0.52 + 0.08 * f) / 0.22) *
      ease(clamp(min(y, 1 - y) * 9));
    mist[k++] = 112;
    mist[k++] = 171;
    mist[k++] = 173;
    mist[k++] = a * 255;
  }
write("fog", mist, w, h);
