// Regenerate with "node scripts/sky.mjs" and ImageMagick. All textures are
// deterministic, generated offline so no noise evaluation runs during a solve.
import { execFileSync } from "node:child_process";
let seed = 54663;
const rnd = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const { abs, sqrt, cos, sin, PI, exp, pow, min, max, floor } = Math;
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
const warm = [1, 0.63, 0.315],
  ice = [0.42, 0.696, 1],
  white = [0.88, 0.934, 1];
const spectrum = () => (rnd() < 0.22 ? warm : rnd() < 0.44 ? ice : white);
function write(name, raw, w, h, quality, resize) {
  execFileSync(
    "convert",
    [
      "-size",
      w + "x" + h,
      "-depth",
      "8",
      "rgb:-",
      ...(resize ? ["-filter", "Lanczos", "-resize", resize] : []),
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
  // Render the dust, stellar nursery and scattering at the largest size.
  // Produce a smaller filtered exposure for ordinary landscape screens.
  const w = mobile ? 1536 : 4480,
    h = mobile ? 2944 : 2688;
  const space = new Float32Array(w * h * 3);
  const cx = mobile ? 0.389 : 0.34,
    cy = 0.517,
    rx = mobile ? 0.478 : 0.47,
    ry = mobile ? 0.248 : 0.303;
  const sx = w / 1.12,
    sy = h / 1.12,
    scale = sx / (mobile ? 840 : 1690);
  function clear(x, y) {
    const rr = sq((x - 0.5) / (mobile ? 0.31 : 0.246)) + sq((y - 0.5) / 0.23);
    const timer = 1 - 0.978 * exp(-rr * rr);
    const top =
      1 -
      0.78 *
        bell((y - (mobile ? 0.16 : 0.115)) / 0.07) *
        bell((x - 0.5) / 0.39);
    const hint =
      1 -
      0.85 *
        bell((y - (mobile ? 0.651 : 0.72)) / 0.062) *
        bell((x - 0.5) / (mobile ? 0.31 : 0.15));
    return timer * top * hint;
  }
  function warp(x) {
    return (mobile ? 0.008 : 0.032) * sin(4.5 * x + 0.2);
  }
  // Project several narrow streams onto the inclined disk. Each follows
  // a slightly different path, meeting and separating around the arc.
  const arm = (a) =>
    0.039 * sin(a * 3.9) + 0.022 * sin(a * 9.7) + 0.009 * sin(a * 22);
  const branch = (a) => 0.082 * sin(a * 5.2 + 0.9) - 0.03 * cos(12 * a);
  const knots = (a) =>
    0.62 +
    0.24 * sin(13 * a + 0.47) +
    0.19 * cos(23 * a + 1.88) +
    0.09 * cos(39 * a);
  for (let j = 0, k = 0; j < h; j++) {
    const y = (j - h / 2) / sy + 0.5;
    for (let i = 0; i < w; i++) {
      const x = (i - w / 2) / sx + 0.5;
      const u = (x - cx) / rx,
        v = (y - cy - warp(x)) / ry;
      const angle = Math.atan2(v, u),
        band = sqrt(u * u + v * v) - 1;
      const a = ((x * sx) / sy) * 3.8,
        b = y * 3.8;
      const p = clouds(a + 10, b, 5),
        q = clouds(a, b + 20, 5);
      // Elongate turbulent clouds along the disk and cut dark channels
      // between the illuminated filaments with a second layer of gas.
      const bend = band + 0.085 * p + 0.051 * q;
      const grain = clouds(2.4 * a + 1.4 * q, 2.4 * b + 1.5 * p, 8);
      const eddy = clouds(5.5 * angle + 1.3 * q, 10 * bend + 1.4 * grain, 7);
      const fine = clouds(11 * a + 1.4 * grain, 11 * b + 1.6 * q, 6);
      const filament = clouds(
        10 * angle + 0.79 * grain,
        28 * bend + 1.65 * eddy,
        6,
      );
      const edge = clamp((x + 0.056) * 1.48),
        d = band - arm(angle);
      const core = d + 0.018 * grain + 0.017 * eddy;
      const lane = bell((bend + 0.047 * eddy + 0.018 * fine + 0.105) / 0.042);
      const fog = exp(
        0.9 * grain + 1.05 * eddy + 0.42 * filament + 0.35 * fine,
      );
      const channel = clamp(0.98 - 0.8 * lane - 0.18 * grain);
      const rim =
        bell(core / 0.04) +
        0.53 * bell((band - branch(angle) + 0.018 * eddy) / 0.026);
      const cloud = bell((bend - 0.06) / 0.24) * (0.33 + edge);
      const disk = bell(d / 0.123) * edge;
      const wisps = bell(
        (bend - 0.15 + 0.043 * eddy + 0.022 * filament) / 0.061,
      );
      const glow =
        (cloud * 11.4 +
          disk * 10 +
          rim * 36 * knots(angle) * edge +
          wisps * 7.5) *
        fog *
        channel;
      // Backlit clouds at the far end of the disk, with low-density windows
      // through which the distant blue sky is still visible.
      const path = x - 0.258 + 0.29 * (y - 0.4) + 0.085 * grain + 0.13 * p;
      const haze =
        (bell(path / 0.176) * bell((y - 0.53) / 0.72) * 22 +
          bell((path + 0.13 + 0.055 * eddy) / 0.19) * 7.5 +
          bell((y - 0.83 - 0.105 * grain) / 0.15) *
            bell((x - 0.24) / 0.38) *
            9 +
          6.7 * bell((x - 0.93 - 0.05 * q) / 0.17)) *
        exp(1.42 * grain + 0.69 * fine + 0.86 * q) *
        clamp(0.81 + 0.5 * p - 0.28 * eddy + 0.18 * filament);
      const tint = clamp(0.3 + 0.59 * grain + 0.25 * p + 0.11 * fine);
      const visible = clear(x, y);
      const field =
        clamp(0.58 + 0.63 * p + 0.45 * grain + 0.23 * q) * (1 - 0.68 * lane);
      const speck = (rnd() + rnd() - 1) * (1.2 + sqrt(glow + haze) * 1.08);
      const gold = clamp(
        0.48 +
          0.55 * sin(6.7 * angle + 0.25) +
          0.3 * eddy -
          0.53 * bell(angle / 0.6),
      );
      const nearness = bell(angle / 0.41) * bell(band / 0.29);
      space[k++] =
        1.7 +
        visible *
          (2.5 * field +
            glow * (0.255 + 0.76 * gold) +
            haze * (0.41 + 0.56 * tint) +
            speck +
            0.8 * nearness);
      space[k++] =
        3.5 +
        visible *
          (8.1 * field +
            glow * (0.535 + 0.33 * gold) +
            haze * (0.59 + 0.23 * tint) +
            speck +
            7 * nearness);
      space[k++] =
        9.8 +
        visible *
          (20 * field +
            glow * (1.09 - 0.36 * gold) +
            haze * (1.1 - 0.32 * tint) +
            speck +
            15 * nearness);
    }
  }

  // A point spread function with broad blue scattering, a pinpoint core
  // and a little diffraction only for the brightest stars.
  function star(x, y, r, flux, col, spikes = false) {
    if (flux < 1.5) return;
    const ix = (x - 0.5) * sx + w / 2,
      iy = (y - 0.5) * sy + h / 2;
    r = max(0.45, r * scale);
    const box = Math.ceil(r * (flux > 340 ? 17 : flux > 90 ? 8 : 3));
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
        const beam = spikes
          ? 0.13 *
            exp(
              -min(sq(dx + dy * 0.105), sq(dy - dx * 0.105)) * 5.2 - d * 0.016,
            )
          : 0;
        const core = flux * (exp(-d * 0.94) + beam);
        const halo = flux * (0.139 * exp(-d * 0.132) + 0.029 * exp(-d * 0.015));
        const light = core + halo;
        const k = (j * w + i) * 3;
        space[k] += light * col[0];
        space[k + 1] += light * col[1];
        space[k + 2] += (core + 1.12 * halo) * col[2];
      }
    }
  }

  const number = mobile ? 0.48 : 1;
  for (let i = 0; i < 34500 * number; i++) {
    const x = rnd() * 1.12 - 0.06,
      y = rnd() * 1.12 - 0.06,
      lum = pow(rnd(), 8);
    star(x, y, 0.21 + 0.64 * lum, (23 + 152 * lum) * clear(x, y), spectrum());
  }
  for (let i = 0; i < 315 * number; i++) {
    const x = rnd(),
      y = rnd(),
      l = rnd() ** 6;
    star(
      x,
      y,
      0.51 + 1.05 * l,
      (158 + l * 595) * clear(x, y),
      spectrum(),
      l > 0.49,
    );
  }

  // Dense open clusters have a shared colour temperature, age and orbit.
  // The spread increases away from the luminous tangent at the right.
  for (let i = 0; i < 2780 * number; i++) {
    const a = gauss() * 1.44;
    const spread = 0.003 + rnd() ** 3 * 0.039;
    const radius =
      1 +
      (rnd() < 0.75 ? arm(a) : branch(a)) +
      gauss() * (0.022 + spread * 1.58);
    const energy =
      (0.24 + pow(rnd(), 4) * 1.3) *
      (0.18 + 0.92 * clamp((cos(a) + 0.75) * 0.82)) *
      (0.6 + 0.75 * knots(a));
    const col = abs(a) < 0.4 && rnd() < 0.45 ? ice : spectrum();
    const count = floor((12 + rnd() * 94) * energy);
    for (let n = 0; n < count; n++) {
      const b = a + gauss() * spread * 1.6,
        r = radius + gauss() * spread;
      const x = cx + rx * r * cos(b),
        y = cy + ry * r * sin(b) + warp(x);
      const strength = clear(x, y) * energy * clamp((x + 0.067) / 0.42),
        lum = pow(rnd(), 9);
      star(
        x,
        y,
        0.15 + 0.63 * lum,
        (29 + 449 * lum) * strength,
        rnd() < 0.52 ? col : spectrum(),
      );
    }
    const x = cx + rx * radius * cos(a),
      y = cy + ry * radius * sin(a) + warp(x);
    if (rnd() < 0.45)
      star(
        x,
        y,
        0.69 + 1.81 * rnd() ** 3,
        (172 + 1200 * rnd() ** 3) * energy * clear(x, y),
        col,
        i % 5 === 0,
      );
  }
  for (let i = 0; i < 164000 * number; i++) {
    const a = gauss() * 1.33,
      r =
        1 +
        (rnd() < 0.66 ? arm(a) : branch(a)) +
        gauss() * (0.026 + rnd() ** 3 * 0.25);
    const x = cx + rx * r * cos(a),
      y = cy + ry * r * sin(a) + warp(x);
    const strength =
      clear(x, y) * clamp((x + 0.06) / 0.55) * (knots(a) * 0.63 + 0.52 * rnd());
    star(
      x,
      y,
      0.17 + 0.36 * rnd() ** 3,
      strength * (13 + 137 * rnd() ** 4),
      spectrum(),
    );
  }
  // Small groups of hot young stars embedded in diffuse light. Their glow
  // is deliberately broader than the very sharp foreground stars.
  for (let i = 0; i < 58 * number; i++) {
    const a = gauss() * 1.04,
      r = 1 + arm(a) + gauss() * 0.03;
    const x = cx + rx * r * cos(a),
      y = cy + ry * r * sin(a) + warp(x);
    const flux = clear(x, y) * clamp((x - 0.1) / 0.46) * (0.35 + 0.65 * rnd());
    const colour = rnd() < 0.46 ? warm : ice;
    star(x, y, 7 + rnd() * 14, flux * 46, colour);
    star(x, y, 1.3 + rnd() * 1.64, flux * 1280, colour);
  }
  const out = Buffer.alloc(space.length);
  for (let i = 0; i < out.length; i++)
    out[i] = Math.round(255 * (1 - exp(-max(space[i], 0) / 255)));
  if (mobile) write("orbit-small", out, w, h, 94);
  else {
    write("orbit", out, w, h, 93, "2688x1613");
    write("orbit-hd", out, w, h, 94);
  }
}
galaxy(false);
galaxy(true);

// Preserve the lunar profile independently of the star count.
seed = 1714037416;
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
