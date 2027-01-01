import { useContext, useLayoutEffect, useRef } from "react";
import { pairImage } from "./cfop";
import {
  AnimationEnabled,
  CubeModel,
  outlines,
  useCubeColors,
  Orientation,
} from "./Cube";
import {
  crossDown,
  faces,
  normals,
  stickers,
  down,
  right,
  turn,
  type Vec,
} from "./cube";

const still = new Orientation();
const identity = [0, 0, 0, 1];
const dot = (a: number[], b: number[]) =>
  a.reduce((s, n, i) => s + n * b[i], 0);
const normalized = (q: number[]) => {
  const n = Math.hypot(...q);
  return n > 1e-8 ? q.map((v) => v / n) : identity;
};
function relative([a, b, c, d]: number[], [i, j, k, l]: number[]) {
  return normalized([
    a * l - d * i - b * k + c * j,
    b * l - d * j - c * i + a * k,
    c * l - d * k - a * j + b * i,
    d * l + a * i + b * j + c * k,
  ]);
}
// Compile the facelet permutations once. Checking a candidate stops at the
// first mismatch, avoiding up to 36 full cube strings per incoming move.
const labels = String.fromCharCode(...Array.from({ length: 54 }, (_, i) => i));
const turns = [...faces]
  .flatMap((f) => [f, f + "'", f + "2"])
  .map((move) => ({
    move,
    indices: Uint8Array.from([...turn(labels, move)], (s) => s.charCodeAt(0)),
  }));
function singleTurn(before: string, after: string) {
  candidate: for (const { move, indices } of turns) {
    for (let i = 0; i < 54; i++)
      if (before[indices[i]] !== after[i]) continue candidate;
    return move;
  }
}
function project([x, y, z, w]: number[], yaw: number, pitch: number) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  return ([h, v, t]: Vec): Vec => {
    const a =
      (1 - 2 * (y * y + z * z)) * h +
      2 * (x * y - z * w) * v +
      2 * (x * z + y * w) * t;
    const b =
      2 * (x * y + z * w) * h +
      (1 - 2 * (x * x + z * z)) * v +
      2 * (y * z - x * w) * t;
    const c =
      2 * (x * z - y * w) * h +
      2 * (y * z + x * w) * v +
      (1 - 2 * (x * x + y * y)) * t;
    const depth = c * cy - a * sy;
    return [a * cy + c * sy, depth * sp - b * cp, depth * cp + b * sp];
  };
}

function slice(axis: Vec, angle: number) {
  const [a, b, c] = axis,
    co = Math.cos(angle),
    si = Math.sin(angle);
  return (v: Vec): Vec => {
    const [x, y, z] = v,
      d = dot(axis, v) * (1 - co);
    return [
      a * d + x * co + (y * c - z * b) * si,
      b * d + y * co + (z * a - x * c) * si,
      c * d + z * co + (x * b - y * a) * si,
    ];
  };
}

function renderer(
  canvas: HTMLCanvasElement,
  speed: boolean,
  palette: string[],
) {
  const ctx = canvas.getContext("2d")!;
  const plastic = speed ? "#060607" : "#191a28";
  const tiles = outlines.map((d, i) => {
    if (speed) return new Path2D(d);
    const path = new Path2D();
    path.roundRect(
      (i % 3) + 0.034,
      Math.floor(i / 3) + 0.034,
      0.932,
      0.932,
      0.115,
    );
    return path;
  });
  return (
    state: string,
    view: ReturnType<typeof project>,
    move?: string,
    fraction = 1,
  ) => {
    const size = canvas.width,
      unit = size / 5.15;
    ctx.resetTransform();
    ctx.clearRect(0, 0, size, size);
    const axis = move ? normals[faces.indexOf(move[0])] : undefined;
    const rotate =
      axis &&
      slice(
        axis,
        ((fraction * Math.PI) / 2) *
          (move?.endsWith("'") ? -1 : move?.endsWith("2") ? 2 : 1),
      );
    const fixed = normals.map(view);
    if (!rotate) {
      // A rotating cuboid with no moving layer is convex. Project each
      // visible face once, avoiding a sort and 27 individual transforms
      // for every gyro sample.
      for (let f = 0; f < fixed.length; f++) {
        const n = fixed[f];
        if (n[2] < 0.001) continue;
        const u = view(right[f]),
          v = view(down[f]);
        ctx.setTransform(
          unit * u[0],
          unit * u[1],
          unit * v[0],
          unit * v[1],
          size / 2 + unit * 1.5 * (n[0] - u[0] - v[0]),
          size / 2 + unit * 1.5 * (n[1] - u[1] - v[1]),
        );
        ctx.fillStyle = plastic;
        ctx.fillRect(-0.013, -0.013, 3.026, 3.026);
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = palette[faces.indexOf(state[9 * f + i])] ?? "#414047";
          ctx.fill(tiles[i]);
        }
      }
      return;
    }
    const moving = normals.map((n) => view(rotate(n)));
    const surface = [];
    for (const [index, { p }] of stickers.entries()) {
      const face = Math.floor(index / 9),
        t = !!axis && dot(p, axis) === 1;
      const normal = (t ? moving : fixed)[face];
      if (normal[2] < 0.001) continue;
      const transform = (v: Vec) => view(t && rotate ? rotate(v) : v);
      const center = transform(p);
      surface.push({
        index,
        center,
        normal,
        right: transform(right[face]),
        down: transform(down[face]),
      });
    }
    // Close the two exposed cuts while a face is in flight.
    if (axis && rotate) {
      const f = faces.indexOf(move![0]);
      for (const rot of [false, true]) {
        const transform = (v: Vec) => view(rot ? rotate(v) : v);
        const u = transform(right[f]),
          v = transform(down[f]),
          n = view(axis);
        ctx.setTransform(
          unit * u[0],
          unit * u[1],
          unit * v[0],
          unit * v[1],
          size / 2 + (unit * n[0]) / 2,
          size / 2 + (unit * n[1]) / 2,
        );
        ctx.fillStyle = plastic;
        ctx.fillRect(-1.5, -1.5, 3, 3);
      }
    }
    surface.sort((a, b) => a.center[2] - b.center[2]);
    for (const { index, center, normal, right: u, down: v } of surface) {
      const x = size / 2 + unit * (center[0] + normal[0] * 0.5);
      const y = size / 2 + unit * (center[1] + normal[1] * 0.5);
      ctx.setTransform(
        unit * u[0],
        unit * u[1],
        unit * v[0],
        unit * v[1],
        x,
        y,
      );
      ctx.fillStyle = plastic;
      ctx.fillRect(-0.513, -0.513, 1.026, 1.026);
      ctx.translate((-index % 3) - 0.5, -Math.floor((index % 9) / 3) - 0.5);
      ctx.fillStyle = palette[faces.indexOf(state[index])] ?? "#414047";
      ctx.fill(tiles[index % 9]);
    }
  };
}

