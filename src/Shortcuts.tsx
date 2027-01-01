import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Translate } from "./Replay";
export const bindings = {
  timer: "Space",
  mix: "KeyN",
  history: "KeyH",
  widgets: "KeyW",
  fullscreen: "KeyF",
  settings: "KeyS",
  repeat: "Enter",
};
type Action = keyof typeof bindings;
const actions = Object.keys(bindings) as Action[];
const valid =
  /^(Space|Enter|Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Comma|Period|Slash|Semicolon|Quote|Backquote|Bracket(Left|Right)|Backslash|Equal|Minus)$/;
export function readBindings(
  saved: Partial<typeof bindings> = {},
  legacy = "Space",
) {
  const result = { ...bindings };
  for (const a of actions) {
    const code = saved?.[a] ?? (a === "timer" ? legacy : bindings[a]);
    if (valid.test(code)) result[a] = code;
  }
  return new Set(Object.values(result)).size === actions.length
    ? result
    : bindings;
}
export function labelKey(code: string, t: Translate) {
  if (code === "Space") return t("Espace", "Space");
  if (code === "Enter") return t("Entrée", "Enter");
  return code
    .replace(/^(Key|Digit)/, "")
    .replace(/^Numpad/, t("Pavé ", "Num "));
}
export function Shortcuts({
  keys,
  set,
  t,
}: {
  keys: typeof bindings;
  set: (v: typeof bindings) => void;
  t: Translate;
}) {
  const [edit, listen] = useState<Action>();
  const [error, warn] = useState("");
  const labels = {
    timer: t("Démarrer et arrêter", "Start and stop"),
    mix: t("Nouveau mélange", "New scramble"),
    history: t("Historique", "History"),
    widgets: t("Ouvrir les widgets", "Open widgets"),
    fullscreen: t("Plein écran", "Fullscreen"),
    settings: t("Ouvrir les réglages", "Open settings"),
    repeat: t("Répéter après un essai", "Repeat after attempt"),
  };
  return (
    <div className="shortcuts">
      {actions.map((a) => (
        <button
          key={a}
          aria-label={labels[a]}
          aria-pressed={a === edit}
          onClick={(e) => {
            e.currentTarget.focus();
            warn("");
            listen(a === edit ? undefined : a);
          }}
          onBlur={() => {
            listen(undefined);
            warn("");
          }}
          onKeyDown={(e) => {
            if (edit !== a || e.code === "Tab") return;
            e.preventDefault();
            e.stopPropagation();
            if (e.code === "Escape") {
              listen(undefined);
              warn("");
              return;
            }
            if (e.repeat) return;
            if (
              e.altKey ||
              e.ctrlKey ||
              e.metaKey ||
              e.shiftKey ||
              !valid.test(e.code)
            )
              return warn(
                t("Choisissez une touche seule.", "Choose a single key."),
              );
            const used = actions.find((b) => b !== a && keys[b] === e.code);
            if (used)
              return warn(
                t("Déjà utilisée pour ", "Already assigned to ") + labels[used],
              );
            set({ ...keys, [a]: e.code });
            listen(undefined);
            warn("");
          }}
        >
          <span>{labels[a]}</span>
          <kbd>
            {edit === a ? t("Appuyez…", "Press a key…") : labelKey(keys[a], t)}
          </kbd>
        </button>
      ))}
      {error && <small role="alert">{error}</small>}
      <button onClick={() => set(bindings)}>
        <RotateCcw />
        {t("Rétablir les touches", "Restore defaults")}
      </button>
    </div>
  );
}
