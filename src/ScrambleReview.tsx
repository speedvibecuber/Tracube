import { useState } from "react";
import { CubeNet } from "./Cube";
import { PuzzleView } from "./Session";
import { Sequence } from "./Triggers";
import { apply, validMove } from "./cube";
import { localCube, type EventID } from "./events";
import type { Trigger } from "./triggers";
import type { Translate } from "./Replay";

// Keyboard and typed entries have a scramble, but no recorded solution.
export function ScrambleReview({
  moves,
  event,
  rules,
  t,
}: {
  moves: string[];
  event: EventID;
  rules: Trigger[];
  t: Translate;
}) {
  const [step, seek] = useState(moves.length);
  if (!moves.length) return null;
  if (localCube(event) && !moves.every(validMove))
    return (
      <p className="alg">
        <Sequence moves={moves} rules={rules} />
      </p>
    );
  const prefix = moves.slice(0, step);
  return (
    <section
      className="scrambleReview"
      aria-label={t("Mélange enregistré", "Recorded scramble")}
    >
      {localCube(event) ? (
        <CubeNet
          state={apply(prefix)}
          label={t("Mélange à plat", "Scramble net")}
        />
      ) : (
        <PuzzleView event={event} net alg={prefix.join(" ")} t={t} />
      )}
      <div>
        <div className="row">
          <strong>{t("Mélange", "Scramble")}</strong>
          <span>
            {step} / {moves.length}
          </span>
        </div>
        <p className="alg moveTrack">
          <Sequence
            moves={moves}
            rules={rules}
            render={(move, i) => (
              <button
                title={t("Voir le coup ", "View move ") + (i + 1)}
                aria-pressed={i + 1 === step}
                data-future={i + 1 > step}
                onClick={() => seek(i + 1)}
              >
                {move}
              </button>
            )}
          />
        </p>
        <input
          type="range"
          min="0"
          max={moves.length}
          value={step}
          onChange={(e) => seek(+e.target.value)}
          aria-label={t("Étape du mélange", "Scramble step")}
        />
      </div>
    </section>
  );
}
