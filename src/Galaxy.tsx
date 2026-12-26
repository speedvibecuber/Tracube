import { memo, useLayoutEffect, useRef } from "react";

const tau = Math.PI * 2;
const { sin, cos, min, max } = Math;
type Context = CanvasRenderingContext2D;

function sprite(n: number, paint: (ctx: Context) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d")!;
  g.translate(n / 2, n / 2);
  g.globalCompositeOperation = "lighter";
  paint(g);
  return c;
}
function glow(g: Context, r: number, stops: [number, string][]) {
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [position, color] of stops) gradient.addColorStop(position, color);
  g.fillStyle = gradient;
  g.fillRect(-r, -r, r * 2, r * 2);
}
// Diffraction and light scattering are rendered once, including the faint
// horizontal streak across the optical axis.
function beacon() {
  return sprite(1024, (g) => {
    glow(g, 510, [
      [0, "#85e8ff"],
      [0.09, "#3889d495"],
      [0.29, "#1385f261"],
      [0.65, "#006ada1f"],
      [1, "#006ada00"],
    ]);
    glow(g, 180, [
      [0, "white"],
      [0.12, "#d3f7ffff"],
      [0.24, "#83b1e6b5"],
      [0.5, "#419fff52"],
      [1, "#417cff00"],
    ]);
    function ray(angle: number, length: number, width: number, color: string) {
      g.save();
      g.rotate(angle);
      g.scale(1, width / length);
      glow(g, length, [
        [0, color],
        [0.36, color + "88"],
        [1, color + "00"],
      ]);
      g.restore();
    }
    ray(-0.5, 470, 11, "#3686cb");
    ray(-0.5, 434, 3.8, "#8cc6fa");
    ray(-0.5, 402, 1.3, "#a2ccee");
    ray(0.02, 295, 4, "#3284bb");
    ray(0.02, 230, 1.4, "#86caff");
    ray(1.38, 195, 3, "#428bc9");
    ray(1.38, 175, 1.2, "#b7dfef");
    for (let i = 0; i < 32; i++)
      ray((3.14 * i) / 32, 55 + (55 * (sin(i * 893) + 1)) / 2, 1.1, "#142639");
    glow(g, 54, [
      [0, "white"],
      [0.36, "white"],
      [1, "#99ceff00"],
    ]);
  });
}

