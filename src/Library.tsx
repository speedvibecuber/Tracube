import { useState, useEffect } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Star,
} from "lucide-react";
import { apply, faces } from "./cube";
import { variantKey, twoLook } from "./variants";
import { VariantPicker } from "./VariantPicker";
import { catalog, type Task, type Personal } from "./catalog";
import { Cube } from "./Cube";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { eligible, time } from "./analysis";
import { format } from "./timer";

const colors = [
  "#f8faff",
  "#ff505c",
  "#37d89e",
  "#ffd729",
  "#ff893c",
  "#5295ff",
];
const strips = [
  [47, 46, 45],
  [9, 10, 11],
  [18, 19, 20],
  [38, 37, 36],
];
function Diagram({ task }: { task: Task }) {
  function tile(index: number, x: number, y: number, w = 10, h = 10) {
    const color = task.target[index];
    return (
      <rect
        key={index}
        x={x}
        y={y}
        rx={1.6}
        width={w}
        height={h}
        fill={
          task.family === "OLL" && color !== "U"
            ? "#4a6078"
            : colors[faces.indexOf(color)]
        }
      />
    );
  }
  return (
    <svg viewBox="0 0 46 46" width="50" aria-hidden>
      {Array.from({ length: 9 }, (_, i) =>
        tile(i, 6 + (i % 3) * 12, 6 + Math.floor(i / 3) * 12),
      )}
      {strips.map((strip, s) =>
        strip.map((n, i) =>
          s % 2 === 0
            ? tile(n, 6 + i * 12, s === 0 ? 0 : 42, 10, 4)
            : tile(n, s === 3 ? 0 : 42, 6 + i * 12, 4, 10),
        ),
      )}
    </svg>
  );
}

