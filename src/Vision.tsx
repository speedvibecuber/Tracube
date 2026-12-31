import { useContext, useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { apply, faces, yellowFrame, scramble, turn } from "./cube";
import { edges, corners } from "./cubies";
import { colorName } from "./Focus";
import { format } from "./timer";
import type { Translate } from "./Replay";

import { useCubeColors, YellowTop } from "./Cube";
const choice = <T,>(set: T[]) => set[Math.floor(Math.random() * set.length)];
const net = [
  [1, 0],
  [2, 1],
  [1, 1],
  [1, 2],
  [0, 1],
  [3, 1],
];
export function makeQuestion(mode: string, length: number) {
  const pool = mode === "edge" ? edges : corners;
  const start = choice(choice(pool));
  const marker = ".".repeat(start) + "*" + ".".repeat(53 - start);
  const moves = scramble().slice(0, length);
  // The first move must turn the piece under study.
  if (turn(marker, moves[0]) === marker) {
    const face = faces[Math.floor(start / 9)];
    if (moves[1]?.[0] === face) moves[1] = faces[(faces.indexOf(face) + 1) % 6];
    moves[0] = face;
  }
  const end = apply(moves, marker).indexOf("*");
  // UFR in a reachable state always has the correct corner handedness.
  const shuffled = apply(scramble());
  const corner = corners[0].map((i) => faces.indexOf(shuffled[i]));
  const hidden = choice([0, 1, 2]);
  const pair = corner[hidden] % 3;
  return { start, moves, end, corner, hidden, answers: [pair, pair + 3] };
}
export function Vision({ t }: { t: Translate }) {
  const colors = useCubeColors();
  const names = useContext(YellowTop) ? yellowFrame : faces;
  const [mode, select] = useState("color");
  const [length, setLength] = useState(3);
  const [q, set] = useState(() => makeQuestion(mode, length));
  const [answer, show] = useState<number>();
  const [score, save] = useState({ tries: 0, wins: 0, ms: 0 });
  const [start, begin] = useState(() => performance.now());
  const [step, seek] = useState(0);
  const color = mode === "color",
    done = answer !== undefined;
  const correct = color ? q.corner[q.hidden] : q.end;
  const samePiece =
    !color &&
    done &&
    (mode === "edge" ? edges : corners).some(
      (p) => p.includes(answer) && p.includes(q.end),
    );
  const shown = color
    ? 0
    : apply(
        q.moves.slice(0, step),
        ".".repeat(q.start) + "*" + ".".repeat(53 - q.start),
      ).indexOf("*");
  function respond(i: number) {
    if (done) return;
    show(i);
    seek(length);
    save({
      tries: score.tries + 1,
      wins: score.wins + Number(i === correct),
      ms: score.ms + performance.now() - start,
    });
  }
  function next(value = mode, n = length) {
    if (value !== mode || length !== n) save({ tries: 0, wins: 0, ms: 0 });
    select(value);
    setLength(n);
    set(makeQuestion(value, n));
    seek(0);
    show(undefined);
    begin(performance.now());
  }
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return;
      if (color && !done && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        respond(q.answers[Number(e.key === "ArrowRight")]);
      }
      if (done && e.code === "Space") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  const label = (i: number) => faces[Math.floor(i / 9)] + (1 + (i % 9));
  return (
    <section className="vision">
      <div className="visionTabs">
        {["color", "edge", "corner"].map((item, i) => (
          <button
            key={item}
            aria-pressed={mode === item}
            onClick={() => next(item)}
          >
            {t(
              ["Couleur cachée", "Arête", "Coin"][i],
              ["Hidden colour", "Edge", "Corner"][i],
            )}
          </button>
        ))}
      </div>
      {color ? (
        <>
          <small>
            {t(
              "Quelle couleur complète ce coin ?",
              "Which colour completes the corner?",
            )}
          </small>
          <svg
            className="visionCorner"
            viewBox="0 0 174 200"
            role="img"
            aria-label={q.corner
              .map((c, i) =>
                !done && i === q.hidden ? "?" : colorName(names[c], t),
              )
              .join(" · ")}
          >
            {[
              "87,4 169,51 87,98 5,51",
              "171,55 171,149 89,196 89,102",
              "3,55 85,102 85,196 3,149",
            ].map((points, i) => (
              <polygon
                key={i}
                points={points}
                fill={i === q.hidden && !done ? "#465159" : colors[q.corner[i]]}
                stroke="var(--base)"
                strokeWidth={4}
                strokeLinejoin="round"
              />
            ))}
            {!done && (
              <text
                x={[87, 130, 44][q.hidden]}
                y={[62, 135, 135][q.hidden]}
                textAnchor="middle"
                fill="white"
                fontSize="30"
              >
                ?
              </text>
            )}
          </svg>
          <div className="visionAnswers">
            {q.answers.map((c, i) => (
              <button key={c} disabled={done} onClick={() => respond(c)}>
                <kbd>{i ? "→" : "←"}</kbd>
                <i style={{ background: colors[c] }} />
                {colorName(names[c], t)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <label>
            {t("Longueur", "Length")}
            <select
              value={length}
              onChange={(e) => next(mode, +e.target.value)}
            >
              {[1, 2, 3, 5, 7].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <small>
            {t("Où arrive la pastille ?", "Where does the dot end up?")}
          </small>
          <code>{q.moves.join(" ")}</code>
          <div className="visionNet">
            {net.map(([x, y], f) => (
              <div key={f} style={{ gridColumn: x + 1, gridRow: y + 1 }}>
                {Array.from({ length: 9 }, (_, i) => {
                  const index = f * 9 + i;
                  const active =
                    mode === "edge" ? i % 2 === 1 : i !== 4 && i % 2 === 0;
                  return (
                    <button
                      key={i}
                      title={label(index)}
                      aria-label={label(index)}
                      data-mark={
                        shown === index
                          ? "dot"
                          : done && answer === index
                            ? "error"
                            : undefined
                      }
                      disabled={done || !active}
                      onClick={() => respond(index)}
                    >
                      {i === 4
                        ? faces[f]
                        : shown === index
                          ? "●"
                          : answer === index
                            ? "×"
                            : ""}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {done && (
            <label>
              {t("Revoir", "Replay")}
              <input
                type="range"
                min={0}
                max={length}
                value={step}
                onChange={(e) => seek(+e.target.value)}
              />
              {step}/{length}
            </label>
          )}
        </>
      )}
      {done && (
        <>
          <b role="status">
            {answer === correct
              ? t("Correct", "Correct")
              : samePiece
                ? t("Bonne pièce, autre face", "Right piece, wrong face")
                : t("Réponse", "Answer")}{" "}
            · {color ? colorName(names[correct], t) : label(correct)}
          </b>
          <button className="primary" onClick={() => next()}>
            {t("Suivant", "Next")}
            <ChevronRight />
          </button>
        </>
      )}
      <small>
        {score.wins} / {score.tries} {t("réussis", "correct")}
        {score.tries > 0 && " · Ø " + format(score.ms / score.tries) + " s"}
      </small>
    </section>
  );
}
