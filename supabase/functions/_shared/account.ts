import { json } from "./http.ts";
import { admin, userFrom } from "./supa.ts";

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;

function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "unknown";
}

/** Signup (no session yet) and account deletion. */
export async function accountAction(req: Request, body: Record<string, unknown>): Promise<Response> {
  const sa = admin();

  if (body.action === "signup") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const name = String(body.name ?? "").trim().slice(0, 80);
    const locale = ["kk", "ru", "en"].includes(String(body.locale)) ? String(body.locale) : "ru";
    if (!EMAIL.test(email)) return json({ ok: false, error: "email" }, 400);
    if (password.length < 8 || password.length > 128) return json({ ok: false, error: "weak" }, 400);

    const ip = clientIp(req);
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await sa.from("signup_attempts").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", since);
    if ((count ?? 0) >= 8) return json({ ok: false, error: "rate" }, 429);
    await sa.from("signup_attempts").insert({ ip });

    // Created already confirmed: Oyla doesn't send emails during the pilot.
    const { error } = await sa.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name, locale } });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already") || msg.includes("exists") || msg.includes("registered")) return json({ ok: false, error: "exists" }, 409);
      if (msg.includes("password")) return json({ ok: false, error: "weak" }, 400);
      console.error("signup", error.message);
      return json({ ok: false, error: "error" }, 500);
    }
    return json({ ok: true });
  }

  if (body.action === "delete") {
    const who = await userFrom(req);
    if (!who) return json({ ok: false, error: "auth" }, 401);
    const uid = who.user.id;
    const { data: owned } = await sa.from("children").select("id").eq("owner_id", uid);
    for (const c of (owned as { id: string }[]) ?? []) {
      const { data: files } = await sa.storage.from("documents").list(c.id, { limit: 1000 });
      if (files?.length) await sa.storage.from("documents").remove(files.map((f) => `${c.id}/${f.name}`));
    }
    const { error } = await sa.auth.admin.deleteUser(uid);
    if (error) {
      console.error("delete", error.message);
      return json({ ok: false, error: "error" }, 500);
    }
    return json({ ok: true });
  }

  return json({ ok: false, error: "action" }, 400);
}
