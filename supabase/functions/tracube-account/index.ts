// Password verification, session issuance and password hashing belong to Auth.
// No mailbox or SMTP needed. The reserved address is never used for mail.
const host = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = {
  apikey: secret,
  Authorization: "Bearer " + secret,
  "Content-Type": "application/json",
};
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { headers, status });
async function digest(s: string) {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(s),
  );
  return Array.from(new Uint8Array(buf), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply({});
  if (req.method !== "POST" || Number(req.headers.get("content-length")) > 2048)
    return reply({ error: "request" }, 400);
  try {
    const { action, name, password, code } = await req.json();
    if (
      typeof name !== "string" ||
      !/^[a-z0-9][a-z0-9_-]{2,23}$/.test(name) ||
      typeof password !== "string" ||
      password.length < 10 ||
      new TextEncoder().encode(password).length > 72
    )
      return reply({ error: "invalid" }, 400);
    const email = name + "@users.tracube.invalid";
    const ip =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0] ||
      "local";
    const limit = await fetch(host + "/rest/v1/rpc/tracube_limit", {
      method: "POST",
      headers: admin,
      body: JSON.stringify({ bucket_id: await digest(secret + "|" + ip) }),
    });
    if (!limit.ok) return reply({ error: "server" }, 503);
    if (!(await limit.json())) return reply({ error: "limit" }, 429);
    const path = host + "/auth/v1/admin/users";
    const recovery = crypto.randomUUID().replaceAll("-", "");
    const app_metadata = { tracube: true, recovery: await digest(recovery) };
    if (action === "create") {
      const result = await fetch(path, {
        method: "POST",
        headers: admin,
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          app_metadata,
        }),
      });
      if (!result.ok)
        return reply(
          { error: result.status === 422 ? "taken" : "create" },
          409,
        );
      const data = await result.json();
      return reply({ code: data.id + "." + recovery });
    }
    if (
      action === "reset" &&
      typeof code === "string" &&
      /^[a-f\d-]{36}\.[a-f\d]{32}$/.test(code)
    ) {
      const [id, token] = code.split(".");
      const url = path + "/" + id;
      const result = await fetch(url, { headers: admin });
      if (result.ok) {
        const user = await result.json();
        if (
          user.email === email &&
          user.app_metadata?.recovery === (await digest(token))
        ) {
          const updated = await fetch(url, {
            method: "PUT",
            headers: admin,
            body: JSON.stringify({ password, app_metadata }),
          });
          if (updated.ok) return reply({ code: id + "." + recovery });
        }
      }
    }
    if (action === "delete") {
      // Re-authenticate here. The caller cannot supply another account's ID.
      const proof = await fetch(host + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: admin,
        body: JSON.stringify({ email, password }),
      });
      if (proof.ok) {
        const { user } = await proof.json();
        if (user?.email === email && user?.app_metadata?.tracube) {
          const result = await fetch(path + "/" + user.id, {
            method: "DELETE",
            headers: admin,
          });
          if (result.ok) return reply({ ok: true });
        }
      }
    }
    return reply({ error: "denied" }, 403);
  } catch {
    return reply({ error: "request" }, 400);
  }
});
