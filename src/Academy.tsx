import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ArrowRight,
  Check,
  X,
  Eye,
  ArrowLeft,
  Timer,
  History,
  Folder,
  FolderOpen,
} from "lucide-react";
import { Cube, CubeNet, Diagram, FaceIcon } from "./Cube";
import { LiveCube } from "./LiveCube";
import { pairImage } from "./cfop";
import { findCase, type Task } from "./catalog";
import { caseName } from "./custom";
import { PuzzleView } from "./Session";
import type { Translate } from "./Replay";
import {
  groups,
  sections,
  labels,
  question,
  checkAnswer,
  type Workout,
} from "./workouts";
import { apply, inverse } from "./cube";
import { format } from "./timer";
import "./academy.css";

const predictionCases: Partial<Record<Workout, string>> = {
  predictPLL: "PLL T",
  predictOLL: "OLL 27",
  cp: "PLL Y",
  eo: "OLL 45",
};
const symbols = [
  "111111111",
  "010111010",
  "101010101",
  "010101010",
  "111111111",
  "010111010",
  "000001001",
  "010111010",
  "111111111",
  "010101010",
  "101010101",
  "101000101",
  "111010101",
  "100110101",
  "010111011",
  "111111111",
  "000011011",
  "010111010",
  "110011001",
  "010111010",
  "010111011",
  "010111111",
  "101000101",
  "010101010",
];
function Glyph({ mode }: { mode: Workout }) {
  const pattern = symbols[groups.flat().indexOf(mode)];
  return (
    <FaceIcon
      pattern={pattern ?? (mode.startsWith("oll") ? "010111010" : "101010101")}
    />
  );
}
type Result = { mode: Workout; ok: boolean; ms: number; date: number };
function results(): Result[] {
  try {
    const saved = JSON.parse(localStorage.getItem("tracube.workouts") ?? "[]");
    return Array.isArray(saved)
      ? saved.filter(
          (r) =>
            r &&
            groups.flat().includes(r.mode) &&
            Number.isFinite(r.ms) &&
            Number.isFinite(r.date),
        )
      : [];
  } catch {
    return [];
  }
}
const methods = {
  CFOP: groups
    .flat()
    .filter((id) => !["eg", "zbll", "zbls", "edges", "corners"].includes(id)),
  ZB: ["eo", "cp", "zbls", "zbll", "coll"],
  "2×2": ["eg"],
  BLD: ["corners", "edges"],
} satisfies Record<string, Workout[]>;
type Method = keyof typeof methods;
const methodsList = Object.keys(methods) as Method[];

