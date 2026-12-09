import { cors, json, preflight } from "../_shared/http.ts";
import { admin, asUser, userFrom, type DB } from "../_shared/supa.ts";
import { complete, guard, stream, type Msg } from "../_shared/claude.ts";
import { extractDocument, fileNote, weeklyInsight } from "../_shared/core.ts";
import { accountAction } from "../_shared/account.ts";
import { childContext } from "../_shared/context.ts";
import {
  assistantSystem,
  briefSystem,
  crisisText,
  patternsSystem,
  reportSystem,
  type Lang,
} from "../_shared/prompts.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUDIENCE: Record<string, string> = {
  teacher: "the child's teacher / school",
  tutor: "the child's tutor",
  psychologist: "the school psychologist",
  pmpk: "a psychological-medical-pedagogical consultation (ПМПК) review",
  specialist: "a specialist working with the child",
  family: "the family's own records",
};

type Access = { role: string; can_add: boolean; can_view_docs: boolean; can_view_story: boolean };

async function access(db: DB, childId: string): Promise<(Access & { family: boolean }) | null> {
  const { data } = await db.rpc("my_children");
  const row = ((data as (Access & { id: string })[]) ?? []).find((c) => c.id === childId);
  if (!row) return null;
  return { ...row, family: row.role === "owner" || row.role === "parent" };
}

const fail = (error: string, status = 400) => json({ ok: false, error }, status);

