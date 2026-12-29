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
  if (d.plan?.status === "waiting")
    return <div className="guideSpace" aria-hidden />;
  if (d.plan?.status === "failed")
    return (
      <button className="border" onClick={retry}>
        <RotateCcw />
        {t("Recalculer le trajet", "Retry route")}
      </button>
    );
  if (d.plan)
    return (
      <small className="guideSpace" role="status">
        {t("Calcul du trajet…", "Finding a route…")}
      </small>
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
  return (
    <div className="guideSpace">
      <div
        className={"alg guided" + (d.feedback ? " correction" : "")}
        key={moves.join(" ")}
      >
        <Sequence
          moves={moves}
          rules={rules}
          guide
          render={(m, i) => (i === 0 ? <strong>{m}</strong> : m)}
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
