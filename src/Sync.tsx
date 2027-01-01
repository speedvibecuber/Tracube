import { useEffect, useState, useRef } from "react";
import { ArrowLeftRight, Copy, FileDown } from "lucide-react";
import { link, type Stage } from "./link";
import type { Translate } from "./Replay";

const phoneSnapshot = async () => (await import("./mobile")).phoneSnapshot();

export function Sync({ t, onMerged }: { t: Translate; onMerged: () => void }) {
  const ref = useRef<ReturnType<typeof link>>(null);
  const [state, set] = useState<{ stage: Stage; text?: string }>();
  async function download() {
    try {
      const data = await phoneSnapshot();
      const file = new Blob(
        [JSON.stringify({ format: "tracube-sync", ...data })],
        { type: "application/json" },
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = "Tracube-vers-Android.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      set({ stage: "error" });
    }
  }
  function stop() {
    ref.current?.cancel();
    set(undefined);
  }
  useEffect(() => () => ref.current?.cancel(), []);
  const active = state && state.stage !== "error" && state.stage !== "done";
  return (
    <div className="syncPhone">
      <div className="choices">
        <button
          className="border"
          onClick={() =>
            active
              ? stop()
              : (ref.current = link({
                  progress: (stage, text) => set({ stage, text }),
                  snapshot: phoneSnapshot,
                  merge: async (data) => {
                    const n = await (await import("./mobile")).mergePhone(data);
                    if (n) onMerged();
                    return n;
                  },
                }))
          }
        >
          <ArrowLeftRight />
          {active
            ? t("Annuler", "Cancel")
            : t("Synchroniser avec Android", "Sync with Android")}
        </button>
        {!active && (
          <button className="border" onClick={download}>
            <FileDown />
            {t("Exporter pour Android", "Export for Android")}
          </button>
        )}
      </div>
      <small>
        {t(
          "Android 1.64 · Réglages → Données → Synchroniser avec le Web. Gardez les deux applications ouvertes. Les suppressions restent locales.",
          "Android 1.64 · Settings → Data → Sync with Web. Keep both apps open. Deletions stay local.",
        )}
      </small>
      {state && (
        <div role="status">
          {state.stage === "opening" ? (
            t("Connexion…", "Connecting…")
          ) : state.stage === "error" ? (
            t(
              "Échange interrompu. Réessayez ou importez le JSON mobile.",
              "Transfer interrupted. Retry or import your mobile JSON.",
            )
          ) : state.stage === "done" ? (
            t(
              "Synchronisé · Temps ajoutés ou mis à jour ici",
              "Synced · Solves added or updated here",
            ) +
            " " +
            state.text
          ) : state.stage === "transfer" ? (
            t("Fusion…", "Merging…")
          ) : state.stage === "verify" ? (
            <>
              {t(
                "Même numéro sur le téléphone ?",
                "Same number on your phone?",
              )}{" "}
              <strong>{state.text}</strong>
              <button
                className="primary"
                onClick={() => ref.current?.confirm()}
              >
                {t("Confirmer", "Confirm")}
              </button>
            </>
          ) : state.text ? (
            <>
              {t("Code à saisir sur Android", "Enter on Android")}{" "}
              <strong>{state.text.match(/.{4}/g)?.join(" ")}</strong>{" "}
              <button
                title={t("Copier le code", "Copy code")}
                onClick={() =>
                  navigator.clipboard?.writeText(state.text!).catch(() => {})
                }
              >
                <Copy />
              </button>
            </>
          ) : (
            t("En attente du téléphone…", "Waiting for phone…")
          )}
        </div>
      )}
    </div>
  );
}