export function LiveCube({
  state,
  gyro = still,
  bottom,
  origin = identity,
  motion: animate,
  label,
  front = false,
  pair,
  duration,
  className = "liveCube",
}: {
  state: string;
  gyro?: Orientation;
  bottom?: string;
  origin?: number[];
  motion?: boolean;
  pair?: string;
  duration?: number;
  className?: string;
  label: string;
  front?: boolean;
}) {
  const enabled = useContext(AnimationEnabled);
  const motion = animate ?? enabled;
  const interval = useRef(duration);
  interval.current = duration;
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<(s: string) => void>(() => {});
  const speed = useContext(CubeModel) === "speed";
  const palette = useCubeColors();
  const startState = useRef(state);
  useLayoutEffect(() => {
    const node = canvas.current!;
    const render = renderer(node, speed, palette);
    let current = startState.current,
      previous = current,
      move: string | undefined,
      started = 0;
    let q = relative(gyro.read(), origin),
      frame = 0,
      last = 0;
    const startYaw = pair
      ? pair.includes("L")
        ? 0.61
        : -0.61
      : front
        ? 0
        : speed
          ? 0.615
          : -0.68;
    const startPitch = pair
      ? 0.61
      : front
        ? Math.PI / 12
        : speed
          ? 0.305
          : 0.48;
    let yaw = startYaw,
      pitch = startPitch;
    let turnMs = 0,
      painted = pair ? pairImage(current, pair) : current,
      prior = painted;
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      const target = relative(gyro.read(), origin);
      const alignment = dot(target, q);
      const sign = alignment < 0 ? -1 : 1;
      const remaining = 1 - Math.abs(alignment);
      const amount =
        motion && remaining > 1e-7
          ? 1 - Math.exp(-Math.min(32, now - last) / 22)
          : 1;
      q = normalized(q.map((v, i) => v + (sign * target[i] - v) * amount));
      last = now;
      const t = move ? Math.min(1, (now - started) / turnMs) : 1;
      if (t >= 1) move = undefined;
      const camera = project(q, yaw, pitch);
      render(
        move ? prior : painted,
        bottom ? (v) => camera(crossDown(v, bottom)) : camera,
        move,
        interval.current
          ? Math.max(0, t) ** 2 * (3 - 2 * Math.max(0, t))
          : 1 - (1 - Math.max(0, t)) ** 2,
      );
      if (move || amount < 1) wake();
    }
    function size() {
      const side = Math.max(
        1,
        Math.round(node.clientWidth * Math.min(devicePixelRatio, 2)),
      );
      if (node.width !== side || node.height !== side)
        node.width = node.height = side;
      wake();
    }
    update.current = (next) => {
      if (current === next) return;
      previous = current;
      current = next;
      move = motion ? singleTurn(previous, next) : undefined;
      turnMs = interval.current ?? (move?.endsWith("2") ? 100 : 70);
      prior = painted;
      painted = pair ? pairImage(next, pair) : next;
      started = performance.now();
      wake();
    };
    const observer = new ResizeObserver(size);
    observer.observe(node);
    const unsubscribe = gyro.subscribe(wake);
    function drag(e: PointerEvent) {
      if (!node.hasPointerCapture(e.pointerId)) return;
      yaw += e.movementX / 100;
      pitch += e.movementY / 100;
      wake();
    }
    function home() {
      yaw = startYaw;
      pitch = startPitch;
      wake();
    }
    node.addEventListener("dblclick", home);
    node.addEventListener("pointermove", drag);
    size();
    return () => {
      unsubscribe();
      observer.disconnect();
      cancelAnimationFrame(frame);
      node.removeEventListener("dblclick", home);
      node.removeEventListener("pointermove", drag);
    };
  }, [gyro, origin, speed, palette, motion, front, pair, bottom]);
  useLayoutEffect(() => {
    startState.current = state;
    update.current(state);
  }, [state]);
  return (
    <canvas
      data-bottom={bottom}
      className={className}
      data-slot={pair}
      ref={canvas}
      role="img"
      aria-label={label}
      data-model={speed ? "speed" : "classic"}
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
    />
  );
}
