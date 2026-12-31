import { useId } from "react";
export function Mark() {
  return <span className="mark" aria-hidden />;
}

export function Trace({ times }: { times: number[] }) {
  const gradient = useId();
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
        <linearGradient id={gradient} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon
        points={"2,38 " + points.join(" ") + " 178,38"}
        fill={"url(#" + gradient + ")"}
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
