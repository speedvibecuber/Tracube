import { useMemo, type CSSProperties } from "react";
import type { Attempt } from "./training";
import { breakDown } from "./splits";
import { format } from "./timer";
import { replayTimes } from "./timing";
import type { Translate } from "./Replay";

const colors = [
  "#bc9aff",
  "#8c82ec",
  "#747ad4",
  "#65a4e6",
  "#66b8d2",
  "#50caba",
  "#85dbad",
  "#f4bd87",
];
export function Timeline({
  attempt: a,
  t,
  pos,
  seek,
  base,
  open,
}: {
  attempt: Attempt;
  t: Translate;
  pos?: number;
  seek?: (n: number) => void;
  base?: string;
  open?: (n: number) => void;
}) {
  const report = useMemo(() => breakDown(a, base), [a, base]);
  const offsets = useMemo(() => [0, ...replayTimes(a)], [a]);
  const segments = report?.splits.filter((s) => s.count) ?? [
    {
      name: a.caseId || t("Temps", "Time"),
      start: 0,
      end: a.moves.length,
      ms: a.ms,
      count: a.moves.length,
      caseId: undefined,
    },
  ];
  const display = report?.measured && a.ms > 0;
  const ratio = (n: number) =>
    display ? offsets[n] / a.ms : n / Math.max(a.moves.length, 1);
  return (
    <div className="timeline">
      <div className="track">
        {segments.map((s, i) => (
          <i
            key={s.name}
            style={{
              flex: Math.max(0.012, ratio(s.end) - ratio(s.start)),
              background: colors[i % colors.length],
            }}
          />
        ))}
        {seek && pos !== undefined && (
          <input
            aria-label={t("Curseur", "Seek")}
            type="range"
            min={0}
            max={a.moves.length}
            value={pos}
            onChange={(e) => seek(+e.target.value)}
          />
        )}
      </div>
      <div className="segments">
        {segments.map((s, i) => (
          <button
            key={s.name}
            onClick={() => (seek ? seek(s.start) : open?.(s.start))}
            aria-current={
              pos !== undefined &&
              pos >= s.start &&
              (pos < s.end ||
                (pos === a.moves.length && i === segments.length - 1))
            }
            style={{ "--phase": colors[i % colors.length] } as CSSProperties}
          >
            <span>{s.caseId ?? s.name}</span>
            <b>{report && !display ? "—" : format(s.ms)}</b>
            {seek && (
              <small>
                {a.moves.slice(s.start, s.end).map((m, k) => (
                  <span
                    key={k}
                    className={pos === s.start + k + 1 ? "now" : ""}
                  >
                    {m.move}{" "}
                  </span>
                ))}
              </small>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
