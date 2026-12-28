const { sin, cos, min, max, exp } = Math;
const sq = (x: number) => x * x;
const bell = (x: number) => exp(-x * x);
export type SilkFrame = { img: ImageData; t: number; px: number; py: number };

// Scan the changing cross-section of a fold in the material. The two
// shoulders pick up a wide soft light and a narrower second highlight.
export function silk(w: number, h: number) {
  const light = new Float32Array(w);
  const tone = new Uint32Array(4096);
  const grain = new Float32Array(w * h);
  let seed = 45;
  for (let i = 0; i < grain.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    grain[i] = (seed / 2147483648) * 0.96;
  }
  for (let i = 0; i < tone.length; i++) {
    const n = i / 16;
    tone[i] =
      0xff000000 |
      (min(255, Math.round(5 + n * 0.79)) << 16) |
      (min(255, Math.round(4 + n * 0.739)) << 8) |
      min(255, Math.round(4 + n * 0.724));
  }
  const profiles = Array.from({ length: 3 }, (_, j) => {
    const a = new Float32Array(4096);
    for (let i = 0; i < a.length; i++) {
      const x = (i - 2048) / 500;
      const core = bell(x / (x > 0 ? 0.51 : 0.125));
      a[i] =
        j === 0
          ? 0.51 * core +
            0.25 * bell((x + 0.015) / 0.052) +
            0.26 * bell((x - 0.48) / 1.1) -
            0.113 * bell((x + 0.36) / 0.3)
          : j === 1
            ? 0.58 * bell(x / (x > 0 ? 0.185 : 0.64)) +
              0.34 * bell((x + 0.025) / 0.1) +
              0.14 * bell(x / 1.12) -
              0.13 * bell((x - 0.42) / 0.55)
            : 0.69 * bell(x / (x > 0 ? 0.76 : 0.36)) +
              0.25 * bell((x + 0.01) / 0.18) +
              0.12 * bell((x - 0.6) / 1.4) -
              0.13 * bell((x + 0.63) / 0.32);
    }
    return a;
  });
  function ridge(
    center: number,
    width: number,
    brightness: number,
    style: number,
  ) {
    const start = max(0, Math.ceil((center - 4 * width) * w));
    const end = min(w, Math.floor((center + 4 * width) * w));
    const a = profiles[style],
      step = 500 / (width * w);
    let p = 2048 + (start - center * w) * step;
    for (let x = start; x < end; x++, p += step)
      light[x] += brightness * a[p | 0];
  }
  const narrow = w / h < 1;
  return ({ img, t, px, py }: SilkFrame) => {
    const pixel = new Uint32Array(img.data.buffer);
    const b = 0.43 * sin(t * 0.39) + 0.57 * sin(t * 0.237 + 1.5),
      c = cos(t * 0.32 + 1.33);
    for (let j = 0, k = 0; j < h; j++) {
      const v = j / h;
      light.fill(0);
      let y = v - 0.023 * py - 0.017 * b;
      const dx = 0.022 * px;
      const left =
        0.345 -
        0.73 * y +
        0.067 * sin(6.6 * y + 0.47 + 0.24 * b) +
        0.026 * c +
        dx;
      const spread = 0.066 + 0.17 * sq(y - 0.45);
      const u = left + (narrow ? -0.1 : 0);
      ridge(
        u + 0.034,
        spread * 1.7,
        25 * bell((y - 0.21 - 0.06 * c) / 0.22),
        2,
      );
      ridge(u - 0.014, spread, 43 * bell((y - 0.38 - 0.06 * b) / 0.19), 1);
      ridge(
        u - 0.089 - 0.012 * sin(7 * y + t * 0.3),
        spread * 0.7,
        31 * bell((y - 0.24) / 0.28),
        0,
      );
      ridge(
        u - 0.163 - 0.052 * cos(y * 6.2 + b),
        0.15,
        32 * bell((y - 0.22 + 0.12 * b) / 0.29),
        2,
      );
      ridge(
        u + 0.11 + 0.09 * sin(y * 5.2 + 0.22 * c),
        0.11,
        14 * bell((y - 0.39) / 0.28),
        1,
      );
      y = v - 0.032 * py;
      const r =
        1.11 -
        0.48 * y -
        0.38 * y * y +
        0.054 * sin(7 * y - 2.52 + 0.22 * c) +
        0.029 * b +
        dx * 1.35 +
        (narrow ? 0.1 : 0);
      const scale = 0.9 + 0.78 * sq(sin(4.4 * y - 0.8 + 0.42 * b));
      ridge(
        r - 0.034 - 0.022 * c,
        0.15 * scale,
        24 * bell((y - 0.75 - 0.12 * b) / 0.39),
        2,
      );
      ridge(
        r + 0.012,
        0.082 * scale,
        53 * bell((y - 0.56 - 0.095 * c) / 0.257),
        0,
      );
      ridge(
        r + 0.11 + 0.03 * sin(y * 6 + t * 0.28),
        0.19 * scale,
        29 * bell((y - 0.55 + 0.18 * b) / 0.31),
        1,
      );
      ridge(
        r + 0.14 + 0.12 * sin(5 * y - 1.6 + 0.21 * b),
        0.14 * scale,
        57 * bell((y - 0.84 - 0.075 * c) / 0.26),
        2,
      );
      ridge(
        r + 0.252 + 0.06 * cos(8 * y + 0.5 * c),
        0.061 * scale,
        29 * bell((y - 0.69 + 0.11 * b) / 0.25),
        1,
      );
      ridge(
        r + 0.36 + 0.14 * sin(y * 5 + 0.42 * b),
        0.28,
        24 * bell((y - 0.725) / 0.31),
        0,
      );
      ridge(r + 0.534, 0.25, 18 * bell((y - 0.93 + 0.1 * b) / 0.27), 1);
      const base = 2.8 + 2.6 * bell((y - 0.42) / 0.45);
      const cy = sq((v - 0.5) * 2.1);
      for (let i = 0; i < w; i++, k++) {
        const z = (i / w - 0.5) * 2;
        const edge = min(1, (z * z + cy) * 1.48);
        const f = light[i] * (0.075 + 0.925 * edge * edge) + base + grain[k];
        pixel[k] = tone[min(4095, max(0, (f * 16) | 0))];
      }
    }
  };
}
