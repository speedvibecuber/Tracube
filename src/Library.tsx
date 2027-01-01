import { phoneCase, mobileChoice } from "./phoneCases";
import { Screen, type EditorPage } from "./Navigation";
import { sameSeries } from "./cfop";
import { FocusControls, FocusLabel } from "./Focus";
import { useState, useEffect, useMemo } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Star,
  Plus,
  FolderPlus,
  Pencil,
} from "lucide-react";
import { apply } from "./cube";
import { variantKey, twoLook, personalVariant } from "./variants";
import { VariantPicker } from "./VariantPicker";
import { CollectionEditor, type Editor } from "./CollectionEditor";
import { caseName, groupTasks, type StudyGroup } from "./custom";
import { findCase, type Task, type Personal } from "./catalog";
import { CaseGrid, CaseStatus } from "./Learning";
import { LiveCube } from "./LiveCube";
import type { Translate } from "./Replay";
import type { Attempt } from "./training";
import { schedule } from "./analysis";

export function Library({
  task,
  tasks,
  groups,
  select,
  start,
  t,
  attempts,
  personal,
  editorPage,
  edit,
  back,
}: {
  editorPage: {
    view: EditorPage;
    title: string;
    id: string;
    loaded: boolean;
  } | null;
  edit: (page: EditorPage, key?: string) => void;
  back: () => void;
  task: Task;
  tasks: Task[];
  groups: StudyGroup[];
  select: (task: Task) => void;
  start: (group?: StudyGroup) => void;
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
    const zero = performance.now(),
      limit = task.split && step < task.split ? task.split : end;
    let previous = step,
      frame = 0;
    function tick(now: number) {
      const position = Math.min(
        limit,
        step + Math.floor((Math.max(0, now - zero) * speed) / 750),
      );
      if (position !== previous) {
        seek(position);
        previous = position;
      }
      if (position === limit) play(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, task, end]);
  const [stars, setStars] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem("tracube.favorites") ?? "[]");
      return Array.isArray(ids)
        ? ids.filter((id) => typeof id === "string")
        : [];
    } catch {
      return [];
    }
  });
  const [length, setLength] = useState(0);
  const [filter, setFilter] = useState<string>(task.family);
  const group = groups.find((g) => g.id === filter);

  const training = useMemo(() => {
    const buckets = new Map<string, Attempt[]>();
    for (const a of attempts) {
      if (a.source !== "gan" || a.section || a.caseId === "3×3") continue;
      const key = (a.caseId ?? "PLL T") + "|" + variantKey(a);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key)!.push(a);
    }
    return new Map([...buckets].map(([key, rows]) => [key, schedule(rows)]));
  }, [attempts]);
  const alternatives = phoneCase(task.id);
  const [picked, pickAlt] = useState(false);
  const due = useMemo(() => {
    const result: { item: Task; due: number }[] = [];
    for (const item of tasks) {
      const variants = [item];
      if (!item.focus && !item.custom) {
        phoneCase(item.id)?.choices.forEach((_, i) => {
          if (training.has(item.id + "|mobile-" + i))
            variants.push(mobileChoice(item, i));
        });
        if (training.has(item.id + "|two-look"))
          variants.push(twoLook(item.id));
        for (const p of personal.filter((p) => p.caseId === item.id)) {
          const alt = personalVariant(p);
          if (alt) variants.push(alt);
        }
      }
      for (const variant of variants) {
        const record = training.get(item.id + "|" + variantKey(variant));
        if (record?.total && record.due <= Date.now())
          result.push({ item: variant, due: record.due });
      }
    }
    return result.sort((a, b) => a.due - b.due).map((record) => record.item);
  }, [training, tasks, personal]);
  function filtered(value: string) {
    if (value === "review") return due;

    const collection = groups.find((g) => g.id === value);
    return collection
      ? groupTasks(collection, tasks)
      : tasks.filter((c) =>
          value === "stars" ? stars.includes(c.id) : c.family === value,
        );
  }
  const options = filtered(filter);
  const scoped = !!task.focus && task.family === filter;
  const byLength = scoped && task.family !== "F2L";
  const list = scoped
    ? options.filter(
        (c) =>
          sameSeries(c, task) &&
          (!byLength || !length || c.solution.length === length),
      )
    : options;
  function choose(item: Task, exact = false) {
    pickAlt(false);
    select(
      !exact && !item.focus && !item.custom && task.variant === "two-look"
        ? twoLook(item.id)
        : item,
    );
    go(0);
  }
  function browse(value: string) {
    if (value !== filter) setLength(0);
    setFilter(value);
    const candidates = filtered(value);
    const first =
      (value === "Cross" || value === "X-Cross"
        ? candidates.find((c) => c.focus?.base === task.focus?.base)
        : undefined) ?? candidates[0];
    if (first && value !== filter) choose(first, value === "review");
  }
  function open(editor: Editor) {
    play(false);
    if (editor.item) edit(editor.kind, editor.item.id);
    else if (editor.kind === "group") edit("new-group", editor.initial);
    else edit("new-case");
  }
  const favorite = stars.includes(task.id);
  const archived = task.custom && !tasks.some((item) => item.id === task.id);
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
  function go(n: number) {
    play(false);
    seek(Math.max(0, Math.min(n, end)));
  }
  const edges = t("Arêtes", "Edges"),
    corners = t("Coins", "Corners");
  const parts = task.family === "OLL" ? [edges, corners] : [corners, edges];
  if (editorPage) {
    const { view, id } = editorPage;
    let editor: Editor | undefined;
    if (editorPage.loaded) {
      if (view === "new-case") editor = { kind: "case" };
      else if (view === "new-group")
        editor = {
          kind: "group",
          initial: tasks.some((c) => c.id === id) ? id : undefined,
        };
      else if (view === "case") {
        const item = tasks.find((c) => c.id === id)?.custom;
        if (item) editor = { kind: "case", item };
      } else {
        const item = groups.find((g) => g.id === id);
        if (item) editor = { kind: "group", item };
      }
    }
    return (
      <Screen
        view={view}
        title={editorPage.title}
        parent={t("Bibliothèque", "Library")}
        back={back}
        t={t}
      >
        {editor ? (
          <CollectionEditor
            editor={editor}
            tasks={tasks}
            t={t}
            key={editorPage.view + editorPage.id}
            close={back}
            saved={(entry) => {
              back();
              if ("ids" in entry) {
                setFilter(entry.id);
                const first = groupTasks(entry, tasks)[0];
                if (first) choose(first);
              } else {
                setFilter("custom");
                choose(entry);
              }
            }}
            removed={(id) => {
              back();
              if (id === task.id) {
                const next = stars.filter((value) => value !== id);
                setStars(next);
                localStorage.setItem("tracube.favorites", JSON.stringify(next));
                const other = tasks.find((c) => c.custom && c.id !== id);
                setFilter(other ? "custom" : "PLL");
                choose(other ?? findCase());
              } else setFilter(task.family);
            }}
          />
        ) : (
          <p role="status">
            {editorPage.loaded
              ? t(
                  "Cet élément ne figure plus dans votre bibliothèque.",
                  "This item is no longer in your library.",
                )
              : t("Chargement…", "Loading…")}
          </p>
        )}
      </Screen>
    );
  }
  return (
    <main className="catalog">
      <div className="collectionHeading">
        <h1>{t("Bibliothèque", "Library")}</h1>
        <button
          aria-label={t("Nouveau groupe", "New group")}
          title={t("Nouveau groupe", "New group")}
          onClick={() =>
            open({
              kind: "group",
              initial: tasks.some((c) => c.id === task.id)
                ? task.id
                : undefined,
            })
          }
        >
          <FolderPlus />
          <span>{t("Nouveau groupe", "New group")}</span>
        </button>
        <button onClick={() => open({ kind: "case" })}>
          <Plus />
          {t("Nouveau cas", "New case")}
        </button>
      </div>
      <section className="caseBrowser">
        <div className="caseFilters">
          {["Cross", "X-Cross", "F2L", "OLL", "PLL", "custom", "stars"].map(
            (value) => (
              <button
                key={value}
                aria-pressed={value === filter}
                onClick={() => browse(value)}
              >
                {value === "stars" ? (
                  <>
                    <Star />
                    {t("Favoris", "Favorites")}
                  </>
                ) : value === "custom" ? (
                  t("Mes cas", "My cases")
                ) : (
                  value
                )}{" "}
                {!["Cross", "X-Cross", "F2L"].includes(value) && (
                  <span>{filtered(value).length}</span>
                )}
              </button>
            ),
          )}
        </div>
        {scoped && (
          <FocusControls
            task={task}
            options={options}
            choose={choose}
            t={t}
            length={length}
            setLength={setLength}
          />
        )}
        {(!!due.length || !!groups.length) && (
          <div className="groupActions">
            {due.length > 0 && (
              <button
                aria-pressed={filter === "review"}
                onClick={() => browse("review")}
              >
                {t("À revoir", "Review")} · {due.length}
              </button>
            )}
            {groups.length > 0 && (
              <select
                aria-label={t("Mes groupes", "My groups")}
                value={group?.id ?? ""}
                onChange={(e) => browse(e.target.value || task.family)}
              >
                <option value="">{t("Mes groupes", "My groups")}</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} · {g.ids.length}
                  </option>
                ))}
              </select>
            )}
            {group && (
              <button
                aria-label={t("Modifier le groupe", "Edit group")}
                onClick={() => open({ kind: "group", item: group })}
              >
                <Pencil />
              </button>
            )}
          </div>
        )}
        {list.length > 0 && (
          <CaseGrid
            key={[
              filter,
              scoped && task.focus?.base,
              scoped && task.family === "F2L" && task.focus?.slot,
              length,
            ].join(":")}
            list={list}
            task={task}
            scoped={scoped}
            ordered={!!group || filter === "review"}
            review={filter === "review"}
            stars={stars}
            choose={(item) => choose(item, filter === "review")}
            t={t}
          />
        )}
        {!list.length && (
          <p>
            {filter === "custom"
              ? t(
                  "Créez un cas à partir de sa solution.",
                  "Create a case from its solution.",
                )
              : group
                ? t(
                    "Modifiez ce groupe pour y ajouter des cas.",
                    "Edit this group to add cases.",
                  )
                : t(
                    "Utilisez l’étoile d’un cas pour le retrouver ici.",
                    "Star a case to find it here.",
                  )}
          </p>
        )}
      </section>
      <section className="caseDetail">
        <h2>
          {caseName(task)}
          {alternatives && (
            <small className="odds" title={t("Probabilité", "Probability")}>
              1/{alternatives.odds} ·{" "}
              {(100 / alternatives.odds).toLocaleString(t("fr", "en"), {
                maximumFractionDigits: 2,
              })}{" "}
              %
            </small>
          )}
          <button
            aria-label={t("Favori", "Favorite")}
            disabled={archived}
            aria-pressed={favorite}
            onClick={toggle}
          >
            <Star fill={favorite ? "currentColor" : "none"} />
          </button>
        </h2>
        {!archived && <CaseStatus task={task} t={t} />}
        {task.focus ? (
          <FocusLabel task={task} t={t} />
        ) : task.custom ? (
          <div className="myCase">
            {archived ? (
              <small>
                {t(
                  "Ancien essai · cas supprimé",
                  "Past attempt · deleted case",
                )}
              </small>
            ) : (
              <button onClick={() => open({ kind: "case", item: task.custom })}>
                <Pencil />
                {t("Modifier le cas", "Edit case")}
              </button>
            )}
            {task.custom.fingertricks && (
              <details>
                <summary>{t("Notes de doigté", "Fingertrick notes")}</summary>
                <p>{task.custom.fingertricks}</p>
              </details>
            )}
          </div>
        ) : (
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
        )}
        {alternatives && (
          <div className="phoneVariants">
            <button
              aria-expanded={picked}
              className="algorithmList"
              onClick={() => pickAlt(!picked)}
            >
              {t("Algorithmes", "Algorithms")} · {alternatives.choices.length}
              <span>
                {task.variant === "mobile"
                  ? "№ " + (task.phoneIndex! + 1)
                  : alternatives.recommended >= 0
                    ? t("Conseillé", "Recommended") +
                      " · " +
                      (alternatives.recommended + 1)
                    : ""}{" "}
                {picked ? "⌃" : "⌄"}
              </span>
            </button>
            {picked &&
              alternatives.choices.map((choice, i) => (
                <button
                  className="altAlgorithm"
                  key={i}
                  aria-pressed={
                    task.variant === "mobile" && i === task.phoneIndex
                  }
                  onClick={() => {
                    select(mobileChoice(task, i));
                    go(0);
                    pickAlt(false);
                  }}
                >
                  <span>
                    № {i + 1}{" "}
                    {alternatives.recommended === i && (
                      <b>{t("Conseillé", "Recommended")}</b>
                    )}
                  </span>
                  <code>{choice.text}</code>
                </button>
              ))}
            {!picked && task.variant === "mobile" && (
              <code>{alternatives.choices[task.phoneIndex!].text}</code>
            )}
          </div>
        )}
        <LiveCube
          className="cube film"
          duration={playing ? 350 / speed : 160}
          key={task.id}
          pair={task.family === "F2L" ? task.focus?.slot : undefined}
          label={caseName(task)}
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
        <button
          className="primary"
          disabled={!!group && !list.some((item) => item.id === task.id)}
          onClick={() => start(group)}
        >
          {group
            ? t("Travailler ce groupe", "Practice this group")
            : t("Travailler ce cas", "Practice this case")}
          <ArrowRight />
        </button>
      </section>
    </main>
  );
}
