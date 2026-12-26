import { useId, useState, useRef, useSyncExternalStore } from "react";
import { down, faces, normals, right, type Vec } from "./cube";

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
  front = false,
  gyro = still,
  origin = identity,
}: {
  state: string;
  label: string;
  front?: boolean;
  gyro?: Orientation;
  origin?: number[];
}) {
  const id = useId();
  const [[yaw, pitch], set] = useState(
    front ? [0, Math.PI / 12] : [-0.68, 0.48],
  );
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
    if (nz < 0.001) return null;
    const [rx, ry] = project(right[f]),
      [dx, dy] = project(down[f]);
    return (
      <g
        key={f}
        transform={`matrix(${rx} ${ry} ${dx} ${dy} ${1.5 * nx} ${1.5 * ny}) translate(-1.5 -1.5)`}
      >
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
          const shade = colors[faces.indexOf(state[9 * f + p])];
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
      viewBox="-2.5 -2.63 5 5.26"
      className="cube"
      aria-label={label}
      role="img"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = [e.clientX, e.clientY, yaw, pitch];
      }}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const [x0, y0, sy, sp] = drag.current;
        set([sy + (e.clientX - x0) / 95, sp + (e.clientY - y0) / 95]);
      }}
    >
      <defs>
        <linearGradient id={id} x2="0.35" y2="1">
          <stop stopColor="white" stopOpacity=".24" />
          <stop offset=".6" stopColor="white" stopOpacity=".01" />
          <stop offset="1" stopColor="#371282" stopOpacity=".11" />
        </linearGradient>
      </defs>
      {visibleFaces}
    </svg>
  );
}
