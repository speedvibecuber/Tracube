import {
  memo,
  createContext,
  useContext,
  useId,
  useState,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  down,
  faces,
  normals,
  right,
  fromSensor,
  yellowFrame,
  type Vec,
} from "./cube";
import { pairImage } from "./cfop";
import { frames } from "./calibration";
import type { Task } from "./catalog";

export const AnimationEnabled = createContext(true);
export const YellowTop = createContext(false);
export const CubeModel = createContext("speed");
const speedColors = [
  "#fff",
  "#ff0505",
  "#32cd32",
  "#ff0",
  "#ffa500",
  "#2465ff",
];
const distance = 14.5;

// The four corners of each sticker are ordered clockwise. Round the two
// inner corners of an edge piece and all four corners of the centre.
function contour(
  col: number,
  row: number,
  point: (u: number, v: number) => string,
) {
  const shell = col < 0;
  const half = shell ? 1.5 : 0.447;
  const x = shell ? 1.5 : col + 0.5;
  const y = shell ? 1.5 : row + 0.5;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  return (
    corners
      .map(([sx, sy], i) => {
        const inner =
          (col === 1 && (row === 1 || sy === 1 - row)) ||
          (row === 1 && sx === 1 - col);
        const r = shell
          ? 0.048
          : inner
            ? row === 1 && col === 1
              ? half
              : 0.395
            : 0.068;
        const px = x + sx * half,
          py = y + sy * half;
        const before = (scale: number) =>
          i % 2 ? point(px - sx * scale, py) : point(px, py - sy * scale);
        const after = (scale: number) =>
          i % 2 ? point(px, py - sy * scale) : point(px - sx * scale, py);
        const control = 0.44771525 * r;
        return (
          (i ? "L" : "M") +
          before(r) +
          "C" +
          before(control) +
          " " +
          after(control) +
          " " +
          after(r)
        );
      })
      .join("") + "Z"
  );
}

