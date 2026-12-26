// Regenerate with "node scripts/sky.mjs" and ImageMagick. All textures are
// deterministic, generated offline so no noise evaluation runs during a solve.
import { execFileSync } from "node:child_process";
let seed = 54663;
const rnd = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const { abs, sqrt, cos, sin, PI, exp, pow, min, max, floor, hypot } = Math;
const sq = (x) => x * x,
  bell = (x) => exp(-x * x),
  clamp = (x) => min(1, max(0, x));
const gauss = () => sqrt(-2 * Math.log(1 - rnd())) * cos(2 * PI * rnd());
const grid = Float32Array.from({ length: 512 * 512 }, () => rnd() * 2 - 1);
function noise(x, y) {
  let a = floor(x),
    b = floor(y);
  x -= a;
  y -= b;
  x = x * x * (3 - 2 * x);
  y = y * y * (3 - 2 * y);
  const c = (a + 1) & 511,
    d = ((b + 1) & 511) << 9;
  a &= 511;
  b = (b & 511) << 9;
  return (
    (grid[b + a] * (1 - x) + grid[b + c] * x) * (1 - y) +
    (grid[d + a] * (1 - x) + grid[d + c] * x) * y
  );
}
function clouds(x, y, layers = 8) {
  let v = 0,
    w = 0.56;
  for (let i = 0; i < layers; i++) {
    v += noise(x, y) * w;
    [x, y] = [x * 1.77 + y * 1.03 + 12, y * 1.77 - x * 1.03 + 7];
    w *= 0.66;
  }
  return v;
}
const warm = [1, 0.708, 0.43],
  ice = [0.53, 0.76, 1],
  white = [0.86, 0.937, 1];
