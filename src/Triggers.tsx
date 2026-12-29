import { Fragment, useState, type ReactNode } from "react";
import { ArrowUp, ArrowDown, Pencil, Trash2, Undo2 } from "lucide-react";
import type { Translate } from "./Replay";
import { normalize, ranges, validTriggers, type Trigger } from "./triggers";
export function Sequence({
  moves,
  rules,
  render,
  guide = false,
}: {
  moves: string[];
  rules: Trigger[];
  render?: (m: string, i: number) => ReactNode;
  guide?: boolean;
}) {
  return (
    <>
      {ranges(moves, rules).map(({ start, end, name }) => {
        const body = moves.slice(start, end).map((m, j) => (
          <Fragment key={start + j}>
            {j > 0 && " "}
            {render ? render(m, start + j) : m}
          </Fragment>
        ));
        return (
          <Fragment key={start}>
            {start > 0 && " "}
            {name ? (
              <mark title={name} data-guide={guide}>
                {!guide && "("}
                {body}
                {!guide && ")"}
              </mark>
            ) : (
              body
            )}
          </Fragment>
        );
      })}
    </>
  );
}
export function TriggerEditor({
  items,
  save,
  t,
  mix,
}: {
  items: Trigger[];
  save: (items: Trigger[]) => void;
  t: Translate;
  mix: string[];
}) {
  const [edit, pick] = useState<number>();
  const [error, warn] = useState(false);
  const [previous, undo] = useState<Trigger[]>();
  const [example, preview] = useState(mix.join(" "));
  function update(next: Trigger[]) {
    if (!validTriggers(next)) {
      warn(true);
      return;
    }
    undo(items);
    save(next);
    pick(undefined);
    warn(false);
  }
  function reposition(i: number, d: number) {
    const next = items.slice();
    next.splice(i + d, 0, ...next.splice(i, 1));
    update(next);
  }
  return (
    <div className="triggerEditor">
      <p>
        {t(
          "La première ligne a la priorité en cas de chevauchement.",
          "The first row wins when groups overlap.",
        )}
      </p>
      <form
        key={edit ?? -1}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const next = items.slice();
          next[edit ?? items.length] = {
            name: String(form.get("name")).trim(),
            moves: normalize(String(form.get("moves"))),
            enabled: edit === undefined || items[edit].enabled,
          };
          if (validTriggers(next)) e.currentTarget.reset();
          update(next);
        }}
      >
        <input
          name="name"
          aria-label={t("Nom du groupe", "Group name")}
          placeholder={t("Nom du groupe", "Group name")}
          required
          maxLength={40}
          defaultValue={edit !== undefined ? items[edit]?.name : ""}
        />
        <input
          name="moves"
          aria-label={t("Mouvements", "Moves")}
          placeholder="R U R' U'"
          required
          maxLength={280}
          defaultValue={edit !== undefined ? items[edit]?.moves.join(" ") : ""}
        />
        <button className="primary">
          {edit === undefined ? t("Ajouter", "Add") : t("Enregistrer", "Save")}
        </button>
        {edit !== undefined && (
          <button
            type="button"
            onClick={() => {
              pick(undefined);
              warn(false);
            }}
          >
            {t("Annuler", "Cancel")}
          </button>
        )}
        {error && (
          <small role="alert">
            {t(
              "Vérifiez le nom, les doublons et la notation (2 à 64 coups).",
              "Check the name, duplicates and notation (2 to 64 moves).",
            )}
          </small>
        )}
      </form>
      <div>
        {items.map((r, i) => (
          <div className="triggerRow" key={r.name}>
            <input
              type="checkbox"
              aria-label={r.name}
              checked={r.enabled}
              onChange={() =>
                update(
                  items.map((x) =>
                    x === r ? { ...x, enabled: !r.enabled } : x,
                  ),
                )
              }
            />
            <button
              title={t("Modifier", "Edit") + " · " + r.name}
              onClick={() => {
                pick(i);
                warn(false);
              }}
            >
              <span>
                {r.name}
                <small>{r.moves.join(" ")}</small>
              </span>
              <Pencil />
            </button>
            <button
              title={t("Monter", "Move up") + " · " + r.name}
              disabled={!i}
              onClick={() => reposition(i, -1)}
            >
              <ArrowUp />
            </button>
            <button
              title={t("Descendre", "Move down") + " · " + r.name}
              disabled={i === items.length - 1}
              onClick={() => reposition(i, 1)}
            >
              <ArrowDown />
            </button>
            <button
              title={t("Supprimer", "Delete") + " · " + r.name}
              onClick={() => update(items.filter((x) => x !== r))}
            >
              <Trash2 />
            </button>
          </div>
        ))}
      </div>
      {previous && (
        <button
          onClick={() => {
            save(previous);
            undo(undefined);
            pick(undefined);
          }}
        >
          <Undo2 />
          {t("Annuler la modification", "Undo change")}
        </button>
      )}
      <label>
        {t("Tester un mélange", "Test a scramble")}
        <input
          value={example}
          maxLength={600}
          onChange={(e) => preview(e.target.value)}
        />
      </label>
      <output>
        <Sequence moves={normalize(example)} rules={items} />
      </output>
    </div>
  );
}