function Practice({
  preferred,
  example,
  mode,
  t,
  close,
}: {
  preferred: Task[];
  example?: ReturnType<typeof question>;
  mode: Workout;
  t: Translate;
  close: () => void;
}) {
  const [q, set] = useState(() => example ?? question(mode, t, preferred));
  const slot = mode === "pair" ? findCase(q.name).focus?.slot : undefined;
  const [raw, type] = useState("");
  const [error, warn] = useState(false);
  const [answer, show] = useState<{ ok: boolean; value: string; ms: number }>();
  const [step, seek] = useState<number>();
  const [start, begin] = useState(() => performance.now());
  const [now, tick] = useState(start);
  const [stats, update] = useState<Result[]>([]);
  const [limit, goal] = useState(0);
  const [beginning, reset] = useState(start);
  const [archive, read] = useState(results);
  const input = useRef<HTMLInputElement>(null);
  const section = groups.findIndex((ids) => ids.some((x) => x === mode));
  const remaining =
    limit >= 60 ? Math.max(0, beginning + limit * 1000 - now) : Infinity;
  const finished = remaining === 0 || (limit === 5 && stats.length >= 5);
  const inspecting = mode === "inspection";
  const hidden = inspecting && now - start >= 15000 && !answer;
  const solutions = answer ? (step ?? q.solution.length) : 0;
  const position = apply(q.solution.slice(0, solutions), q.initial);
  const wins = stats.filter((r) => r.ok);
  const same = archive.filter((r) => r.mode === mode);
  const best = same.reduce((a, b) => (b.ok ? Math.min(a, b.ms) : a), Infinity);
  function next() {
    const item = question(mode, t, preferred);
    set(item);
    show(undefined);
    seek(undefined);
    type("");
    warn(false);
    const time = performance.now();
    begin(time);
    tick(time);
  }
  function restart(n: number) {
    update([]);
    goal(n);
    reset(performance.now());
    next();
  }
  function respond(value: string, ok: boolean) {
    if (answer || finished) return;
    const time = performance.now();
    if (limit >= 60 && time - beginning >= limit * 1000) {
      tick(time);
      return;
    }
    const ms = Math.round(time - start);
    const result = { mode, ok, ms, date: Date.now() };
    show({ ok, value, ms });
    update([...stats, result]);
    warn(false);
    const updated = [result, ...archive].slice(0, 3000);
    read(updated);
    try {
      localStorage.setItem("tracube.workouts", JSON.stringify(updated));
    } catch {
      /* Session still works without local storage. */
    }
  }
  useEffect(() => {
    if (finished || (!inspecting && limit < 60)) return;
    const id = setInterval(() => tick(performance.now()), 200);
    return () => clearInterval(id);
  }, [finished, inspecting, limit]);
  useEffect(() => {
    if (!answer && mode !== "inspection")
      input.current?.focus({ preventScroll: true });
  }, [q, answer, mode]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key === "Escape") {
        close();
        return;
      }
      if ((e.target as Element)?.closest("input,select,button:focus-visible"))
        return;
      if (answer && !finished && (e.key === "Enter" || e.code === "Space")) {
        e.preventDefault();
        next();
      } else if (!answer && q.options) {
        const value =
          q.options.length === 24
            ? e.key.toUpperCase()
            : q.options[Number(e.key) - 1];
        if (q.options.includes(value)) {
          e.preventDefault();
          respond(value, value === q.answer);
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const category = sections(t)[section];
  const title = labels(t)[mode];
  return (
    <main className="sub practice">
      <div className="practiceTop">
        <button onClick={close}>
          <ArrowLeft />
          {t("Entraînement", "Training")}
        </button>
        <select
          aria-label={t("Défi", "Challenge")}
          value={limit}
          onChange={(e) => restart(+e.target.value)}
        >
          <option value={0}>{t("Libre", "Free")}</option>
          <option value={5}>{t("5 essais", "5 attempts")}</option>
          {[60, 180, 300].map((n) => (
            <option key={n} value={n}>
              {n / 60} min
            </option>
          ))}
        </select>
      </div>
      <div className="practiceTitle">
        <Glyph mode={mode} />
        <h1>
          {category} · {title}
        </h1>
      </div>
      <div className="practiceStats">
        <span>
          {wins.length} / {stats.length} {t("réussis", "correct")}
        </span>
        {limit >= 60 && (
          <span>
            <Timer />
            {Math.ceil(remaining / 1000)} s
          </span>
        )}
        {inspecting && !answer && (
          <span>
            {t("Inspection", "Inspection")}{" "}
            {Math.max(0, 15 - Math.floor((now - start) / 1000))} s
          </span>
        )}
        {isFinite(best) && (
          <span>
            {t("Record", "Best")} {format(best)}
          </span>
        )}
      </div>
      {finished && (
        <div className="summary">
          <h2>{t("Défi terminé", "Challenge finished")}</h2>
          <p>
            {wins.length} / {stats.length}
            {wins.length
              ? " · " +
                t("Moyenne", "Mean") +
                " " +
                format(wins.reduce((s, r) => s + r.ms, 0) / wins.length)
              : ""}
          </p>
          <button onClick={() => restart(limit)}>
            <RotateCcw />
            {t("Recommencer", "Restart")}
          </button>
        </div>
      )}
      {(!finished || answer) && (
        <>
          <div className="stageView">
            {hidden ? (
              <Eye />
            ) : mode === "eg" ? (
              <PuzzleView
                t={t}
                event="222"
                net={false}
                alg={
                  "z2 " +
                  inverse(q.solution)
                    .concat(q.solution.slice(0, solutions))
                    .join(" ")
                }
              />
            ) : (
              <>
                <LiveCube
                  className="cube film"
                  duration={135}
                  pair={slot}
                  key={q.initial}
                  state={position}
                  label={t("Position à étudier", "Study position")}
                />
                <CubeNet
                  state={slot ? pairImage(position, slot) : position}
                  label={t("Six faces", "Six faces")}
                />
              </>
            )}
          </div>
          <p className="question">{q.prompt}</p>
          {q.answer && q.name && q.solution.length > 0 && (
            <strong className="leadName">{q.name}</strong>
          )}
          {q.answer && q.solution.length > 0 && (
            <div className="setupAlg">
              {q.solution.map((m, i) => (
                <span key={i} data-done={i < solutions}>
                  {m}
                </span>
              ))}
            </div>
          )}
          {!q.answer && q.name && <strong className="caseId">{q.name}</strong>}
          {q.options ? (
            <div
              className={
                "answers" +
                (q.models
                  ? " diagrams"
                  : q.options.length === 24
                    ? " letters"
                    : "")
              }
            >
              {q.options.map((value, i) => (
                <button
                  key={value}
                  disabled={!!answer || finished}
                  data-hit={
                    answer &&
                    (value === q.answer
                      ? "yes"
                      : answer.value === value
                        ? "no"
                        : "")
                  }
                  onClick={() => respond(value, value === q.answer)}
                >
                  {q.models && <Diagram task={q.models[i]} />}
                  <span>
                    {q.options!.length !== 24 && <kbd>{i + 1}</kbd>}
                    {value}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            !answer && (
              <form
                className="answerForm"
                onSubmit={(e) => {
                  e.preventDefault();
                  const result = checkAnswer(q, raw);
                  if (!result) {
                    warn(true);
                    return;
                  }
                  respond(raw, result.ok);
                }}
              >
                <input
                  aria-label={t("Votre solution", "Your solution")}
                  ref={input}
                  value={raw}
                  maxLength={520}
                  placeholder="R U R' U' …"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  onChange={(e) => type(e.target.value.toUpperCase())}
                />
                <button className="primary" disabled={!raw.trim()}>
                  {t("Vérifier", "Check")}
                </button>
                <small>
                  {error
                    ? t(
                        "Notation invalide. Utilisez U R F D L B avec 2 ou '.",
                        "Invalid notation. Use U R F D L B with 2 or '.",
                      )
                    : t(
                        "Tours de face · U R F D L B",
                        "Face turns · U R F D L B",
                      )}
                </small>
              </form>
            )
          )}
          {!answer && !finished && (
            <button onClick={() => respond("", false)}>
              <Eye />
              {t("Voir la réponse", "Reveal answer")}
            </button>
          )}
          {answer && (
            <>
              <div className="review" role="status" data-correct={answer.ok}>
                {answer.ok ? <Check /> : <X />}
                {answer.ok
                  ? t("Correct", "Correct")
                  : (q.answer ??
                    t("Solution possible", "Example solution"))}{" "}
                · {format(answer.ms)} s
              </div>
              {!q.answer && (
                <div className="setupAlg">
                  {q.solution.map((m, i) => (
                    <span data-done={i < solutions} key={i}>
                      {i > 0 && q.split === i ? "· " : ""}
                      {m}
                    </span>
                  ))}
                </div>
              )}
              {q.solution.length > 0 && (
                <div className="practiceReplay">
                  <button
                    aria-label={t("Coup précédent", "Previous move")}
                    disabled={solutions === 0}
                    onClick={() => seek(solutions - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <input
                    aria-label={t("Relecture", "Replay")}
                    type="range"
                    min={0}
                    max={q.solution.length}
                    value={solutions}
                    onChange={(e) => seek(+e.target.value)}
                  />
                  <button
                    aria-label={t("Coup suivant", "Next move")}
                    disabled={solutions === q.solution.length}
                    onClick={() => seek(solutions + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              )}
              {!finished && (
                <button className="nextExercise" onClick={next}>
                  {t("Suivant", "Next")}
                  <ArrowRight />
                </button>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
export function Academy({
  preferred,
  t,
  children,
  tools,
  queue,
  current,
  choose,
  labOpen,
}: {
  labOpen: boolean;
  preferred: Task[];
  queue: Task[];
  current: string;
  choose: (item: Task) => void;
  t: Translate;
  children: ReactNode;
  tools: ReactNode;
}) {
  const [mode, pick] = useState<Workout>();
  const [lab, showLab] = useState(false);
  const [method, switchMethod] = useState<Method>("CFOP");
  const [example, preview] = useState<ReturnType<typeof question>>();
  const allowed: Workout[] = methods[method];
  function selectMethod(m: Method) {
    switchMethod(m);
    const id = methods[m][0];
    preview(m === "CFOP" ? undefined : question(id, t, preferred));
  }
  const [archive, open] = useState(false);
  if (mode)
    return (
      <Practice
        preferred={preferred}
        key={mode}
        mode={mode}
        t={t}
        example={!archive && mode === allowed[0] ? example : undefined}
        close={() => {
          pick(undefined);
          selectMethod(method);
        }}
      />
    );
  const names = labels(t);
  const sectionsText = sections(t);
  const past = results();
  return (
    <main className="sub academy">
      <div className="practiceTop">
        <h1>{t("Entraînement", "Training")}</h1>
        {!archive && method === "CFOP" && (
          <button
            className="jumpCube"
            aria-pressed={lab || labOpen}
            onClick={() => {
              showLab(!lab);
              if (!lab)
                requestAnimationFrame(() =>
                  document
                    .querySelector(".trainingStart")
                    ?.scrollIntoView({ block: "nearest" }),
                );
            }}
          >
            {t("Avec un cube", "With a cube")}
          </button>
        )}
        <button aria-pressed={archive} onClick={() => open(!archive)}>
          <History />
          {t("Bilan", "Results")}
        </button>
      </div>
      {archive ? (
        <section className="archive">
          {!past.length ? (
            <p>
              {t(
                "Le bilan se remplit à la première réponse.",
                "Results appear after your first answer.",
              )}
            </p>
          ) : (
            groups.map((set, i) =>
              set.map((name) => {
                const rows = past.filter((r) => r.mode === name);
                if (!rows.length) return null;
                const wins = rows
                  .filter((r) => r.ok)
                  .sort((a, b) => a.ms - b.ms);
                return (
                  <button key={name} onClick={() => pick(name)}>
                    <Glyph mode={name} />
                    <span>
                      {sectionsText[i]} · {names[name]}
                    </span>
                    <b>
                      {wins.length} / {rows.length}
                    </b>
                    <span>
                      {wins.length
                        ? t("Record ", "Best ") + format(wins[0].ms)
                        : "—"}
                    </span>
                  </button>
                );
              }),
            )
          )}
          <button onClick={() => open(false)}>
            <ArrowLeft />
            {t("Exercices", "Exercises")}
          </button>
        </section>
      ) : (
        <>
          <div
            className="methodTabs"
            role="group"
            aria-label={t("Méthode", "Method")}
          >
            <h2>{t("Méthode", "Method")}</h2>
            {methodsList.map((m) => (
              <button
                key={m}
                aria-label={m}
                aria-pressed={method === m}
                onClick={() => selectMethod(m)}
              >
                {method === m ? <FolderOpen /> : <Folder />}
                {m}
                <small>{methods[m].length + (m === "CFOP" ? 2 : 0)}</small>
              </button>
            ))}
          </div>
          <div
            className="academySplit"
            data-lab={!!(lab || labOpen || example)}
            key={method}
          >
            <div className="lessons">
              {groups
                .map((set) => set.filter((id) => allowed.includes(id)))
                .map(
                  (set, i) =>
                    !!set.length && (
                      <section key={i}>
                        <h2>{sectionsText[i]}</h2>
                        <div data-lessons={set[0]}>
                          {set.map((id) => (
                            <button
                              key={id}
                              aria-label={sectionsText[i] + " · " + names[id]}
                              onClick={() => pick(id)}
                            >
                              {predictionCases[id] ? (
                                <Diagram task={findCase(predictionCases[id])} />
                              ) : (
                                <Glyph mode={id} />
                              )}
                              {names[id]}
                            </button>
                          ))}
                        </div>
                        {method === "CFOP" && i === 0 && queue.length > 0 && (
                          <div className="studyQueue">
                            <h2>
                              {t(
                                "En cours d’apprentissage",
                                "Currently learning",
                              )}{" "}
                              <small>{queue.length}</small>
                            </h2>
                            <div>
                              {queue.map((item) => (
                                <button
                                  key={item.id}
                                  data-level="learning"
                                  aria-pressed={current === item.id}
                                  aria-label={
                                    t("Travailler", "Practice") +
                                    " · " +
                                    caseName(item)
                                  }
                                  title={caseName(item)}
                                  onClick={() => {
                                    showLab(true);
                                    choose(item);
                                  }}
                                >
                                  <Diagram
                                    task={item}
                                    perspective={!!item.focus || !!item.custom}
                                  />
                                  <span>{caseName(item)}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    ),
                )}
              {method === "CFOP" && (
                <section>
                  <h2>{t("Autres exercices", "Other exercises")}</h2>
                  <div>{tools}</div>
                </section>
              )}
            </div>
            {(lab || labOpen || example) && (
              <section className="trainingStart">
                {example ? (
                  <>
                    <h2>{names[allowed[0]]}</h2>
                    <article className="start">
                      {method === "2×2" ? (
                        <PuzzleView
                          t={t}
                          event="222"
                          net={false}
                          alg={"z2 " + inverse(example.solution).join(" ")}
                        />
                      ) : (
                        <Cube
                          state={example.initial}
                          pair={
                            allowed[0] === "pair"
                              ? findCase(example.name).focus?.slot
                              : undefined
                          }
                          label={names[allowed[0]]}
                        />
                      )}
                      <small>{example.prompt}</small>
                      <button
                        className="primary"
                        onClick={() => pick(allowed[0])}
                      >
                        {t("Commencer", "Start")}
                        <ArrowRight />
                      </button>
                    </article>
                  </>
                ) : (
                  children
                )}
              </section>
            )}
          </div>
        </>
      )}
    </main>
  );
}
