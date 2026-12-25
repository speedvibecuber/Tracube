import { useId, useState, useRef } from "react";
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
export function Cube({
  state,
  label,
  gyro = identity,
  origin = identity,
  art = false,
}: {
  state: string;
  label: string;
  gyro?: number[];
  origin?: number[];
  art?: boolean;
}) {
  const id = useId();
  const [[yaw, pitch], set] = useState(art ? [-0.71, 0.56] : [-0.68, 0.48]);
  const drag = useRef<number[]>([]);
  const [a, b, c, d] = gyro,
    [i, j, k, l] = origin;
  const x = a * l - d * i - b * k + c * j,
    y = b * l - d * j - c * i + a * k,
    z = c * l - d * k - a * j + b * i,
    w = d * l + a * i + b * j + c * k;
  const { sin, cos } = Math;
  function project([u, v, s]: Vec, twist = 0) {
    const h = u * cos(twist) + s * sin(twist),
      t = s * cos(twist) - u * sin(twist);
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
  const parts = (upper: boolean) => {
    const angle = upper ? 0.34 : 0;
    return normals.map((n, f) => {
      const [nx, ny, nz] = project(n, angle);
      if (nz < 0.001 || (art && (upper ? f === 3 : f === 0))) return null;
      const [rx, ry] = project(right[f], angle),
        [dx, dy] = project(down[f], angle);
      const start = art && !upper && f !== 3 ? 1 : 0,
        end = upper && f !== 0 ? 1 : 3;
      const gap = upper ? -0.18 : 0;
      return (
        <g
          key={f}
          transform={`matrix(${rx} ${ry} ${dx} ${dy} ${1.5 * nx} ${1.5 * ny + gap}) translate(-1.5 -1.5)`}
        >
          <rect
            y={start}
            width="3"
            height={end - start}
            rx=".086"
            fill={art ? "#8360e4" : "#191a28"}
            stroke={art ? "#9476ee" : "#191a28"}
            strokeWidth=".033"
          />
          {Array.from({ length: 9 }, (_, p) => {
            const row = Math.floor(p / 3);
            if (row < start || row >= end) return null;
            const shade = art
              ? f === 0
                ? [0, 1, 2, 4, 7].includes(p)
                  ? "#7953f6"
                  : "#f5f2ff"
                : f === 2
                  ? upper
                    ? "#c9b8ff"
                    : "#e5ddff"
                  : upper
                    ? "#8f70fd"
                    : "#ae96ff"
              : colors[faces.indexOf(state[9 * f + p])];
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
            y={start}
            width="3"
            height={end - start}
            rx=".08"
            opacity={
              art
                ? 0
                : Math.min(0.18, Math.max(0, 0.065 + nx * 0.115 + ny * 0.09))
            }
            fill="#09063e"
          />
        </g>
      );
    });
  };
  return (
    <svg
      viewBox="-2.5 -2.63 5 5.26"
      className={art ? "art" : "cube"}
      aria-label={label}
      role="img"
      onPointerDown={(e) => {
        if (art) return;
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
      {parts(false)}
      {art && parts(true)}
    </svg>
  );
}