export function Library({
  task,
  select,
  start,
  t,
  attempts,
  personal,
}: {
  task: Task;
  select: (task: Task) => void;
  start: () => void;
  t: Translate;
  attempts: Attempt[];
  personal: Personal[];
}) {
  const [step, seek] = useState(0);
  const [playing, play] = useState(false);
  const [speed, rate] = useState(1);
  const end = task.solution.length;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      seek(step + 1);
      if (step + 1 === end || step + 1 === task.split) play(false);
    }, 750 / speed);
    return () => clearTimeout(timer);
  }, [step, end, playing, speed, task.split]);
  const [stars, setStars] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("tracube.favorites") ?? "[]");
      return catalog
        .filter((c) => Array.isArray(ids) && ids.includes(c.id))
        .map((c) => c.id);
    } catch {
      return [];
    }
  });
  const [filter, setFilter] = useState<string>(task.family);
  const list = catalog.filter((c) =>
    filter === "stars" ? stars.includes(c.id) : c.family === filter,
  );
  const choose = (item: Task) => {
    select(task.variant === "two-look" ? twoLook(item.id) : item);
    go(0);
  };
  const favorite = stars.includes(task.id);
  const toggle = () => {
    const next = favorite
      ? stars.filter((id) => id !== task.id)
      : [...stars, task.id];
    if (filter === "stars" && favorite) {
      const other = list.find((c) => c.id !== task.id);
      if (other) choose(other);
    }
    setStars(next);
    localStorage.setItem("tracube.favorites", JSON.stringify(next));
  };
  const results = attempts
    .filter(
      (a) =>
        a.source === "gan" &&
        (a.caseId ?? "PLL T") === task.id &&
        variantKey(a) === variantKey(task) &&
        eligible(a),
    )
    .map(time)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const mid = Math.floor(results.length / 2);
  const median = results.length
    ? (results[mid] + results[Math.floor((results.length - 1) / 2)]) / 2
    : undefined;
  function go(n: number) {
    play(false);
    seek(Math.max(0, Math.min(n, end)));
  }
  const edges = t("Arêtes", "Edges"),
    corners = t("Coins", "Corners");
  const parts = task.family === "OLL" ? [edges, corners] : [corners, edges];
  return (
    <main className="catalog">
      <section className="caseBrowser">
        <h1>{t("Bibliothèque", "Library")}</h1>
        <div className="caseFilters">
          {["PLL", "OLL", "stars"].map((value) => (
            <button
              key={value}
              aria-pressed={value === filter}
              onClick={() => {
                setFilter(value);
                const first = catalog.find((c) =>
                  value === "stars" ? stars.includes(c.id) : c.family === value,
                );
                if (first && value !== filter) choose(first);
              }}
            >
              {value === "stars" ? (
                <>
                  <Star />
                  {t("Favoris", "Favorites")}
                </>
              ) : (
                value
              )}{" "}
              <span>
                {value === "stars"
                  ? stars.length
                  : catalog.filter((c) => c.family === value).length}
              </span>
            </button>
          ))}
        </div>
        <div key={filter} className="diagramGrid">
          {list.map((item) => (
            <button
              aria-label={item.id}
              key={item.id}
              aria-pressed={task.id === item.id}
              onClick={() => choose(item)}
            >
              <Diagram task={item} />
              {item.id}
              {stars.includes(item.id) && <Star />}
            </button>
          ))}
        </div>
        {!list.length && (
          <p>
            {t(
              "Utilisez l’étoile d’un cas pour le retrouver ici.",
              "Star a case to find it here.",
            )}
          </p>
        )}
      </section>
      <section className="caseDetail">
        <h2>
          {task.id}
          <button
            aria-label={t("Favori", "Favorite")}
            aria-pressed={favorite}
            onClick={toggle}
          >
            <Star fill={favorite ? "currentColor" : "none"} />
          </button>
        </h2>
        <VariantPicker
          task={task}
          personal={personal}
          t={t}
          choose={(item) => {
            select(item);
            go(0);
          }}
          pause={() => play(false)}
        />
        <Cube
          key={task.id}
          label={task.id}
          state={apply(task.solution.slice(0, step), task.target)}
        />
        {task.split !== undefined && (
          <div className="lookSteps">
            {parts.map((part, i) => {
              const split = task.split!;
              const skip = i === 0 ? split === 0 : split === end;
              return (
                <button
                  key={part}
                  disabled={skip}
                  aria-pressed={
                    !skip &&
                    (i === 0 ? step < split || split === end : step >= split)
                  }
                  onClick={() => go(i === 0 ? 0 : split)}
                >
                  {i + 1} · {part}
                  {skip ? " · " + t("déjà fait", "skipped") : ""}
                </button>
              );
            })}
          </div>
        )}
        <div className="alg">
          {(task.split && task.split < end ? [0, task.split] : [0]).map(
            (from) => (
              <div
                className="algPart"
                key={from}
                data-muted={
                  task.split !== undefined &&
                  task.split > 0 &&
                  task.split < end &&
                  step < task.split !== (from === 0)
                }
              >
                {task.solution
                  .slice(from, from === 0 && task.split ? task.split : end)
                  .map((move, i) => (
                    <button
                      key={i}
                      className={i + from === step - 1 ? "chosen" : ""}
                      onClick={() => go(i + from + 1)}
                    >
                      {move}
                    </button>
                  ))}
              </div>
            ),
          )}
        </div>
        <div className="caseSteps">
          <button
            aria-label={t("Précédent", "Previous")}
            disabled={!step}
            onClick={() => go(step - 1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label={playing ? t("Pause", "Pause") : t("Lecture", "Play")}
            onClick={() => {
              if (step === end) seek(0);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <input
            aria-label={t("Étape", "Step")}
            type="range"
            min="0"
            max={task.solution.length}
            value={step}
            onChange={(e) => go(+e.target.value)}
          />
          <small>
            {step} / {task.solution.length}
          </small>
          <button
            aria-label={t("Suivant", "Next")}
            disabled={step === task.solution.length}
            onClick={() => go(step + 1)}
          >
            <ChevronRight />
          </button>
          <select
            aria-label={t("Vitesse", "Speed")}
            value={speed}
            onChange={(e) => rate(+e.target.value)}
          >
            {[0.5, 1, 2].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </div>
        <button className="primary" onClick={start}>
          {t("Travailler ce cas", "Practice this case")}
          <ArrowRight />
        </button>
        <small>
          GAN · {results.length} {t("temps", "times")} ·{" "}
          {t("Médiane", "Median")} {median === undefined ? "—" : format(median)}
        </small>
      </section>
    </main>
  );
}
