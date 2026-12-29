// Precompute soft, asymmetric ribbons. Animate the texture on the compositor.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const W = 1800,
  H = 1125;
const { exp, sin, cos, hypot } = Math;
const falloff = (d, w) => exp(-((d / w) ** 2));
mkdirSync("public/lights", { recursive: true });
for (const name of ["quartz", "lagune", "braise"]) {
  const rgb = Buffer.alloc(W * H * 3);
  let seed = 812;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = i / W,
        y = j / H;
      const color =
        name === "quartz"
          ? [16, 18, 19]
          : name === "lagune"
            ? [8, 14, 26]
            : [20, 16, 19];
      const glow = (c, a) => {
        for (let k = 0; k < 3; k++) color[k] += a * c[k];
      };
      if (name === "quartz") {
        // A long diagonal fold viewed almost edge on.
        const d = x - 0.98 + 0.85 * y - 0.115 * sin(6.7 * y - 0.85);
        const v = falloff(y - 0.94, 0.42) + falloff(y - 0.06, 0.24) * 0.64;
        glow([66, 91, 36], falloff(d, 0.24) * v);
        glow([123, 127, 45], falloff(d - 0.1, 0.086) * v * 0.72);
        glow([46, 99, 86], falloff(d + 0.14, 0.12) * v * 0.56);
        glow(
          [87, 86, 24],
          falloff(y - 0.98 + 0.43 * x + 0.12 * sin(x * 5), 0.05 + 0.1 * x) *
            falloff(x - 0.18, 0.29),
        );
        glow(
          [74, 84, 66],
          falloff(x - 0.1, 0.29) * falloff(y + 0.13, 0.34) * 0.33,
        );
      } else if (name === "lagune") {
        // The loop is deliberately open and uneven.
        const a = x - 0.59,
          b = y - 0.29;
        const t = Math.atan2(b, a * 1.5);
        const d =
          hypot(a * 1.53, b) -
          0.56 -
          0.075 * sin(3 * t - 0.6) -
          0.065 * cos(2 * t + 0.45);
        const v = 0.25 + 0.75 * falloff(x - 0.8, 0.32);
        glow([26, 55, 115], falloff(d, 0.31) * (0.56 + 0.36 * v));
        glow([14, 130, 148], falloff(d - 0.04, 0.135) * v * 0.82);
        glow([32, 114, 106], falloff(d - 0.065, 0.062) * v * 0.61);
        glow(
          [17, 111, 113],
          falloff(x + 0.32 * y - 0.165, 0.12) * falloff(y - 0.14, 0.54),
        );
        glow([19, 30, 70], falloff(x - 0.5, 0.22) * falloff(y - 0.3, 0.5));
      } else {
        const d = y - 0.84 - 0.24 * sin(4.6 * x - 0.28) + 0.15 * x;
        const v = falloff(x - 0.91, 0.24) + 0.58 * falloff(x, 0.24);
        glow([129, 35, 34], falloff(d, 0.27) * v);
        glow([102, 39, 22], falloff(d - 0.02, 0.088) * v);
        glow([122, 89, 50], falloff(d + 0.024, 0.036) * v * 0.65);
        glow(
          [60, 16, 14],
          falloff(y - 0.1 + 0.35 * x, 0.24) * falloff(x, 0.45),
        );
        glow([60, 19, 32], falloff(d - 0.15, 0.19) * falloff(x - 0.51, 0.3));
      }
      const grain =
        ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 -
          0.5) *
        3;
      for (let c = 0; c < 3; c++)
        rgb[(j * W + i) * 3 + c] = Math.min(255, Math.round(color[c] + grain));
    }
  const out = spawnSync(
    "convert",
    [
      "-size",
      W + "x" + H,
      "-depth",
      "8",
      "rgb:-",
      "-quality",
      "93",
      "public/lights/" + name + ".webp",
    ],
    { input: rgb },
  );
  if (out.status !== 0) throw out.error || Error(out.stderr.toString());
}
