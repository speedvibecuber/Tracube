import { Check } from "lucide-react";
import { calibrationSteps, type Calibration } from "./calibration";
import type { Translate } from "./Replay";

export function CalibrationGuide({
  calibration,
  skip,
  t,
}: {
  calibration: Calibration;
  skip: () => void;
  t: Translate;
}) {
  const { step, next } = calibration;
  const labels: Record<string, string> = {
    U: t("dessus", "top"),
    F: t("avant", "front"),
    R: t("droite", "right"),
    D: t("dessous", "bottom"),
    L: t("gauche", "left"),
    B: t("arrière", "back"),
  };
  return (
    <>
      <b>
        {t("Calibrage des faces", "Face calibration")} · {step + 1} /{" "}
        {calibrationSteps.length}
      </b>
      <div className="faceSteps" aria-hidden>
        {calibrationSteps
          .filter((_, i) => i % 2 === 0)
          .map((face, i) => (
            <span
              key={face}
              className={Math.floor(step / 2) === i ? "current" : ""}
            >
              {step >= 2 * i + 2 ? <Check /> : face}
            </span>
          ))}
      </div>
      <div aria-live="polite">
        <div className="faceTurn">{next}</div>
        <p>
          {labels[next[0]]} ·{" "}
          {step % 2
            ? t("annulez le tour précédent", "undo the last turn")
            : t(
                "un quart de tour dans le sens horaire",
                "quarter turn clockwise looking at that face",
              )}
        </p>
      </div>
      <small>
        {t(
          "Vert face à vous, blanc légèrement visible au-dessus.",
          "Green facing you, with a little white visible on top.",
        )}
      </small>
      <div className="calibrationAction">
        {step === 0 ? (
          <button className="border" onClick={skip}>
            {t("Utiliser le repère standard", "Use standard orientation")}
          </button>
        ) : (
          <small>
            {t("Dernier tour", "Last move")} · {calibrationSteps[step - 1]}
          </small>
        )}
      </div>
    </>
  );
}
