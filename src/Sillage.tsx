import { memo } from "react";
export function Mark() {
  return (
    <svg viewBox="0 0 42 46" fill="currentColor" className="mark" aria-hidden>
      <path d="M2 11 21 1l19 10-7 4L21 8.6 9 15zM2 15.2 18.9 24v20.3l-6.8-3.6V27.9L2 22.5zm38 0v7.3L29.9 28v12.7l-6.8 3.6V24z" />
      <path
        opacity=".6"
        d="M2 27.1v7.5l6.3 3.5v-7.5zm38 0v7.5l-6.3 3.5v-7.5zM14 17l7-3.8 7 3.8-7 3.7z"
      />
    </svg>
  );
}
export const Waves = memo(function Waves() {
  return (
    <svg
      className="waves"
      viewBox="0 0 1500 900"
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="tide">
          <stop stopColor="#629dff" />
          <stop offset=".23" stopColor="#5576f4" />
          <stop offset=".54" stopColor="#2f677b" />
          <stop offset=".81" stopColor="#34b0cd" />
          <stop offset="1" stopColor="#6ef3ce" />
        </linearGradient>
        <linearGradient id="fade" x2="0" y2="1">
          <stop stopColor="#000" />
          <stop offset=".19" stopColor="#fff" />
          <stop offset=".75" stopColor="white" />
          <stop offset="1" stopColor="#111" />
        </linearGradient>
        <mask id="f">
          <rect width="1500" height="900" fill="url(#fade)" />
        </mask>
      </defs>
      <g mask="url(#f)" fill="none" stroke="url(#tide)">
        {Array.from({ length: 64 }, (_, i) => {
          const h = i / 63;
          return (
            <path
              key={i}
              opacity={0.09 + 0.28 * Math.pow(1 - h, 2)}
              strokeWidth=".87"
              d={`M -25 ${365 + h * 498} C 235 ${363 + h * 98}, 252 ${778 - h * 48}, 583 ${753 + h * 92} S 902 ${625 + h * 300}, 1175 ${628 + h * 49} S 1466 ${320 + h * 480}, 1550 ${312 + h * 498}`}
            />
          );
        })}
        {Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            opacity=".11"
            strokeWidth=".85"
            d={`M-12 ${460 + i * 14} Q220 ${851 - i * 12} 489 ${800 + i * 5} T1050 ${785 + i * 3} Q1388 ${782 - i * 11} 1512 ${450 + i * 15}`}
          />
        ))}
      </g>
      {Array.from({ length: 160 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 137.39) ** 1.17 % 1500}
          cy={(i * 51.15) ** 1.73 % 900}
          r={i % 8 === 0 ? 1.55 : 0.75}
          fill={i % 2 ? "#96c7ff" : "#8cffe5"}
          opacity={0.08 + (i % 7) * 0.055}
        />
      ))}
    </svg>
  );
});
export function Trace({ times }: { times: number[] }) {
  const data = times.slice(0, 20).reverse(),
    top = Math.max(...data),
    bottom = Math.min(...data);
  const points = data.map((n, i) => [
    2 + (176 * i) / (data.length - 1 || 1),
    3 + (29 * (n - bottom)) / (top - bottom || 1),
  ]);
  return (
    <svg viewBox="0 0 182 38" className="spark" aria-hidden>
      <defs>
        <linearGradient id="stroke" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={"2,38 " + points.join(" ") + " 178,38"}
        fill="url(#stroke)"
      />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle
        cx={points.at(-1)?.[0]}
        cy={points.at(-1)?.[1]}
        r="2.8"
        fill="currentColor"
      />
    </svg>
  );
}
