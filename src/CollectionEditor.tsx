import { useLayoutEffect, useRef, useState } from "react";
import { ChevronRight, Trash2, X } from "lucide-react";
import { type Task } from "./catalog";
import {
  caseName,
  customTask,
  validMoves,
  parseMoves,
  type CustomCase,
  type StudyGroup,
} from "./custom";
import { storeCase, storeGroup, removeCase, studyGroups } from "./storage";
import { Cube } from "./Cube";
import type { Translate } from "./Replay";

export type Editor =
  | { kind: "case"; item?: CustomCase }
  | { kind: "group"; item?: StudyGroup; initial?: string };

export function CollectionEditor({
  editor,
  t,
  tasks,
  close,
  saved,
  removed,
}: {
  editor: Editor;
  t: Translate;
  tasks: Task[];
  close: () => void;
  saved: (entry: Task | StudyGroup) => void;
  removed: (id: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(editor.item?.name ?? "");
  const [id] = useState(
    () =>
      editor.item?.id ??
      (editor.kind === "case" ? "custom:" : "group:") + crypto.randomUUID(),
  );
  const [alg, setAlg] = useState(
    editor.kind === "case" ? (editor.item?.moves.join(" ") ?? "") : "",
  );
  const [note, setNote] = useState(
    editor.kind === "case" ? (editor.item?.fingertricks ?? "") : "",
  );
  const [ids, setIds] = useState(
    editor.kind === "group"
      ? (editor.item?.ids ?? (editor.initial ? [editor.initial] : []))
      : [],
  );
  const [query, search] = useState("");
  const [error, warn] = useState("");
  const [busy, saving] = useState(false);
  const [deleting, confirm] = useState(false);
  const isCase = editor.kind === "case";
  const title = isCase
    ? editor.item
      ? t("Modifier le cas", "Edit case")
      : t("Nouveau cas", "New case")
    : editor.item
      ? t("Modifier le groupe", "Edit group")
      : t("Nouveau groupe", "New group");
  const moves = parseMoves(alg);
  const preview =
    isCase && validMoves(moves)
      ? customTask({ id, name: name.trim() || "…", moves })
      : undefined;
  const visible = tasks.filter((item) =>
    caseName(item).toLowerCase().includes(query.trim().toLowerCase()),
  );
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function submit() {
    if (busy) return;
    warn("");
    saving(true);
    try {
      if (deleting) {
        if (isCase) await removeCase(id);
        else await studyGroups.delete(id);
        removed(id);
      } else if (!name.trim()) {
        warn(t("Saisissez un nom.", "Enter a name."));
      } else if (isCase) {
        if (!validMoves(moves) || moves.length < 2)
          return warn(
            t(
              "Utilisez 2 à 80 tours de face séparés par des espaces. Rotations, tranches et tours larges non vérifiables.",
              "Use 2 to 80 face turns separated by spaces. Rotations, slices and wide turns cannot be verified.",
            ),
          );
        const entry = {
          id,
          name: name.trim(),
          moves,
          fingertricks: note.trim(),
        };
        const task = customTask(entry);
        if (!task)
          return warn(
            t(
              "Choisissez un nom distinct du catalogue et une séquence qui résout le cube uniquement au dernier coup.",
              "Choose a name outside the catalog and a sequence that solves the cube only on the last turn.",
            ),
          );
        await storeCase(entry);
        saved(task);
      } else {
        if (!ids.length)
          return warn(
            t("Sélectionnez au moins un cas.", "Select at least one case."),
          );
        const group = { id, name: name.trim(), ids };
        await storeGroup(group);
        saved(group);
      }
    } catch (e) {
      warn(
        e instanceof Error && e.message === "Duplicate name"
          ? t("Ce nom est déjà utilisé.", "This name is already in use.")
          : t(
              "Enregistrement impossible. Vérifiez les cas et le stockage local.",
              "Unable to save. Check the cases and local storage.",
            ),
      );
    } finally {
      saving(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="collectionDialog"
      aria-label={title}
      onCancel={close}
    >
      <form
        className="dialogBody"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="row">
          <h2>{title}</h2>
          <button
            type="button"
            aria-label={t("Fermer", "Close")}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {deleting ? (
          <p>
            {name} ·{" "}
            {isCase
              ? t(
                  "Retirer ce cas de la bibliothèque et des groupes ? Ses essais et replays seront conservés.",
                  "Remove this case from your library and groups? Attempts and replays will be kept.",
                )
              : t(
                  "Supprimer ce groupe ? Ses cas et leurs essais seront conservés.",
                  "Delete this group? Its cases and attempts will be kept.",
                )}
          </p>
        ) : (
          <>
            <label>
              {t("Nom", "Name")}
              <input
                type="text"
                required
                maxLength={36}
                placeholder={isCase ? "Insertion FR" : t("À revoir", "Review")}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            {isCase ? (
              <>
                <label className="variantInput">
                  {t("Solution", "Solution")}
                  <textarea
                    rows={3}
                    maxLength={320}
                    required
                    value={alg}
                    onChange={(e) => setAlg(e.target.value)}
                    placeholder="R U R’ U’"
                    spellCheck={false}
                  />
                </label>
                {preview ? (
                  <div className="setupPreview">
                    <Cube
                      label={t("Aperçu du cas", "Case preview")}
                      state={preview.target}
                    />
                    <div>
                      <small>
                        {t("Préparation vérifiée", "Verified setup")}
                      </small>
                      <p>{preview.scramble.join(" ")}</p>
                    </div>
                  </div>
                ) : (
                  <small>
                    {t(
                      "Jaune en haut, vert devant. La préparation est l’inverse de la solution. Le cube doit finir résolu.",
                      "Yellow up, green front. The setup reverses your solution. Finish with a solved cube.",
                    )}
                  </small>
                )}
                <label className="variantInput">
                  {t(
                    "Notes de doigté (facultatif)",
                    "Fingertrick notes (optional)",
                  )}
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t(
                      "Prise, index, double impulsion…",
                      "Grip, index finger, double flick…",
                    )}
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  {t("Filtrer", "Filter")}
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                    placeholder={t("Nom du cas", "Case name")}
                  />
                </label>
                <small>
                  {t("Ordre de sélection", "Selection order")} · {ids.length}
                </small>
                <div className="groupList">
                  {visible.map((task) => {
                    const position = ids.indexOf(task.id);
                    return (
                      <label key={task.id}>
                        <input
                          type="checkbox"
                          checked={position !== -1}
                          aria-label={caseName(task)}
                          onChange={() =>
                            setIds(
                              position === -1
                                ? [...ids, task.id]
                                : ids.filter((value) => value !== task.id),
                            )
                          }
                        />
                        {caseName(task)}
                        {position !== -1 && <b>{position + 1}</b>}
                      </label>
                    );
                  })}
                  {!visible.length && (
                    <p>{t("Aucun cas trouvé", "No matching case")}</p>
                  )}
                </div>
              </>
            )}
          </>
        )}
        {error && (
          <small role="alert" className="correctionText">
            {error}
          </small>
        )}
        <div className="row">
          {editor.item && !deleting ? (
            <button
              type="button"
              aria-label={
                isCase
                  ? t("Supprimer le cas", "Delete case")
                  : t("Supprimer le groupe", "Delete group")
              }
              onClick={() => {
                warn("");
                confirm(true);
              }}
            >
              <Trash2 />
            </button>
          ) : (
            <button type="button" onClick={close}>
              {t("Annuler", "Cancel")}
            </button>
          )}
          <button className="primary" disabled={busy}>
            {deleting
              ? t("Supprimer", "Delete")
              : isCase
                ? t("Vérifier et enregistrer", "Check and save")
                : t("Enregistrer le groupe", "Save group")}
            <ChevronRight />
          </button>
        </div>
      </form>
    </dialog>
  );
}