function sky(canvas: HTMLCanvasElement, skyMap: HTMLDivElement) {
  const g = canvas.getContext("2d")!;
  const star = beacon();
  const points = ["#bde5ff", "#fff2d6", "#ffffff"].map((color) =>
    sprite(36, (c) => {
      glow(c, 18, [
        [0, "white"],
        [0.1, color],
        [0.22, color + "7a"],
        [0.45, color + "23"],
        [1, color + "00"],
      ]);
    }),
  );
  let width = 0,
    height = 0,
    portrait = false,
    limit = 0,
    quality = 1,
    resolution = 1,
    lastForeground = -1;
  let frame = 0,
    last = 0,
    elapsed = 0,
    samples = 0,
    total = 0;
  let tx = 0,
    ty = 0,
    mx = 0,
    my = 0,
    paused = true;
  let meteor = 9 + Math.random() * 12,
    origin = 0.6,
    slope = 0.37;
  const stars = Array.from({ length: 1050 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    phase: Math.random() * tau,
    depth: 0.3 + 0.7 * Math.random(),
    speed: 0.3 + 1.15 * Math.random(),
    dust: i % 3 === 0,
    size: 0.9 + Math.random() ** 3 * 2.15,
    color: i % 6 === 0 ? 1 : i % 3 === 1 ? 2 : 0,
  }));
  function paint(force = false) {
    const t = elapsed;
    const cx = portrait ? 0.389 : 0.34,
      rx = portrait ? 0.478 : 0.47,
      ry = portrait ? 0.248 : 0.303;
    const unit = min(width / (portrait ? 610 : 1550), height / 800);
    // Rotate in the plane of the inclined disk. A small precession keeps
    // the bright limb to the right of the digits over long sessions.
    const a = 0.063 * sin(t * 0.022) + 0.026 * sin(t * 0.013),
      c = cos(a),
      s = sin(a);
    const ratio = (width * rx) / (height * ry);
    skyMap.style.transformOrigin = ((0.06 + cx) / 1.12) * 100 + "% 51%";
    skyMap.style.transform =
      "matrix(" + [c, s / ratio, -s * ratio, c, mx * 4, my * 3].join(",") + ")";
    // On slow devices the tiny stars only drift a fraction of a pixel per
    // frame. Reuse that transparent layer between updates, keeping parallax,
    // the shooting star and the main disk responsive to every frame.
    if (
      !force &&
      resolution < 1 &&
      t - lastForeground < 0.085 &&
      (t < meteor || t > meteor + 1.46) &&
      Math.abs(tx - mx) + Math.abs(ty - my) < 0.12
    )
      return;
    lastForeground = t;
    g.clearRect(0, 0, width, height);

    for (let i = 0; i < limit * quality; i++) {
      const p = stars[i];
      let x: number, y: number;
      if (p.dust) {
        const theta = p.x * tau + t * (0.002 + 0.003 * p.depth);
        x = cx + rx * cos(theta) * (1 + 0.13 * (p.y - 0.5));
        y =
          0.517 +
          ry * sin(theta) * (1 + 0.13 * (p.y - 0.5)) +
          (portrait ? 0.008 : 0.032) * sin(4.5 * x + 0.2);
      } else {
        x = p.x + sin(t * 0.032 + p.phase) * 0.004 * p.depth;
        y = p.y + cos(t * 0.027 + p.phase) * 0.005 * p.depth;
      }
      const clear = min(1, ((x - 0.5) / 0.29) ** 2 + ((y - 0.5) / 0.25) ** 2);
      if (clear < 0.4 || x < 0 || x > 1) continue;
      const r = p.size * (p.dust ? 3.5 : 4.8) * min(1.45, max(0.63, unit));
      const b =
        sin(p.speed * t + p.phase) * 0.2 + cos(p.depth * t + p.phase) * 0.1;
      g.globalAlpha = (0.56 + b) * clear * clear * (p.dust ? 1 : 0.86);
      g.drawImage(
        points[p.color],
        x * width + mx * 13 * p.depth - r / 2,
        y * height + my * 10 * p.depth - r / 2,
        r,
        r,
      );
    }
    const size = min(width * (portrait ? 0.57 : 0.346), height * 0.75);
    const x = (cx + rx * c) * width + mx * 6;
    const y =
      (0.517 +
        ry * s +
        (portrait ? 0.008 : 0.032) * sin(4.5 * (cx + rx) + 0.2)) *
        height +
      my * 4;
    g.globalAlpha = 0.89 + 0.067 * sin(0.95 * t) + 0.035 * sin(0.53 * t);
    g.drawImage(star, x - size / 2, y - size / 2, size, size);
    const f = (t - meteor) / 1.46;
    if (f > 1) {
      meteor = t + 23 + Math.random() * 35;
      origin = 0.35 + Math.random() * 0.65;
      slope = 0.24 + Math.random() * 0.41;
    } else if (f > 0) {
      const x = width * origin - width * f * 0.24,
        y = height * 0.025 + width * f * 0.24 * slope;
      const len = min(width * 0.115, 210) * sin(Math.PI * f);
      const grad = g.createLinearGradient(x, y, x + len, y - slope * len);
      grad.addColorStop(0, "#ecfbff");
      grad.addColorStop(1, "#8ed8ff00");
      g.globalAlpha = sin(Math.PI * f) * 0.73;
      g.strokeStyle = grad;
      g.lineWidth = max(0.95, unit);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + len, y - slope * len);
      g.stroke();
      g.drawImage(points[0], x - 10, y - 10, 20, 20);
    }
    g.globalAlpha = 1;
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    portrait = width <= height;
    const dpr =
      min(
        window.devicePixelRatio || 1,
        1.65,
        Math.sqrt(2950000 / (width * height)),
      ) * resolution;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    limit = Math.min(stars.length, Math.round(235 + (width * height) / 2100));
    paint(true);
  }
  function tick(now: number) {
    const dt = last ? now - last : 16.67;
    last = now;
    elapsed += min(dt, 60) * 0.001;
    total += dt;
    if (++samples >= 30) {
      // Only the moving foreground trades resolution for frame time.
      // Keep the nebula, digits and all controls at their native resolution.
      if (total > 680) quality = max(0.24, quality * 0.68);
      else if (total < 535) quality = min(1, quality + 0.04);
      total = samples = 0;
      const scale = quality < 0.4 ? 0.65 : quality > 0.8 ? 1 : resolution;
      if (scale !== resolution) {
        resolution = scale;
        canvas.parentElement?.toggleAttribute("data-lite", scale < 1);
        resize();
      }
    }
    const amount = 1 - Math.exp(-dt / 430);
    mx += (tx - mx) * amount;
    my += (ty - my) * amount;
    paint();
    frame = requestAnimationFrame(tick);
  }
  function pointer(e: PointerEvent) {
    if (e.pointerType !== "mouse" || paused) return;
    tx = (2 * e.clientX) / width - 1;
    ty = (2 * e.clientY) / height - 1;
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  resize();
  window.addEventListener("pointermove", pointer, { passive: true });
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", sync);
  return {
    freeze(val: boolean) {
      paused = val;
      sync();
    },
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", pointer);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
    },
  };
}
export const Galaxy = memo(function Galaxy({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null),
    map = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof sky>>(undefined);
  useLayoutEffect(() => {
    const live = sky(ref.current!, map.current!);
    engine.current = live;
    return () => live.dispose();
  }, []);
  useLayoutEffect(() => engine.current?.freeze(paused), [paused]);
  return (
    <div className="galaxy" aria-hidden>
      <div className="skyMap" ref={map} />
      <canvas ref={ref} />
    </div>
  );
});
