import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  LogOut,
  Copy,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  account,
  authenticate,
  accountError,
  signOut,
  namePattern,
  type Action,
} from "./account";
import type { Translate } from "./Replay";

export function useAccount(
  changed: unknown,
  idle: boolean,
  refresh: () => void,
  t: Translate,
) {
  const [status, set] = useState(""),
    [busy, wait] = useState(false);
  const ref = useRef(false),
    callback = useRef(refresh);
  callback.current = refresh;
  async function sync(guest = false) {
    if (!account || ref.current) return;
    ref.current = true;
    wait(true);
    try {
      const onMerged = callback.current;
      const api = await import("./cloud");
      const count = guest ? await api.importGuest() : 0;
      const result = await api.syncWeb();
      if (count || result.received) onMerged();
      const at = new Date().toLocaleTimeString(t("fr", "en"), {
        hour: "2-digit",
        minute: "2-digit",
      });
      set(t("Synchronisé à ", "Synced at ") + at);
    } catch (e) {
      set(accountError(e, t("fr", "en") === "fr"));
    } finally {
      ref.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    if (!account || !idle || !changed) return;
    const run = () => {
      if (!document.hidden) void sync();
    };
    const timer = setTimeout(run, 1400);
    const poll = setInterval(run, 120000);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("online", run);
    window.addEventListener("tracube-push", run);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("online", run);
      window.removeEventListener("tracube-push", run);
    };
  }, [changed, idle]);
  return { sync, status, busy };
}
export function Account({
  t,
  cloud,
}: {
  t: Translate;
  cloud: ReturnType<typeof useAccount>;
}) {
  const [mode, pick] = useState<Action>("login"),
    [error, fail] = useState(""),
    [code, save] = useState(""),
    [busy, set] = useState(false);
  const [username, rename] = useState(account?.name ?? "");
  const labels = {
    login: t("Connexion", "Sign in"),
    create: t("Créer un compte", "Sign up"),
    reset: t("Récupérer mon compte", "Recover account"),
    delete: t("Supprimer mon compte", "Delete account"),
  };
  const reload = () => {
    location.reload();
  };
  const title = (
    <h3>
      <Cloud size={18} />
      {account ? "@" + account.name : t("Compte Tracube", "Tracube account")}
    </h3>
  );
  const notice = error && <p role="alert">{error}</p>;
  if (code)
    return (
      <section className="accountPanel">
        {title}
        <strong>
          {t("Code de secours à conserver", "Save your recovery key")}
        </strong>
        <p>
          {t(
            "Ce code permet de remplacer ton mot de passe. Conserve-le dans un endroit sûr. Il ne sera plus affiché.",
            "Keep this password recovery key safe. It will only be shown once.",
          )}
        </p>
        <code>{code}</code>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              fail(t("Copié", "Copied"));
            } catch {
              fail(
                t(
                  "Sélectionne le code pour le copier.",
                  "Select the key to copy it.",
                ),
              );
            }
          }}
        >
          <Copy />
          {t("Copier", "Copy")}
        </button>
        {notice}
        <button
          className="primary"
          onClick={() => {
            fail("");
            save("");
            pick("login");
          }}
        >
          {t("Code sauvegardé · Connexion", "Saved · Sign in")}
        </button>
      </section>
    );
  if (account && mode !== "delete")
    return (
      <section className="accountPanel">
        {title}
        <p role="status">
          {cloud.busy ? t("Synchronisation…", "Syncing…") : cloud.status}
        </p>
        <button
          className="primary"
          disabled={cloud.busy}
          onClick={() => cloud.sync()}
        >
          <RefreshCw />
          {t("Synchroniser", "Sync now")}
        </button>
        <button disabled={cloud.busy} onClick={() => cloud.sync(true)}>
          <UserRound />
          {t(
            "Importer les temps invités de cet appareil",
            "Import guest times on this device",
          )}
        </button>
        <button
          onClick={async () => {
            await signOut();
            reload();
          }}
        >
          <LogOut />
          {t("Déconnexion", "Sign out")}
        </button>
        <details>
          <summary>{t("Gérer le compte", "Manage account")}</summary>
          <button onClick={() => pick("delete")}>{labels.delete}</button>
        </details>
      </section>
    );
  return (
    <section className="accountPanel">
      {title}
      {account ? (
        <p>
          {t(
            "Ton historique en ligne sera définitivement supprimé. Confirme avec ton mot de passe.",
            "Your online history will be permanently deleted. Confirm with your password.",
          )}
        </p>
      ) : (
        <div className="accountTabs">
          {(["login", "create"] as const).map((v) => (
            <button
              key={v}
              aria-pressed={mode === v}
              onClick={() => {
                pick(v);
                fail("");
              }}
            >
              {labels[v]}
            </button>
          ))}
        </div>
      )}
      <form
        key={mode}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          set(true);
          fail("");
          const fields = new FormData(e.currentTarget);
          try {
            const next = await authenticate(
              mode,
              username,
              String(fields.get("password")),
              String(fields.get("recovery") || ""),
            );
            if (next) save(next);
            else reload();
          } catch (err) {
            fail(accountError(err, t("fr", "en") === "fr"));
          } finally {
            set(false);
          }
        }}
      >
        {!account && (
          <label>
            {t("Identifiant", "Username")}
            <input
              autoComplete="username"
              value={username}
              required
              minLength={3}
              maxLength={24}
              pattern={namePattern}
              title={t(
                "3 à 24 lettres sans accent, chiffres, _ ou -",
                "3–24 letters, numbers, _ or -",
              )}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
        )}
        {mode === "reset" && (
          <label>
            {t("Code de secours", "Recovery key")}
            <input name="recovery" required autoComplete="off" />
          </label>
        )}
        <label>
          {mode === "reset"
            ? t("Nouveau mot de passe", "New password")
            : t("Mot de passe", "Password")}
          <input
            name="password"
            autoComplete={
              mode === "create" || mode === "reset"
                ? "new-password"
                : "current-password"
            }
            type="password"
            minLength={10}
            maxLength={72}
            required
            placeholder={t("10 caractères minimum", "10 characters minimum")}
          />
        </label>
        {notice}
        <button className="primary" disabled={busy}>
          <ShieldCheck />
          {busy
            ? "…"
            : mode === "login"
              ? t("Se connecter", "Sign in")
              : labels[mode]}
        </button>
      </form>
      {mode === "login" && (
        <button
          onClick={() => {
            fail("");
            pick("reset");
          }}
        >
          {t("Mot de passe oublié ?", "Forgot password?")}
        </button>
      )}
      {mode === "delete" && (
        <button onClick={() => pick("login")}>{t("Annuler", "Cancel")}</button>
      )}
      {!account && (
        <small>
          {t(
            "Les temps du compte sont privés et synchronisés en Europe. Les temps invités restent sur cet appareil jusqu’à leur import.",
            "Private account times sync in Europe. Guest times stay on this device until imported.",
          )}
        </small>
      )}
    </section>
  );
}
