import { useState, useRef } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { findCase, type Task, type Personal } from "./catalog";
import { validMove } from "./cube";
import { personalVariant, twoLook } from "./variants";
import { variants } from "./storage";
import type { Translate } from "./Replay";

export function VariantPicker({
  task,
  choose,
  personal,
  t,
  pause,
}: {
  task: Task;
  choose: (task: Task) => void;
  personal: Personal[];
  t: Translate;
  pause: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [alg, setAlg] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const saved = personal.filter((p) => p.caseId === task.id);
  const title = t("Ajouter une variante", "Add a variant");
  const remove = t("Supprimer la variante", "Delete variant");
  function open(del = false) {
    pause();
    setDeleting(del);
    setName("");
    setAlg("");
    setError("");
    dialog.current?.showModal();
  }
  async function submit() {
    try {
      if (deleting && task.personal) {
        await variants.delete([task.id, task.personal.name]);
        choose(findCase(task.id));
      } else {
        const moves = alg.trim().replace(/[’′]/g, "'").split(/\s+/);
        if (!moves.every(validMove) || moves.length > 80)
          return setError(
            t(
              "Utilisez 1 à 80 tours de face séparés par des espaces. Rotations, tranches et tours larges non vérifiables.",
              "Use 1 to 80 space-separated face turns. Rotations, slices and wide turns cannot be verified.",
            ),
          );
        if (!name.trim() || saved.some((p) => p.name === name.trim()))
          return setError(
            t(
              "Choisissez un nom unique pour ce cas.",
              "Choose a unique name for this case.",
            ),
          );
        const entry = { caseId: task.id, moves, name: name.trim() };
        const checked = personalVariant(entry);
        if (!checked)
          return setError(
            t(
              "La séquence doit atteindre l’objectif du cas sur le dernier coup. Vérifiez le sens et l’ajustement final.",
              "The sequence must reach the case goal on the last move. Check the direction and final adjustment.",
            ),
          );
        await variants.add(entry);
        choose(checked);
      }
      dialog.current?.close();
    } catch {
      setError(t("Échec de l’enregistrement local.", "Local save failed."));
    }
  }
  return (
    <>
      <div className="variantPicker">
        <button
          aria-pressed={!task.variant}
          onClick={() => choose(findCase(task.id))}
        >
          {t("Direct", "One-look")}
        </button>
        <button
          aria-pressed={task.variant === "two-look"}
          onClick={() => choose(twoLook(task.id))}
        >
          {t("Deux temps", "Two-look")}
        </button>
        {saved.length > 0 && (
          <select
            aria-label={t("Mes variantes", "My variants")}
            value={task.personal?.name ?? ""}
            onChange={(e) => {
              const selected = saved.find((p) => p.name === e.target.value);
              if (selected) choose(personalVariant(selected)!);
            }}
          >
            <option disabled value="">
              {t("Mes variantes", "My variants")}
            </option>
            {saved.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        )}
        <button aria-label={title} title={title} onClick={() => open()}>
          <Plus />
        </button>
        {task.personal && (
          <button aria-label={remove} title={remove} onClick={() => open(true)}>
            <Trash2 />
          </button>
        )}
      </div>
      <dialog ref={dialog} aria-label={deleting ? remove : title}>
        <form
          className="dialogBody"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="row">
            <h2>{deleting ? remove : title}</h2>
            <button
              type="button"
              aria-label={t("Fermer", "Close")}
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          {deleting ? (
            <p>
              {task.id} · {task.personal?.name}.{" "}
              {t(
                "Les essais et leurs replays seront conservés.",
                "Attempts and replays will be kept.",
              )}
            </p>
          ) : (
            <>
              <label>
                {t("Nom", "Name")}
                <input
                  required
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="variantInput">
                {t("Solution", "Solution")} · {task.id}
                <textarea
                  required
                  rows={4}
                  maxLength={320}
                  spellCheck={false}
                  value={alg}
                  placeholder={task.solution.join(" ")}
                  onChange={(e) => setAlg(e.target.value)}
                />
              </label>
              <small>
                {t(
                  "Blanc en haut, vert devant. Séparez les tours par des espaces. La solution sera vérifiée sur le cas affiché.",
                  "White up, green front. Separate turns with spaces. The solution will be checked against the displayed case.",
                )}
              </small>
            </>
          )}
          {error && (
            <small role="alert" className="correctionText">
              {error}
            </small>
          )}
          <button className="primary">
            {deleting
              ? t("Supprimer", "Delete")
              : t("Vérifier et enregistrer", "Check and save")}
          </button>
        </form>
      </dialog>
    </>
  );
}
