import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import type { Translate } from "./Replay";
import "./eye.css";

const { abs, sin, cos, exp, sqrt, min, max, floor } = Math;
const clamp = (v: number) => min(1, max(0, v));
const bell = (v: number) => exp(-v * v);
const cut = (v: number, mid: number, edge: number) =>
  clamp((v - mid) / edge + 0.5);
function grain(x: number, y: number) {
  const v = sin(x * 157.3 + y * 317.1) * 8593.561;
  return v - floor(v);
}

// Render each character once. No part of the picture is a bitmap of an eye.
const ramp = "   ..'^^,:;~-+i!|/rtcxsznoaehw*XZ0O8W%#M@";
const tones = [
  [207, 221, 218],
  [151, 207, 212],
  [220, 116, 100],
  [255, 255, 255],
];
function glyphs(w: number, h: number) {
  const atlas = document.createElement("canvas");
  atlas.width = w * ramp.length;
  atlas.height = h * tones.length;
  const ctx = atlas.getContext("2d")!;
  ctx.fillStyle = "#030405";
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [row, rgb] of tones.entries()) {
    for (let i = 0; i < ramp.length; i++) {
      const light = min(1, 0.17 + (i / ramp.length) * 1.14);
      ctx.fillStyle =
        "rgb(" + rgb.map((c) => Math.round(c * light)).join(",") + ")";
      ctx.font = (i > 30 ? "bold " : "") + floor(h * 0.98) + "px monospace";
      ctx.fillText(ramp[i], (i + 0.5) * w, (row + 0.54) * h, w);
    }
  }
  return atlas;
}

// The radial fibres, crypts and dark rim travel with the iris. Cache their
// intensity separately from the stationary lids and the corneal reflections.
const diameter = 384;
function fibres() {
  const data = new Float32Array(diameter ** 2);
  for (let i = 0; i < data.length; i++) {
    const u = ((i % diameter) * 2) / diameter - 1,
      v = (floor(i / diameter) * 2) / diameter - 1;
    const r = sqrt(u * u + v * v);
    if (r > 1) continue;
    const theta = Math.atan2(v, u);
    const a =
      theta + 0.026 * sin(19 * theta + 3 * r) + 0.008 * sin(33 * r + 9 * theta);
    const rays =
      sin(187 * a + 7 * r) * 0.09 +
      sin(103 * a - 9 * r) * 0.12 +
      sin(37 * a + 3 * r) * 0.076 +
      sin(266 * a) * 0.09;
    const crest = 0.55 + 0.05 * sin(17 * a) + 0.035 * sin(47 * a);
    const pits = bell((r - crest) * 13);
    const light =
      0.46 +
      0.11 * v +
      0.055 * sin(30 * r + 3 * sin(13 * a)) +
      rays +
      grain(u, v) * 0.14;
    data[i] =
      (light + 0.24 * pits - 0.16 * bell((r - crest - 0.08) * 21)) *
      (1 - 0.88 * cut(r, 0.88, 0.15));
  }
  return data;
}

function tissue(x: number, y: number) {
  const u = abs(x),
    grainy = grain(x, y);
  const tilt = 0.044 * x + 0.024 * sin(3.2 * x);
  const arch = max(0, 1 - x * x);
  const top = -0.393 * arch * (1 - 0.14 * x) - tilt;
  const bottom = 0.31 * arch * (1 + 0.2 * x) - tilt;
  const below = y - bottom,
    above = top - y;
  const crease = above - 0.12 * arch - 0.03 + 0.009 * sin(23 * x);
  const folds = below - 0.11 * arch - 0.037 + 0.018 * sin(9 * x);
  const lashes = abs(sin(x * 103 + above * (x * 31 - 6) + 1.4 * sin(27 * x)));
  const mottling =
    grainy * 0.12 +
    0.025 * cos(48 * y + 4 * sin(5 * x)) +
    0.025 * sin(23 * x + 8 * y);
  const fade = bell(0.96 * y) * clamp(2.4 - 1.6 * u);
  let skin =
    0.093 +
    mottling +
    0.09 * bell(folds * 11) +
    0.09 * bell((crease - 0.08) * 10) -
    0.2 * bell(crease * 22) -
    0.11 * bell(folds * 37) -
    0.11 * bell((folds - 0.1) * 18);
  if (above > 0 && above < 0.17)
    skin -= 0.28 * bell(above * 11) * (1.25 - lashes);
  if (below > 0 && below < 0.14) skin -= 0.12 * bell(below * 15) * lashes;
  // Irregular tapered blood vessels across the sclera, strongest at the corners.
  const veins = abs(
    sin(39 * y + 5 * x + sin(18 * x + 17 * y) + 0.4 * sin(47 * x - 14 * y)),
  );
  const vein = clamp((0.29 - veins) * 4) * clamp((u - 0.35) * 1.7);
  const sclera =
    0.92 +
    grainy * 0.11 -
    0.24 * y * y -
    0.62 * u ** 2 -
    0.17 * bell((x + 0.85) * 14) -
    0.24 * vein;
  return { x, y, top, bottom, skin: skin * fade, vein, sclera, grainy };
}

