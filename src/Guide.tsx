import { Sequence } from "./Triggers";
import type { Trigger } from "./triggers";
import type { Drill } from "./training";
import type { Translate } from "./Replay";
import { RotateCcw } from "lucide-react";

export function Guide({
  drill: d,
  rules,
  t,
  retry,
}: {
  drill: Drill;
  rules: Trigger[];
  t: Translate;
  retry: () => void;
}) {
  if (d.plan?.status === "failed")
    return (
      <button className="border" onClick={retry}>
        <RotateCcw />
        {t("Recalculer le trajet", "Retry route")}
      </button>
    );
  if (d.plan)
    return (
      <div className="guideSpace">
        <div className="alg routePending">
          {(d.guidePath ?? d.task.scramble).join(" ")}
        </div>
        <small role="status" className="correctionText">
          {d.feedback === "direction"
            ? t("Sens inversé", "Wrong direction")
            : d.feedback === "face"
              ? t("Mauvaise face", "Wrong face")
              : t("Calcul du trajet…", "Finding a route…")}
        </small>
      </div>
    );
  if (d.readyAt !== undefined)
    return (
      <div className="alg">
        {d.task.solution
          .map((m, i) => (i && i === d.task.split ? "· " + m : m))
          .join(" ")}
      </div>
    );
  const moves = d.route;
  const path = d.guidePath ?? d.task.scramble;
  // A half turn may be transmitted as either pair of quarter turns.
  let suffix = 0;
  while (
    suffix < moves.length &&
    suffix < path.length &&
    moves.at(-1 - suffix) === path.at(-1 - suffix)
  )
    suffix++;
  const done = path.length - suffix;
  const half =
    done > 0 &&
    path[done - 1].endsWith("2") &&
    moves.length > suffix &&
    moves[0][0] === path[done - 1][0];
  const prefix = path.slice(0, done - Number(half));
  const recovery = moves.length > suffix && !half;
  const full = half ? path : [...prefix, ...moves];
  return (
    <div className="guideSpace">
      <div
        className={"alg guided" + (d.feedback ? " correction" : "")}
        data-recovery={recovery}
        data-half={half}
      >
        <Sequence
          moves={full}
          rules={rules}
          guide
          render={(m, i) =>
            i < prefix.length ? (
              <span className="doneMove">{m}</span>
            ) : i === prefix.length ? (
              <strong>{m}</strong>
            ) : (
              <span>{m}</span>
            )
          }
        />
      </div>
      {d.feedback && (
        <small className="correctionText" role="status">
          {d.feedback === "face"
            ? t("Mauvaise face", "Wrong face")
            : t("Sens inversé", "Wrong direction")}
        </small>
      )}
    </div>
  );
}
