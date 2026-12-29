import { faces } from "./cube";
import { rings, slots } from "./cfop";
import type { Task } from "./catalog";
import type { Translate } from "./Replay";

export function colorName(face: string, t: Translate) {
  const i = faces.indexOf(face);
  return t(
    ["Blanc", "Rouge", "Vert", "Jaune", "Orange", "Bleu"][i],
    ["White", "Red", "Green", "Yellow", "Orange", "Blue"][i],
  );
}
export function FocusLabel({ task, t }: { task: Task; t: Translate }) {
  if (task.section)
    return (
      <small className="focusLabel">
        {t(
          "Reproduisez la position finale de ce passage du replay.",
          "Recreate the final position of this replay segment.",
        )}
      </small>
    );
  const { base, slot } = task.focus!;
  const color = colorName(base, t);
  return (
    <small className="focusLabel">
      {task.family === "F2L"
        ? t(
            "Insérez la paire " +
              slot +
              " en préservant la croix jaune et les trois autres paires.",
            "Insert the " +
              slot +
              " pair, preserving the yellow cross and the other three pairs.",
          )
        : task.family === "X-Cross"
          ? t("Croix et paire", "Cross and pair") +
            " " +
            slot +
            " · " +
            color +
            " (" +
            base +
            ")"
          : t("Alignez les quatre arêtes", "Align all four edges") +
            " · " +
            color +
            " (" +
            base +
            ")"}
    </small>
  );
}
export function FocusControls({
  task,
  t,
  options,
  choose,
  length,
  setLength,
}: {
  length: number;
  setLength: (n: number) => void;
  task: Task;
  t: Translate;
  options: Task[];
  choose: (item: Task) => void;
}) {
  const pairs = task.family === "F2L";
  const choices = pairs ? slots : rings.map((r) => r.base);
  return (
    <div className="focusControls">
      <span>{pairs ? t("Emplacement", "Slot") : t("Couleur", "Colour")}</span>
      {choices.map((label) => {
        const title = pairs ? label : colorName(label, t);
        return (
          <button
            key={label}
            title={title}
            aria-label={title}
            aria-pressed={
              label === (pairs ? task.focus?.slot : task.focus?.base)
            }
            onClick={() =>
              choose(
                options.find(
                  (item) =>
                    (pairs || !length || item.solution.length === length) &&
                    (pairs ? item.focus?.slot : item.focus?.base) === label,
                )!,
              )
            }
          >
            {pairs ? (
              label
            ) : (
              <i
                style={{
                  background: [
                    "#f8faff",
                    "#ff505c",
                    "#37d89e",
                    "#ffd729",
                    "#ff893c",
                    "#5295ff",
                  ][faces.indexOf(label)],
                }}
              />
            )}
          </button>
        );
      })}
      {!pairs && (
        <select
          aria-label={t("Longueur de la solution", "Solution length")}
          value={length}
          onChange={(e) => {
            const value = +e.target.value;
            setLength(value);
            if (value && task.solution.length !== value)
              choose(
                options.find(
                  (c) =>
                    c.focus?.base === task.focus?.base &&
                    c.solution.length === value,
                )!,
              );
          }}
        >
          <option value="0">{t("Tous", "All")}</option>
          {[3, 5, 7].map((n) => (
            <option key={n} value={n}>
              {n}
              {t(" coups", " moves")}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