const spectrum = () => (rnd() < 0.2 ? warm : rnd() < 0.45 ? ice : white);
function write(name, raw, w, h, quality) {
  execFileSync(
    "convert",
    [
      "-size",
      w + "x" + h,
      "-depth",
      "8",
      "rgb:-",
      "-quality",
      String(quality),
      "-define",
      "webp:method=6",
      "public/" + name + ".webp",
    ],
    { input: raw },
  );
}
function galaxy(mobile) {
  const w = mobile ? 1280 : 3200,
    h = mobile ? 2048 : 1920;
  const space = new Float32Array(w * h * 3);
  // Six percent bleed on each side for orbital motion and parallax.
  const cx = mobile ? 0.389 : 0.34,
    cy = 0.517,
    rx = mobile ? 0.478 : 0.47,
    ry = mobile ? 0.248 : 0.303;
  const sx = w / 1.12,
    sy = h / 1.12,
    scale = sx / (mobile ? 900 : 1690);
  function clear(x, y) {
    const rr = sq((x - 0.5) / 0.24) + sq((y - 0.5) / 0.232);
    const timer = 1 - 0.96 * exp(-rr * rr * 0.96);
    const top = 1 - 0.65 * bell((y - 0.115) / 0.073) * bell((x - 0.5) / 0.39);
    return timer * top;
  }
  function warp(x) {
    return (mobile ? 0.008 : 0.032) * sin(4.5 * x + 0.2);
  }
  for (let j = 0, k = 0; j < h; j++) {
    const y = (j - h / 2) / sy + 0.5;
    for (let i = 0; i < w; i++) {
      const x = (i - w / 2) / sx + 0.5;
      const u = (x * sx) / sy,
        v = y;
      const p = clouds(u * 4 + 10, v * 4, 5),
        q = clouds(u * 4, v * 4 + 20, 5);
      const grain = clouds(11 * u + 1.6 * p, 11 * v + 1.5 * q, 8);
      const fine = clouds(45 * u + 1.8 * grain, 45 * v + 1.8 * p, 6);
      const angle = Math.atan2((y - cy) / ry, (x - cx) / rx);
      const r = hypot((x - cx) / rx, (y - cy - warp(x)) / ry);
      const band = r - 1;
      const edge = clamp((x - 0.092) * 1.77);
      const spots =
        0.82 + 0.4 * sin(angle * 14 + 1.6 * p) + 0.33 * sin(angle * 28 + q * 3);
      const fog = exp(grain * 1.43 + 0.64 * fine + 0.9 * q);
      const rim =
        bell((band + 0.018 * grain + 0.04 * p) / 0.052) * spots * edge;
      const mist = bell((band + 0.12 * grain) / 0.32) * (0.49 + edge);
      const disk = bell((band + 0.047 * p) / 0.112) * edge;
      const haze =
        bell((x - 0.16 + 0.11 * p) / 0.202) * bell((y - 0.54) / 0.54) +
        0.63 *
          bell((y - 0.84 - 0.18 * grain) / 0.173) *
          bell((x - 0.28) / 0.43);
      const lane = bell((band + 0.15 * grain + 0.05 * fine - 0.11) / 0.062);
      const visible = clear(x, y),
        shade = clamp(0.9 - r * 0.17 + 0.29 * q - 0.21 * lane);
      const glow =
        visible *
        (mist * 4.8 * shade + disk * 11 + rim * 26 + haze * 12 + 0.95) *
        fog;
      const tint = clamp(0.24 + grain * 0.61 + p * 0.64 + fine * 0.15);
      const field = visible * clamp(0.8 + 0.8 * p + 0.65 * grain) * shade;
      const speck = (rnd() + rnd() - 1) * (1 + sqrt(glow) * 1.7);
      space[k++] = 2 + field * 3.5 + glow * (0.42 + 0.45 * tint) + speck;
      space[k++] = 4 + field * 9.5 + glow * (0.63 + 0.23 * tint) + speck;
      space[k++] = 10 + field * 23 + glow * (1 - 0.18 * tint) + speck;
    }
  }
  // Approximate a diffraction core with two scattering lobes. Accumulate in
  // float, then tone-map to preserve colour in the luminous group centres.
  function star(x, y, r, flux, col, spikes = false) {
    const ix = (x - 0.5) * sx + w / 2,
      iy = (y - 0.5) * sy + h / 2;
    r = max(0.385, r * scale);
    const reach = flux > 130 ? 15 : flux > 40 ? 6 : 2.5;
    const box = Math.ceil(r * reach);
    if (ix < -box || iy < -box || ix >= w + box || iy >= h + box) return;
    for (
      let j = max(0, floor(iy) - box);
      j <= min(h - 1, floor(iy) + box);
      j++
    ) {
      const dy = (j - iy) / r;
      for (
        let i = max(0, floor(ix) - box);
        i <= min(w - 1, floor(ix) + box);
        i++
      ) {
        const dx = (i - ix) / r,
          d = dx * dx + dy * dy;
        const s =
          flux *
          (exp(-d * 1.12) +
            0.13 * exp(-d * 0.108) +
            0.028 * exp(-d * 0.017) +
            (spikes
              ? 0.25 *
                exp(
                  -min(sq(dx + dy * 0.08), sq(dy - dx * 0.08)) * 9 - d * 0.021,
                )
              : 0));
        const k = (j * w + i) * 3;
        space[k] += s * col[0];
        space[k + 1] += s * col[1];
        space[k + 2] += s * col[2];
      }
    }
  }
  const number = mobile ? 0.54 : 1;
  for (let i = 0; i < 21000 * number; i++) {
    const x = rnd() * 1.12 - 0.06,
      y = rnd() * 1.12 - 0.06,
      lum = pow(rnd(), 7);
    star(x, y, 0.23 + 0.61 * lum, (19 + 158 * lum) * clear(x, y), spectrum());
  }
  for (let i = 0; i < 230 * number; i++) {
    const x = rnd(),
      y = rnd(),
      l = rnd() ** 5;
    star(
      x,
      y,
      0.56 + 1.19 * l,
      (125 + l * 570) * clear(x, y),
      spectrum(),
      l > 0.42,
    );
  }
  // Dust knots and associations projected onto a foreshortened disk.
  for (let i = 0; i < 2550 * number; i++) {
    const a = gauss() * 1.52;
    const spread = 0.004 + rnd() ** 3 * 0.035;
    const radius = 1 + gauss() * (0.037 + spread * 1.51);
    const energy =
      (0.24 + pow(rnd(), 4) * 1.16) *
      (0.15 + 0.95 * clamp((cos(a) + 0.79) * 0.77));
    const col = spectrum();
    const count = floor((10 + rnd() * 76) * energy);
    for (let n = 0; n < count; n++) {
      const b = a + gauss() * spread * 1.73,
        r = radius + gauss() * spread;
      const x = cx + rx * r * cos(b),
        y = cy + ry * r * sin(b) + warp(x);
      const strength = clear(x, y) * energy * clamp((x + 0.08) / 0.42);
      const lum = pow(rnd(), 8);
      star(
        x,
        y,
        0.16 + 0.71 * lum,
        (23 + 374 * lum) * strength,
        rnd() < 0.48 ? col : spectrum(),
      );
    }
    const x = cx + rx * radius * cos(a),
      y = cy + ry * radius * sin(a) + warp(x);
    if (rnd() < 0.5)
      star(
        x,
        y,
        0.67 + 1.61 * rnd() ** 3,
        (136 + 878 * rnd() ** 3) * energy * clear(x, y),
        col,
        i % 4 === 0,
      );
  }
  for (let i = 0; i < 130000 * number; i++) {
    const a = gauss() * 1.27,
      r = 1 + gauss() * (0.029 + rnd() ** 3 * 0.24);
    const x = cx + rx * r * cos(a),
      y = cy + ry * r * sin(a) + warp(x);
    const strength =
      clear(x, y) *
      clamp((x + 0.08) / 0.55) *
      (0.42 + 0.28 * sin(15 * a) + 0.52 * rnd());
    star(
      x,
      y,
      0.19 + 0.42 * rnd() ** 3,
      strength * (12 + 100 * rnd() ** 4),
      spectrum(),
    );
  }
  const out = Buffer.alloc(space.length);
  for (let i = 0; i < out.length; i++)
    out[i] = Math.round(255 * (1 - exp(-max(space[i], 0) / 255)));
  write(mobile ? "orbit-small" : "orbit", out, w, h, 94);
}
galaxy(false);
galaxy(true);

// A local lunar avatar, lit from the upper left.
const n = 192,
  raw = Buffer.alloc(n * n * 3);
for (let y = 0, k = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const a = x / (n / 2) - 1,
      b = y / (n / 2) - 1,
      z = sqrt(max(0, 1 - sq(a) - sq(b)));
    const m = clouds(a * 3, b * 3);
    const albedo =
      0.53 +
      0.27 * clouds(a * 12 + z, b * 12) +
      0.3 * clamp(m * 6) +
      0.19 * rnd();
    const l =
      albedo * (0.1 + 1.28 * max(0, -0.7 * a - 0.66 * b + 0.2 * z)) +
      0.21 * pow(1 - z, 4);
    raw[k++] = min(255, l * 202);
    raw[k++] = min(255, l * 222 + 5);
    raw[k++] = min(255, l * 251 + 18);
  }
write("moon", raw, n, n, 92);