Deno.serve(async (req) => {
  const pf = preflight(req);
  if (pf) return pf;
  if (req.method !== "POST") return fail("method", 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("bad_json");
  }
  const action = String(body.action ?? "");
  if (action === "signup" || action === "delete") return accountAction(req, body);

  const who = await userFrom(req);
  if (!who) return fail("auth", 401);
  const uid = who.user.id;
  const db = asUser(who.auth);
  const sa = admin();
  const { data: prof } = await db.from("profiles").select("locale").eq("id", uid).maybeSingle();
  const lang = ((prof?.locale as Lang) ?? "ru") as Lang;

  const childId = typeof body.child_id === "string" && UUID.test(body.child_id) ? body.child_id : null;
  const needGuard = async () => {
    const g = await guard(sa, uid);
    if (g === "ok") return null;
    return fail(g === "daily_limit" ? "daily_limit" : g === "budget" ? "budget" : "unavailable", 429);
  };

  try {
    switch (action) {
      case "capture": {
        if (!childId) return fail("child");
        const text = String(body.text ?? "").trim();
        if (!text || text.length > 8000) return fail("text");
        const acc = await access(db, childId);
        if (!acc || !(acc.family || acc.can_add)) return fail("forbidden", 403);
        const source = body.source === "voice" ? "voice" : "web";
        const r = await fileNote({ db, sa, userId: uid, childId, text, isPrivate: acc.family && body.is_private === true, source, useAI: true });
        return json({
          ok: true,
          entry: r.entry,
          reminders: r.reminders,
          ai: r.ai,
          ai_error: r.aiError,
          crisis: r.intent === "crisis" ? crisisText(lang) : null,
        });
      }

      case "chat": {
        if (!childId) return fail("child");
        const message = String(body.message ?? "").trim();
        if (!message || message.length > 4000) return fail("text");
        const acc = await access(db, childId);
        if (!acc?.family) return fail("forbidden", 403);
        const blocked = await needGuard();
        if (blocked) return blocked;
        const ctx = await childContext(db, childId, { notes: 30 });
        const { data: hist } = await db
          .from("chat_messages")
          .select("role, content")
          .eq("user_id", uid)
          .eq("child_id", childId)
          .order("created_at", { ascending: false })
          .limit(12);
        // Keep only answered turns, so a question that failed earlier does not leak into this answer.
        const rows = ((hist as Msg[]) ?? []).reverse();
        const history: Msg[] = [];
        for (let i = 0; i + 1 < rows.length; i++) {
          if (rows[i].role === "user" && rows[i + 1].role === "assistant") {
            history.push(rows[i], rows[i + 1]);
            i++;
          }
        }
        await sa.from("chat_messages").insert({ user_id: uid, child_id: childId, role: "user", content: message, channel: "web" });
        const s = await stream({
          db: sa,
          userId: uid,
          kind: "chat",
          tier: "smart",
          system: [
            { type: "text", text: assistantSystem(lang) },
            { type: "text", text: ctx?.text ?? "CHILD CONTEXT: none", cache_control: { type: "ephemeral" } },
          ],
          messages: [...history, { role: "user", content: message }],
          maxTokens: 1300,
          onDone: async (text) => {
            if (text) await sa.from("chat_messages").insert({ user_id: uid, child_id: childId, role: "assistant", content: text, channel: "web" });
          },
        });
        return new Response(s, { headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      }

      case "extract_document": {
        const docId = typeof body.document_id === "string" && UUID.test(body.document_id) ? body.document_id : null;
        if (!docId) return fail("document");
        const { data: doc } = await db.from("documents").select("child_id").eq("id", docId).maybeSingle();
        if (!doc) return fail("not_found", 404);
        const acc = await access(db, doc.child_id);
        if (!acc?.family) return fail("forbidden", 403);
        const blocked = await needGuard();
        if (blocked) {
          await sa.from("documents").update({ status: "failed" }).eq("id", docId);
          return blocked;
        }
        const saved = await extractDocument({ sa, userId: uid, docId, lang });
        return json({ ok: true, document: saved });
      }

      case "meeting_brief": {
        const mid = typeof body.meeting_id === "string" && UUID.test(body.meeting_id) ? body.meeting_id : null;
        if (!mid) return fail("meeting");
        const { data: m } = await db.from("meetings").select("*").eq("id", mid).maybeSingle();
        if (!m) return fail("not_found", 404);
        const blocked = await needGuard();
        if (blocked) return blocked;
        const ctx = await childContext(db, m.child_id, { notes: 40 });
        const meeting = `MEETING\nTopic: ${m.title}\nWith: ${m.with_whom ?? "-"} (${m.role ?? "-"})\nWhen: ${m.starts_at}\nWhere: ${m.place ?? "-"}\nWhat the parent wants to discuss: ${m.notes ?? "-"}`;
        const brief = await complete({
          db: sa,
          userId: uid,
          kind: "brief",
          tier: "smart",
          system: briefSystem(lang),
          messages: [{ role: "user", content: `${meeting}\n\n${ctx?.text ?? ""}` }],
          maxTokens: 1600,
        });
        await db.from("meetings").update({ brief, brief_at: new Date().toISOString() }).eq("id", mid);
        return json({ ok: true, brief });
      }

      case "report": {
        if (!childId) return fail("child");
        const acc = await access(db, childId);
        if (!acc?.family) return fail("forbidden", 403);
        const audience = AUDIENCE[String(body.audience)] ? String(body.audience) : "teacher";
        const rlang = (["kk", "ru", "en"].includes(String(body.lang)) ? body.lang : lang) as Lang;
        const from = typeof body.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.from) ? body.from : null;
        const to = typeof body.to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.to) ? body.to : null;
        const blocked = await needGuard();
        if (blocked) return blocked;
        const ctx = await childContext(db, childId, {
          notes: 120,
          since: from ? new Date(`${from}T00:00:00+05:00`).toISOString() : undefined,
          until: to ? new Date(`${to}T23:59:59+05:00`).toISOString() : undefined,
          includePrivate: audience === "family",
        });
        const content = await complete({
          db: sa,
          userId: uid,
          kind: "report",
          tier: "smart",
          system: reportSystem(rlang, AUDIENCE[audience]),
          messages: [{ role: "user", content: `Period: ${from ?? "start"} — ${to ?? "today"}\n\n${ctx?.text ?? ""}` }],
          maxTokens: 2600,
        });
        const { data: report } = await sa
          .from("reports")
          .insert({ child_id: childId, audience, period_from: from, period_to: to, lang: rlang, content, created_by: uid })
          .select("*")
          .single();
        return json({ ok: true, report });
      }

      case "patterns": {
        if (!childId) return fail("child");
        const acc = await access(db, childId);
        if (!acc?.family) return fail("forbidden", 403);
        const blocked = await needGuard();
        if (blocked) return blocked;
        const ctx = await childContext(db, childId, { notes: 80, since: new Date(Date.now() - 60 * 86400_000).toISOString() });
        const content = await complete({
          db: sa,
          userId: uid,
          kind: "patterns",
          tier: "smart",
          system: patternsSystem(lang),
          messages: [{ role: "user", content: ctx?.text ?? "" }],
          maxTokens: 1400,
        });
        return json({ ok: true, content });
      }

      case "weekly_insight": {
        if (!childId) return fail("child");
        const acc = await access(db, childId);
        if (!acc?.family) return fail("forbidden", 403);
        const blocked = await needGuard();
        if (blocked) return blocked;
        const content = await weeklyInsight({ db, sa, userId: uid, childId, lang });
        if (!content) return fail("no_notes");
        return json({ ok: true, content });
      }

      default:
        return fail("action");
    }
  } catch (e) {
    console.error(action, e);
    return fail("error", 500);
  }
});