const colors = [
  "#ffffff",
  "#ff404c",
  "#12ca86",
  "#ffda1d",
  "#ff8720",
  "#3577ff",
];
const identity = [0, 0, 0, 1];
// Only the live cube subscribes to orientation. The rest of the app,
// including the history and case picker, does not render for each gyro frame.
export class Orientation {
  private q = identity;
  private listeners = new Set<() => void>();
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };
  read = () => this.q;
  set(q = identity) {
    this.q = q;
    this.listeners.forEach((fn) => fn());
  }
}
const still = new Orientation();
export function Cube({
  state,
  label,
  pair,
  front = false,
  gyro = still,
  origin = identity,
  interactive = true,
}: {
  state: string;
  label: string;
  pair?: string;
  front?: boolean;
  gyro?: Orientation;
  origin?: number[];
  interactive?: boolean;
}) {
  const id = useId();
  const palette = useCubeColors();
  const display = pair ? pairImage(state, pair) : state;
  const paint = (i: number) => palette[faces.indexOf(display[i])] ?? "#414047";
  const speed = useContext(CubeModel) === "speed";
  // Keep the calibrated GAN projection orthographic, including gyro changes.
  const perspective = speed && !front;
  const [[horizontal, vertical], set] = useState([0, 0]);
  // Front is always F. Show the left wall for left slots, never rotate B to the front.
  const yaw =
    horizontal +
    (pair
      ? pair.includes("L")
        ? 0.61
        : -0.61
      : front
        ? 0
        : perspective
          ? 0.615
          : -0.68);
  const pitch =
    vertical +
    (pair ? 0.61 : front ? Math.PI / 12 : perspective ? 0.305 : 0.48);
  const drag = useRef<number[]>([]);
  const [a, b, c, d] = useSyncExternalStore(gyro.subscribe, gyro.read),
    [i, j, k, l] = origin;
  const x = a * l - d * i - b * k + c * j,
    y = b * l - d * j - c * i + a * k,
    z = c * l - d * k - a * j + b * i,
    w = d * l + a * i + b * j + c * k;
  const { sin, cos } = Math;
  function project([h, v, t]: Vec) {
    const X =
      (1 - 2 * (y * y + z * z)) * h +
      2 * (x * y - z * w) * v +
      2 * (x * z + y * w) * t;
    const Y =
      2 * (x * y + z * w) * h +
      (1 - 2 * (x * x + z * z)) * v +
      2 * (y * z - x * w) * t;
    const Z =
      2 * (x * z - y * w) * h +
      2 * (y * z + x * w) * v +
      (1 - 2 * (x * x + y * y)) * t;
    const depth = Z * cos(yaw) - X * sin(yaw);
    return [
      X * cos(yaw) + Z * sin(yaw),
      depth * sin(pitch) - Y * cos(pitch),
      depth * cos(pitch) + Y * sin(pitch),
    ];
  }
  const visibleFaces = normals.map((n, f) => {
    const [nx, ny, nz] = project(n);
    if (nz < (perspective ? 1.5 / distance : 0.001)) return null;
    const [rx, ry, rz] = project(right[f]),
      [dx, dy, dz] = project(down[f]);
    const transform = `matrix(${rx} ${ry} ${dx} ${dy} ${1.5 * nx} ${1.5 * ny}) translate(-1.5 -1.5)`;
    if (speed) {
      function point(u: number, v: number) {
        if (!perspective) return u + " " + v;
        const h = u - 1.5,
          k = v - 1.5;
        const scale = distance / (distance - (1.5 * nz + h * rz + k * dz));
        return (
          ((1.5 * nx + h * rx + k * dx) * scale).toFixed(4) +
          " " +
          ((1.5 * ny + h * ry + k * dy) * scale).toFixed(4)
        );
      }
      return (
        <g key={f} transform={perspective ? undefined : transform}>
          <path
            d={contour(-1, -1, point)}
            fill="#060607"
            stroke="#060607"
            strokeWidth=".054"
            strokeLinejoin="round"
          />
          {Array.from({ length: 9 }, (_, p) => (
            <path
              key={p}
              d={contour(p % 3, Math.floor(p / 3), point)}
              fill={paint(9 * f + p)}
            />
          ))}
        </g>
      );
    }
    return (
      <g key={f} transform={transform}>
        <rect
          width="3"
          height="3"
          rx=".086"
          fill="#191a28"
          stroke="#191a28"
          strokeWidth=".033"
        />
        {Array.from({ length: 9 }, (_, p) => {
          const row = Math.floor(p / 3);
          const shade = paint(9 * f + p);
          return (
            <g
              key={p}
              transform={`translate(${(p % 3) + 0.034} ${row + 0.034})`}
            >
              <rect width=".932" height=".932" rx=".115" fill={shade} />
              <rect
                width=".932"
                height=".932"
                rx=".115"
                fill={`url(#${id})`}
                stroke="white"
                strokeOpacity=".36"
                strokeWidth=".018"
              />
            </g>
          );
        })}
        <rect
          width="3"
          height="3"
          rx=".08"
          opacity={Math.min(0.18, Math.max(0, 0.065 + nx * 0.115 + ny * 0.09))}
          fill="#09063e"
        />
      </g>
    );
  });
  return (
    <svg
      viewBox={perspective ? "-2.45 -2.38 4.9 4.9" : "-2.5 -2.63 5 5.26"}
      data-model={speed ? "speed" : "classic"}
      className={interactive ? "cube" : "cubeImage"}
      aria-label={interactive ? label : undefined}
      aria-hidden={!interactive}
      role={interactive ? "img" : undefined}
      onDoubleClick={interactive ? () => set([0, 0]) : undefined}
      onPointerDown={(e) => {
        if (!interactive) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX, e.clientY, horizontal, vertical];
      }}
      onPointerMove={(e) => {
        if (!interactive || !e.currentTarget.hasPointerCapture(e.pointerId))
          return;
        const [x0, y0, sy, sp] = drag.current;
        set([sy + (e.clientX - x0) / 95, sp + (e.clientY - y0) / 95]);
      }}
    >
      {!speed && (
        <defs>
          <linearGradient id={id} x2="0.35" y2="1">
            <stop stopColor="white" stopOpacity=".24" />
            <stop offset=".6" stopColor="white" stopOpacity=".01" />
            <stop offset="1" stopColor="#371282" stopOpacity=".11" />
          </linearGradient>
        </defs>
      )}
      {visibleFaces}
      {pair && (
        <g data-slot={pair} transform="translate(-2.41 -2.35)">
          {["BL", "BR", "FL", "FR"].map((id, i) => (
            <rect
              key={id}
              x={(i % 2) * 0.34}
              y={Math.floor(i / 2) * 0.34}
              width=".28"
              height=".28"
              rx=".06"
              fill={pair === id ? "var(--accent)" : "#555460"}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

const yellowPalette = (p: string[]) =>
  [...yellowFrame].map((f) => p[faces.indexOf(f)]);
const yellowSpeed = yellowPalette(speedColors),
  yellowClassic = yellowPalette(colors);
export function useCubeColors() {
  const speed = useContext(CubeModel) === "speed";
  return useContext(YellowTop)
    ? speed
      ? yellowSpeed
      : yellowClassic
    : speed
      ? speedColors
      : colors;
}

// Flatten the same sticker outlines used by the interactive projection.
export const outlines = Array.from({ length: 9 }, (_, i) =>
  contour(
    i % 3,
    Math.floor(i / 3),
    (u, v) => u.toFixed(4) + " " + v.toFixed(4),
  ),
);
function sticker(i: number, fill: string, speed: boolean) {
  return speed ? (
    <path key={i} data-sticker="" fill={fill} d={outlines[i]} />
  ) : (
    <rect
      key={i}
      data-sticker=""
      x={(i % 3) + 0.034}
      y={Math.floor(i / 3) + 0.034}
      width=".932"
      height=".932"
      rx=".115"
      fill={fill}
    />
  );
}

export function FaceIcon({ pattern }: { pattern: string }) {
  const speed = useContext(CubeModel) === "speed";
  return (
    <svg viewBox="0 0 3 3" aria-hidden className="glyph">
      {[...pattern].map((bit, i) => (
        <g key={i} opacity={bit === "1" ? 1 : 0.16}>
          {sticker(i, "currentColor", speed)}
        </g>
      ))}
    </svg>
  );
}

export const Diagram = memo(function Diagram({
  task,
  perspective = false,
}: {
  task: Task;
  perspective?: boolean;
}) {
  const palette = useCubeColors();
  const speed = useContext(CubeModel) === "speed";
  const pair = task.family === "F2L" ? task.focus?.slot : undefined;
  if (perspective || pair)
    return (
      <Cube pair={pair} state={task.target} label="" interactive={false} />
    );
  // Cross cases face their base. Keep the four adjacent rows visible for PLL.
  const frame =
    task.focus && task.family !== "F2L"
      ? frames.find((f) => f[0] === task.focus?.base)!
      : faces;
  const state = fromSensor(task.target, frame);
  function paint(index: number) {
    const color = frame[faces.indexOf(state[index])];
    return task.family === "OLL" && color !== "U"
      ? "#515863"
      : palette[faces.indexOf(color)];
  }
  return (
    <svg
      className="caseImage"
      viewBox="-.48 -.48 3.96 3.96"
      width="50"
      data-model={speed ? "speed" : "classic"}
      aria-hidden
    >
      <rect
        x="-.025"
        y="-.025"
        width="3.05"
        height="3.05"
        rx=".088"
        fill={speed ? "#060607" : "#191a28"}
      />
      {outlines.map((_, i) => sticker(i, paint(i), speed))}
      {[18, 36, 45, 9].map((offset, n) => (
        <g
          key={offset}
          transform={`rotate(${n * 90} 1.5 1.5) translate(0 3.05) scale(1 .43)`}
        >
          {[0, 1, 2].map((i) => sticker(i, paint(offset + i), speed))}
        </g>
      ))}
    </svg>
  );
});

// Face order in the engine is URFDLB. On a flat net, U and D touch F
// and B unfolds to the right of R. All 54 indices keep their orientation.
const netOffsets = [
  [1, 0],
  [2, 1],
  [1, 1],
  [1, 2],
  [0, 1],
  [3, 1],
];
export function CubeNet({ state, label }: { state: string; label: string }) {
  const palette = useCubeColors();
  const speed = useContext(CubeModel) === "speed";
  return (
    <svg
      className="cubeNet"
      data-model={speed ? "speed" : "classic"}
      viewBox="0 0 12.6 9.4"
      role="img"
      aria-label={label}
    >
      {netOffsets.map(([x, y], face) => (
        <g
          key={face}
          data-face={faces[face]}
          transform={`translate(${3.2 * x} ${3.2 * y})`}
        >
          <rect
            width="3"
            height="3"
            rx=".085"
            fill={speed ? "#060607" : "#191a28"}
          />
          {outlines.map((_, i) =>
            sticker(
              i,
              palette[faces.indexOf(state[9 * face + i])] ?? "#414047",
              speed,
            ),
          )}
        </g>
      ))}
    </svg>
  );
}
