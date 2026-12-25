import { memo, useLayoutEffect, useRef } from "react";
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

function swell(h: number, phase: number) {
  const wave = (offset: number) => Math.sin(phase - offset - 1.6 * h);
  return `M -25 ${365 + h * 498 + 56 * wave(0)}
 C ${235 + 54 * wave(0.35)} ${363 + h * 98 + 65 * wave(0.9)}, 252 ${778 - h * 48 + 48 * wave(1.8)}, ${583 + 66 * wave(2.4)} ${753 + h * 92 + 22 * wave(2.9)}
 S ${902 + 60 * wave(3.2)} ${625 + h * 300 + 43 * wave(3.8)}, ${1175 + 48 * wave(4.1)} ${628 + h * 49 + 55 * wave(4.7)}
 S 1466 ${320 + h * 480 + 54 * wave(5.5)}, 1550 ${312 + h * 498 + 61 * wave(6)}`;
}

function undertow(i: number, phase: number) {
  const wave = (offset: number) => Math.sin(phase + offset + i * 0.075);
  return `M-12 ${460 + i * 14 + 45 * wave(0)}
 Q220 ${851 - i * 12 + 63 * wave(1)} 489 ${800 + i * 5 + 27 * wave(2)}
 T1050 ${785 + i * 3 + 33 * wave(3)} Q1388 ${782 - i * 11 + 59 * wave(4)} 1512 ${450 + i * 15 + 54 * wave(5)}`;
}

// Two currents travel in opposite directions, with a slight delay between strands.
const strands = [
  ...Array.from({ length: 64 }, (_, i) => {
    const h = i / 63;
    return {
      opacity: 0.09 + 0.28 * Math.pow(1 - h, 2),
      shape: (seconds: number) => swell(h, (seconds * Math.PI) / 6),
    };
  }),
  ...Array.from({ length: 26 }, (_, i) => ({
    opacity: 0.11,
    shape: (seconds: number) => undertow(i, (seconds * Math.PI) / 9),
  })),
];

const Ribbons = memo(function Ribbons() {
  return (
    <g mask="url(#f)" fill="none" stroke="url(#tide)" strokeWidth=".87">
      {strands.map(({ opacity, shape }, i) => (
        <path key={i} opacity={opacity} d={shape(0)} />
      ))}
    </g>
  );
});

export const Waves = memo(function Waves({ paused }: { paused: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const elapsed = useRef(0);
  useLayoutEffect(() => {
    if (paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const paths = ref.current!.querySelectorAll("path");
    let frame: number;
    let last: number;

    // Keep the decorative loop outside React and limit SVG painting to 30 fps.
    function draw(now: number) {
      if (now - last >= 1000 / 30 - 1) {
        elapsed.current = (elapsed.current + (now - last) / 1000) % 36;
        last = now;
        paths.forEach((path, i) =>
          path.setAttribute("d", strands[i].shape(elapsed.current)),
        );
      }
      frame = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (reduced.matches || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
    sync();
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [paused]);

  return (
    <svg
      ref={ref}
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
      <Ribbons />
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