function drawEye(canvas: HTMLCanvasElement, motion: boolean) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const iris = fibres();
  let cells: ReturnType<typeof tissue>[] = [];
  let previous: Uint16Array;
  let columns = 0,
    w = 0,
    h = 0,
    atlas: HTMLCanvasElement;
  let aimX = 0,
    aimY = 0,
    x = 0,
    y = 0;
  let frame = 0,
    last = 0;
  let blink = performance.now() + 3600;
  function paint(now: number) {
    const dt = min(60, now - last);
    last = now;
    const spring = motion ? 1 - exp(-dt / 57) : 1;
    x += (aimX - x) * spring;
    y += (aimY - y) * spring;
    if (now > blink + 190) blink = now + 3500 + 4700 * Math.random();
    const lid =
      motion && now > blink ? sin((Math.PI * (now - blink)) / 190) ** 2 : 0;
    const pupil = motion
      ? 0.397 + 0.019 * sin(now * 0.0018) + 0.013 * sin(now * 0.005)
      : 0.4;
    const cx = x * 0.52,
      cy = y * 0.165 - 0.028;
    const scale = 1 / 0.354;
    for (let i = 0; i < cells.length; i++) {
      const p = cells[i];
      const aperture = p.bottom - p.top;
      const under = p.y - p.top - lid * aperture * 0.82;
      const over = p.bottom - p.y - lid * aperture * 0.18;
      let value = p.skin,
        tone = 0;
      if (aperture > 0) {
        if (under >= 0 && over >= 0) {
          const u = (p.x - cx) * scale * (1 + 0.19 * x * x),
            v = (p.y - cy) * scale;
          const radius = sqrt(u * u + v * v);
          value = p.sclera;
          if (p.vein > 0.23 || p.x < -0.825) tone = 2;
          if (radius < 1) {
            tone = 1;
            const tx = floor(((u + 1) * diameter) / 2),
              ty = floor(((v + 1) * diameter) / 2);
            value = iris[tx + ty * diameter] * cut(radius, pupil, 0.044);
          }
          value *= 0.32 + 0.68 * cut(under, 0.083, 0.167);
          value *= 0.69 + 0.31 * cut(over, 0.028, 0.065);
          // A reflected window and a smaller point on the curved, wet surface.
          const shine = (u + 0.325) ** 2 + (v + 0.36) ** 2;
          const speck = (u - 0.385) ** 2 + (v - 0.41) ** 2;
          if (shine < 0.065 || speck < 0.019) {
            value += 0.27 * exp(-shine * 42) + 0.23 * exp(-speck * 85);
            if (
              (shine < 0.012 && abs(u + 0.34) > 0.012) ||
              speck < 0.0022 ||
              (u + 0.16) ** 2 + (v + 0.43) ** 2 < 0.0019
            ) {
              tone = 3;
              value = 1;
            }
          }
        } else if (under > 0 && over > -0.047) {
          tone = 2;
          value = (0.26 + 0.2 * p.grainy) * cut(aperture, 0.03, 0.13);
          if (over > -0.012 && p.grainy > 0.42) {
            tone = 0;
            value = 0.78;
          }
        } else if (under < 0 && under > -0.04) value *= 0.15;
      }
      const char = floor(clamp(value) * (ramp.length - 1));
      // Most cells remain still. The opaque atlas also erases old glyphs.
      const key = char < 3 ? 0 : tone * ramp.length + char;
      if (previous[i] === key) continue;
      previous[i] = key;
      ctx.drawImage(
        atlas,
        char * w,
        tone * h,
        w,
        h,
        (i % columns) * w,
        floor(i / columns) * h,
        w,
        h,
      );
    }
  }
  function loop(now: number) {
    const moving = abs(x - aimX) + abs(y - aimY) > 0.001 || now > blink;
    if (now - last > (moving ? 16 : 90)) paint(now);
    frame = requestAnimationFrame(loop);
  }
  function size() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const cellW = max(3.8, width / 208, height / 215);
    columns = Math.ceil(width / cellW);
    const rows = Math.ceil(height / (cellW * 1.78));
    const radius = min(width * 0.52, height * 0.85);
    w = Math.round(cellW * min(devicePixelRatio, 2));
    h = Math.round(w * 1.78);
    canvas.width = w * columns;
    canvas.height = h * rows;
    atlas = glyphs(w, h);
    previous = new Uint16Array(columns * rows);
    ctx.fillStyle = "#030405";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    cells = Array.from({ length: columns * rows }, (_, i) =>
      tissue(
        ((((i % columns) + 0.5) / columns - 0.5) * width) / radius,
        (((floor(i / columns) + 0.5) / rows - 0.5) * height) / radius,
      ),
    );
    paint(performance.now());
  }
  function follow(e: PointerEvent) {
    aimX = (e.clientX / canvas.clientWidth) * 2 - 1;
    aimY = (e.clientY / canvas.clientHeight) * 2 - 1;
    if (!motion) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    }
  }
  size();
  if (motion) frame = requestAnimationFrame(loop);
  window.addEventListener("resize", size);
  window.addEventListener("pointermove", follow);
  window.addEventListener("pointerdown", follow);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", size);
    window.removeEventListener("pointermove", follow);
    window.removeEventListener("pointerdown", follow);
  };
}

export function Eye({
  close,
  motion,
  t,
}: {
  close: () => void;
  motion: boolean;
  t: Translate;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const dialog = element.current!;
    dialog.showModal();
    const stop = drawEye(canvas.current!, motion);
    return () => {
      stop();
      dialog.close();
    };
  }, [motion]);
  return (
    <dialog
      ref={element}
      className="eye"
      aria-label={t("Œil ASCII", "ASCII eye")}
      onCancel={close}
    >
      <canvas ref={canvas} aria-hidden />
      <button aria-label={t("Fermer", "Close")} onClick={close}>
        <X />
      </button>
    </dialog>
  );
}
