import { markRemoved } from "./account";
import { cue } from "./sound";
import { useEffect, useRef, useState } from "react";
import {
  ChevronsUpDown,
  Trash2,
  Check,
  Plus,
  ChevronDown,
  Focus,
} from "lucide-react";
import { attempts, sessions, type Session } from "./storage";
import type { Attempt } from "./training";
import type { Translate } from "./Replay";
import { inspectionPenalty } from "./timer";

export function Inspection({
  start,
  t,
  digits,
  sound,
}: {
  sound: boolean;
  start: number;
  t: Translate;
  digits: React.RefObject<HTMLSpanElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    let frame = 0,
      warned = 0;
    const ring = el.querySelector("rect")!;
    const observer = new ResizeObserver(() => {
      ring.setAttribute("width", String(Math.max(0, el.clientWidth - 6)));
      ring.setAttribute("height", String(Math.max(0, el.clientHeight - 6)));
    });
    observer.observe(el);
    function draw() {
      const elapsed = Math.max(0, performance.now() - start);
      const penalty = inspectionPenalty(elapsed);
      const next =
        penalty === "ok"
          ? String(Math.ceil((15000 - elapsed) / 1000))
          : penalty;
      if (digits.current && digits.current.textContent !== next)
        digits.current.textContent = next;
      ring.style.strokeDashoffset = String(Math.min(1, elapsed / 15000));
      const threshold = elapsed >= 12000 ? 12000 : elapsed >= 8000 ? 8000 : 0;
      if (threshold > warned) {
        warned = threshold;
        if (sound && elapsed - threshold < 500)
          cue(threshold === 8000 ? "eight" : "twelve");
      }
      const phase =
        threshold === 8000 ? "warm" : threshold === 12000 ? "hot" : "cool";
      if (el.dataset.phase !== phase) el.dataset.phase = phase;
      if (elapsed < 17000) frame = requestAnimationFrame(draw);
    }
    draw();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [start, digits, sound]);
  return (
    <div
      ref={ref}
      className="inspection"
      role="timer"
      aria-label={t("Inspection", "Inspection")}
    >
      <svg width="100%" height="100%" aria-hidden="true">
        <rect
          x="3"
          y="3"
          rx="17"
          pathLength="1"
          fill="none"
          strokeWidth="5"
          strokeDasharray="1"
          strokeLinecap="round"
          stroke="currentColor"
        />
      </svg>
    </div>
  );
}
export function FocusSwitch({
  on,
  t,
  toggle,
}: {
  on: boolean;
  t: Translate;
  toggle: () => void;
}) {
  const label = on
    ? t("Quitter le focus", "Exit focus")
    : t("Mode focus", "Focus mode");
  return (
    <button
      className="focusSwitch"
      title={label}
      aria-label={label}
      aria-pressed={on}
      onClick={toggle}
    >
      <Focus />
      <span>{label}</span>
    </button>
  );
}
export function ResultActions({
  last,
  edit,
  remove,
  t,
}: {
  last: Attempt;
  edit: (a: Attempt) => void;
  remove: (a: Attempt) => void;
  t: Translate;
}) {
  const [busy, wait] = useState(false);
  const [failed, error] = useState(false);
  async function apply(penalty?: Attempt["penalty"]) {
    if (busy) return;
    wait(true);
    try {
      if (penalty) {
        const a = { ...last, penalty, edited: Date.now() };
        await attempts.update(a.id, { penalty, edited: a.edited });
        edit(a);
      } else {
        await attempts.delete(last.id);
        markRemoved(last.mobile?.syncId ?? "w-" + last.id);
        remove(last);
      }
    } catch {
      error(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="resultActions">
      {(["ok", "+2", "DNF"] as const).map((p) => (
        <button
          key={p}
          disabled={busy}
          aria-pressed={last.penalty === p}
          onClick={() => apply(last.penalty === p ? "ok" : p)}
        >
          {p === "ok" ? "OK" : p}
        </button>
      ))}
      <button
        title={t("Supprimer ce temps", "Delete solve")}
        disabled={busy}
        onClick={() => apply()}
      >
        <Trash2 />
      </button>
      {failed && (
        <small role="alert">
          {t("Échec de l’enregistrement", "Could not save")}
        </small>
      )}
    </div>
  );
}
export function SessionButton({
  t,
  current,
  open,
}: {
  t: Translate;
  current?: Session;
  open: () => void;
}) {
  return (
    <button
      className="sessionSwitch"
      onClick={open}
      aria-label="Sessions"
      title="Sessions"
    >
      <ChevronsUpDown />
      <span>{current?.name ?? t("Principale", "Main")}</span>
      <ChevronDown />
    </button>
  );
}
export function Sessions({
  list,
  active,
  choose,
  t,
  rows,
}: {
  list: Session[];
  active: string;
  choose: (id: string) => void;
  t: Translate;
  rows: Attempt[];
}) {
  const [name, set] = useState(""),
    [error, warn] = useState("");
  const items = [{ id: "", name: t("Principale", "Main") }, ...list];
  return (
    <section className="sessionList">
      {items.map((item) => (
        <button
          key={item.id}
          aria-pressed={active === item.id}
          onClick={() => choose(item.id)}
        >
          {item.id === active && <Check />}
          {item.name}
          <small>
            {rows.filter((a) => (a.sessionId ?? "") === item.id).length}{" "}
            {t("essais", "attempts")}
          </small>
        </button>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const label = name.trim();
          if (
            !label ||
            items.some((s) => s.name.toLowerCase() === label.toLowerCase())
          )
            return warn(
              t("Choisissez un nom différent.", "Choose a different name."),
            );
          try {
            const id = crypto.randomUUID();
            await sessions.add({ id, name: label, created: Date.now() });
            choose(id);
          } catch {
            warn(t("Création impossible", "Unable to create session"));
          }
        }}
      >
        <input
          aria-label={t("Nom de la session", "Session name")}
          required
          maxLength={48}
          value={name}
          onChange={(e) => set(e.target.value)}
          placeholder={t("Nouvelle session", "New session")}
        />
        <button className="primary">
          <Plus />
          {t("Créer", "Create")}
        </button>
      </form>
      {error && <small role="alert">{error}</small>}
    </section>
  );
}
