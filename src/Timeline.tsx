import {
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type RefObject,
} from "react";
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
  cursor,
}: {
  attempt: Attempt;
  t: Translate;
  pos?: number;
  seek?: (n: number) => void;
  base?: string;
  open?: (n: number) => void;
  cursor?: RefObject<HTMLDivElement | null>;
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
  const dragging = useRef(false);
  const sequence = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = sequence.current;
    if (!list || pos === undefined) return;
    // Follow the highlighted turn without scrolling the cube out of view.
    if (!pos) {
      list.scrollTop = 0;
      return;
    }
    const row = list.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row) return;
    const target =
      row.offsetHeight <= list.clientHeight
        ? row
        : (row.querySelector<HTMLElement>(".now") ?? row);
    const top = target.offsetTop;
    const bottom = top + Math.min(target.offsetHeight, list.clientHeight);
    if (top < list.scrollTop || bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = Math.max(
        0,
        top - (list.clientHeight - (bottom - top)) / 2,
      );
  }, [pos, base]);
  const inverseRatio = (percent: number) => {
    if (!display) return Math.round(percent * a.moves.length);
    if (percent <= 0) return 0;
    let low = 1,
      high = a.moves.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (offsets[mid] < percent * a.ms) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  function drag(e: React.PointerEvent<HTMLInputElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    const percent = Math.max(
      0,
      Math.min(1, (e.clientX - bounds.left) / bounds.width),
    );
    seek?.(inverseRatio(percent));
  }

  const ratio = (n: number) =>
    display ? offsets[n] / a.ms : n / Math.max(a.moves.length, 1);
  return (
    <div className="timeline">
      <div
        className="track"
        ref={cursor}
        data-playhead={pos !== undefined}
        style={{ "--at": 100 * ratio(pos ?? 0) + "%" } as CSSProperties}
      >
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
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.focus({ preventScroll: true });
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              drag(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) drag(e);
            }}
            onLostPointerCapture={() => (dragging.current = false)}
            onChange={(e) => {
              if (!dragging.current) seek(+e.target.value);
            }}
          />
        )}
      </div>
      <div className="segments" ref={sequence}>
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
