// Shared between the PWA, Windows and Android. The only embedded key is public.
import host from "./host.json";
type Login = {
  id: string;
  name: string;
  access: string;
  refresh: string;
  expires: number;
};
export type CloudRow = {
  id: string;
  edited: number;
  payload: {
    session?: string;
    solve?: unknown;
    web?: unknown;
    removed?: boolean;
    card?: unknown;
  };
};
export const authKey = "tracube.auth:" + host.url;
function current(): Login | undefined {
  try {
    const s = JSON.parse(localStorage.getItem(authKey) || "null");
    if (s && /^[a-f0-9-]{36}$/.test(s.id) && s.refresh && s.access) return s;
  } catch {
    /* guest */
  }
}
export const account = current();
export const scope = account ? "." + account.id : "";
export const keyFor = (key: string) => key + scope;
export const namePattern = "[a-zA-Z0-9][a-zA-Z0-9_\\-]{2,23}";
export type Action = "login" | "create" | "reset" | "delete";
const storage = () =>
  typeof localStorage === "undefined" ? null : localStorage;
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === authKey && current()?.id !== account?.id) location.reload();
  });
async function request(path: string, body?: unknown, auth?: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  const desktop = import.meta.env?.MODE === "windows";
  try {
    const res = await fetch((desktop ? "/_tracube" : host.url) + path, {
      method: body ? "POST" : "GET",
      headers: {
        ...(desktop ? { "X-Tracube-Client": "desktop" } : { apikey: host.key }),
        "Content-Type": "application/json",
        ...(auth ? { Authorization: "Bearer " + auth } : {}),
        ...(path.startsWith("/rest") && body
          ? { Prefer: "resolution=merge-duplicates,return=minimal" }
          : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
    });
    const raw = await res.text();
    let data;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      throw Error("server");
    }
    if (!res.ok)
      throw Error(
        path.endsWith("grant_type=refresh_token") && res.status === 400
          ? "expired"
          : path.endsWith("grant_type=password") && res.status === 400
            ? "invalid_grant"
            : res.status === 429
              ? "limit"
              : res.status === 401
                ? "expired"
                : data?.error || "server",
      );
    return data;
  } catch (e) {
    if (controller.signal.aborted) throw Error("timeout");
    if (e instanceof TypeError) throw Error("network");
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}
function saveSession(
  data: {
    user: { id: string };
    access_token: string;
    refresh_token: string;
    expires_in: number;
  },
  name: string,
) {
  if (!data?.user?.id || !data?.refresh_token) throw Error("auth");
  const session: Login = {
    id: data.user.id,
    name,
    access: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + 1000 * data.expires_in,
  };
  localStorage.setItem(authKey, JSON.stringify(session));
  return session;
}
export async function authenticate(
  action: Action,
  user: string,
  password: string,
  code = "",
) {
  const name = user.trim().toLowerCase();
  if (
    !new RegExp("^" + namePattern + "$").test(name) ||
    password.length < 10 ||
    new TextEncoder().encode(password).length > 72
  )
    throw Error("invalid");
  if (action !== "login") {
    const result = await request("/functions/v1/tracube-account", {
      action,
      name,
      password,
      code: code.trim(),
    });
    if (action === "delete") {
      localStorage.removeItem(authKey);
      return;
    }
    // Require an explicit acknowledgement of the one-time recovery key.
    if (!result.code) throw Error("server");
    return result.code as string;
  }
  const data = await request("/auth/v1/token?grant_type=password", {
    email: name + "@users.tracube.invalid",
    password,
  });
  saveSession(data, name);
}
async function token(refresh = false) {
  const operation = async () => {
    const session = current();
    if (!session || session.id !== account?.id) throw Error("expired");
    if (!refresh && session.expires > Date.now() + 60000) return session.access;
    const data = await request("/auth/v1/token?grant_type=refresh_token", {
      refresh_token: session.refresh,
    });
    if (current()?.id !== session.id || data.user.id !== session.id)
      throw Error("expired");
    return saveSession(data, session.name).access;
  };
  return navigator.locks
    ? navigator.locks.request(authKey, operation)
    : operation();
}
export async function signOut() {
  const session = current();
  localStorage.removeItem(authKey);
  if (session)
    await request("/auth/v1/logout?scope=local", {}, session.access).catch(
      () => {},
    );
}
export function accountError(e: unknown, fr = true) {
  const key =
    e instanceof DOMException ? e.name : e instanceof Error ? e.message : "";
  const messages: Record<string, string[]> = {
    network: [
      "Serveur de comptes injoignable. Vérifie ta connexion et réessaie.",
      "Cannot reach the account server. Check your connection and try again.",
    ],
    timeout: [
      "Le serveur met trop de temps à répondre. Réessaie.",
      "The server took too long to respond. Try again.",
    ],
    server: [
      "Service de comptes temporairement indisponible.",
      "Account service temporarily unavailable.",
    ],
    QuotaExceededError: [
      "Espace local insuffisant pour enregistrer la connexion.",
      "Not enough storage to save your session.",
    ],
    invalid: [
      "Vérifie le pseudo et la longueur du mot de passe.",
      "Check your username and password length.",
    ],
    taken: ["Ce pseudo est indisponible.", "This username is unavailable."],
    limit: [
      "Trop de tentatives. Réessaie plus tard.",
      "Too many attempts. Try later.",
    ],
    invalid_grant: [
      "Pseudo ou mot de passe incorrect.",
      "Incorrect username or password.",
    ],
    denied: [
      "Vérifie ton mot de passe ou ton code de secours.",
      "Check the password or recovery key.",
    ],
    expired: [
      "Reconnecte-toi pour reprendre la synchronisation.",
      "Sign in again to sync.",
    ],
  };
  return (messages[key] ?? [
    "Connexion impossible. Les temps restent sur cet appareil.",
    "Unable to connect. Times remain on this device.",
  ])[fr ? 0 : 1];
}
const removedKey = keyFor("tracube.removed");
export function markRemoved(id?: string, edited = Date.now()) {
  if (!account || !id) return;
  const deleted = JSON.parse(localStorage.getItem(removedKey) || "{}");
  deleted[id] = edited;
  localStorage.setItem(removedKey, JSON.stringify(deleted));
}
export function deletions(): CloudRow[] {
  return Object.entries<number>(
    storage()?.getItem(removedKey)
      ? JSON.parse(localStorage.getItem(removedKey)!)
      : {},
  ).map(([id, edited]) => ({ id, edited, payload: { removed: true } }));
}
// Read compact metadata, then only the missing timelines. Conflict resolution
// is enforced again on the server to cover simultaneous uploads.
export async function reconcile(
  rows: CloudRow[],
  prepare?: (delta: CloudRow[]) => Promise<void>,
) {
  if (!account) throw Error("expired");
  const owner = account.id;
  let access = await token();
  const rest = async (query: string, body?: unknown) => {
    if (current()?.id !== owner) throw Error("expired");
    const path = "/rest/v1/tracube_solves?" + query;
    try {
      return await request(path, body, access);
    } catch (e) {
      if (!(e instanceof Error) || e.message !== "expired") throw e;
      access = await token(true);
      return request(path, body, access);
    }
  };
  const local = new Map<string, CloudRow>();
  for (const r of [...rows, ...deletions()])
    if ((local.get(r.id)?.edited ?? -1) < r.edited) local.set(r.id, r);
  const remote = new Map<string, number>();
  for (let offset = 0; ; offset += 500) {
    const head = await rest(
      "select=id,edited&order=seq.asc&limit=500&offset=" + offset,
    );
    if (!Array.isArray(head)) throw Error();
    for (const r of head)
      if (/^(m|w)-[A-Za-z0-9_-]{1,100}$/.test(r.id))
        remote.set(r.id, Number(r.edited));
    if (head.length < 500) break;
  }
  const pull = [...remote]
    .filter(([id, time]) => time > (local.get(id)?.edited ?? -1))
    .map(([id]) => id);
  const push = [...local.values()].filter(
    (r) => r.edited > (remote.get(r.id) ?? -1),
  );
  if (push.length && prepare) await prepare(push);
  const updates: CloudRow[] = [];
  for (let i = 0; i < pull.length; i += 40) {
    const data = await rest(
      "select=id,edited,payload&id=in.(" +
        pull.slice(i, i + 40).join(",") +
        ")",
    );
    updates.push(...data);
  }
  for (let i = 0; i < push.length; i += 40) {
    await rest(
      "on_conflict=owner,id",
      push.slice(i, i + 40).map((r) => ({ ...r, owner })),
    );
  }
  if (current()?.id !== owner) throw Error("expired");
  return { updates, sent: push.length };
}
