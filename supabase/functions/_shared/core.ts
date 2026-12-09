import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import type { DB } from "./supa.ts";
import { complete, guard, parseJson, type Block, type Msg } from "./claude.ts";
import { childContext } from "./context.ts";
import { assistantSystem, captureSystem, CATEGORIES, documentSystem, insightSystem, type Lang } from "./prompts.ts";

export const DOC_TYPES = ["pmpk", "iup", "characteristic", "school_letter", "tutor_plan", "certificate", "other"];

export function weekStartAlmaty() {
  const d = new Date(Date.now() + 5 * 3600_000);
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  d.setUTCHours(0, 0, 0, 0);
  return { date: d.toISOString().slice(0, 10), iso: new Date(d.getTime() - 5 * 3600_000).toISOString() };
}

export function validIso(v: unknown, minMs: number, maxMs: number) {
  if (typeof v !== "string") return null;
  const t = Date.parse(v);
  if (!Number.isFinite(t) || t < minMs || t > maxMs) return null;
  return new Date(t).toISOString();
}

type Capture = {
  intent?: string;
  category?: string;
  summary?: string;
  helped?: string | null;
  tags?: unknown;
  occurred_at?: string | null;
  reminders?: { title?: string; due_at?: string }[];
};

/** Files a quick note. Shared with the Telegram bot. */
export async function fileNote(opts: {
  db: DB; // writes as this client
  sa: DB;
  userId: string;
  childId: string;
  text: string;
  isPrivate: boolean;
  source: "web" | "telegram" | "voice";
  useAI: boolean;
  /** When set, notes classified with another intent are returned without saving. */
  saveIntents?: string[];
}) {
  let parsed: Capture | null = null;
  let aiError: string | null = null;
  if (opts.useAI) {
    const g = await guard(opts.sa, opts.userId);
    if (g === "ok") {
      try {
        const { data: kid } = await opts.sa.from("children").select("name").eq("id", opts.childId).maybeSingle();
        const out = await complete({
          db: opts.sa,
          userId: opts.userId,
          kind: "capture",
          tier: "fast",
          system: captureSystem(),
          messages: [{ role: "user", content: `Child's name: ${kid?.name ?? "unknown"}\n\nMessage:\n${opts.text.slice(0, 6000)}` }],
          maxTokens: 700,
        });
        parsed = parseJson<Capture>(out);
        if (!parsed) aiError = "error";
      } catch (e) {
        console.error("capture", e);
        aiError = "error";
      }
    } else aiError = g === "daily_limit" ? "limit" : g === "budget" ? "budget" : "error";
  }

  if (parsed && opts.saveIntents && !opts.saveIntents.includes(parsed.intent ?? "note")) {
    return { entry: null, reminders: [], intent: parsed.intent ?? "note", ai: true, aiError: null };
  }

  const now = Date.now();
  const category = parsed && (CATEGORIES as readonly string[]).includes(parsed.category ?? "") ? parsed.category! : "other";
  const tags = Array.isArray(parsed?.tags) ? (parsed!.tags as unknown[]).filter((t) => typeof t === "string").slice(0, 4).map((t) => (t as string).slice(0, 30)) : [];
  const occurred = validIso(parsed?.occurred_at, now - 30 * 86400_000, now + 3600_000) ?? new Date().toISOString();
  const { data: entry, error } = await opts.db
    .from("entries")
    .insert({
      child_id: opts.childId,
      author_id: opts.userId,
      body: opts.text.slice(0, 8000),
      summary: parsed?.summary ? String(parsed.summary).slice(0, 600) : null,
      helped: parsed?.helped ? String(parsed.helped).slice(0, 300) : null,
      category,
      tags,
      occurred_at: occurred,
      is_private: opts.isPrivate,
      source: opts.source,
      ai_processed: !!parsed,
    })
    .select("id, category, summary")
    .single();
  if (error || !entry) throw new Error(`entry insert: ${error?.message}`);

  const reminders: { title: string; due_at: string }[] = [];
  for (const r of (parsed?.reminders ?? []).slice(0, 3)) {
    const due = validIso(r?.due_at, now - 3600_000, now + 366 * 86400_000);
    const title = typeof r?.title === "string" ? r.title.trim().slice(0, 300) : "";
    if (!due || !title) continue;
    const { error: re } = await opts.db.from("reminders").insert({
      child_id: opts.childId,
      user_id: opts.userId,
      title,
      due_at: due,
      entry_id: entry.id,
    });
    if (!re) reminders.push({ title, due_at: due });
  }
  return { entry, reminders, intent: parsed?.intent ?? "note", ai: !!parsed, aiError };
}

/** Assistant answer without streaming (used by the bot). */
export async function answer(opts: { db: DB; sa: DB; userId: string; childId: string; lang: Lang; question: string; channel: "web" | "telegram" }) {
  const ctx = await childContext(opts.db, opts.childId, { notes: 30 });
  const { data: hist } = await opts.db
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", opts.userId)
    .eq("child_id", opts.childId)
    .order("created_at", { ascending: false })
    .limit(10);
  const history = ((hist as Msg[]) ?? []).reverse();
  const text = await complete({
    db: opts.sa,
    userId: opts.userId,
    kind: "chat",
    tier: "smart",
    system: [
      { type: "text", text: assistantSystem(opts.lang) },
      { type: "text", text: ctx?.text ?? "CHILD CONTEXT: none", cache_control: { type: "ephemeral" } },
    ],
    messages: [...history, { role: "user", content: opts.question.slice(0, 4000) }],
    maxTokens: 1300,
  });
  await opts.sa.from("chat_messages").insert([
    { user_id: opts.userId, child_id: opts.childId, role: "user", content: opts.question.slice(0, 4000), channel: opts.channel },
    { user_id: opts.userId, child_id: opts.childId, role: "assistant", content: text, channel: opts.channel },
  ]);
  return text;
}

export async function extractDocument(opts: { sa: DB; userId: string; docId: string; lang: Lang }) {
  const { sa } = opts;
  const { data: doc } = await sa.from("documents").select("id, child_id, file_path, mime, title").eq("id", opts.docId).maybeSingle();
  if (!doc) throw new Error("doc not found");
  await sa.from("documents").update({ status: "processing" }).eq("id", doc.id);
  try {
    const file = await sa.storage.from("documents").download(doc.file_path);
    if (file.error || !file.data) throw new Error("download");
    const bytes = new Uint8Array(await file.data.arrayBuffer());
    if (bytes.byteLength > 10 * 1024 * 1024) throw new Error("too big");
    const mime = doc.mime ?? file.data.type;
    const b64 = encodeBase64(bytes);
    const block: Block =
      mime === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } }
        : { type: "image", source: { type: "base64", media_type: ["image/png", "image/webp", "image/gif"].includes(mime) ? mime : "image/jpeg", data: b64 } };
    const out = await complete({
      db: sa,
      userId: opts.userId,
      kind: "document",
      tier: "fast",
      system: documentSystem(opts.lang),
      messages: [{ role: "user", content: [block, { type: "text", text: "Read this document and return the JSON." }] }],
      maxTokens: 1800,
    });
    const p = parseJson<{
      doc_type?: string;
      title?: string;
      issued_on?: string | null;
      issuer?: string | null;
      summary?: string;
      key_points?: unknown;
      action_items?: unknown;
      next_review?: string | null;
    }>(out);
    if (!p) throw new Error("parse");
    const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 6).map((x) => (x as string).slice(0, 400)) : []);
    const update = {
      doc_type: DOC_TYPES.includes(p.doc_type ?? "") ? p.doc_type : "other",
      title: (p.title && String(p.title).slice(0, 200)) || doc.title,
      issued_on: date(p.issued_on),
      issuer: p.issuer ? String(p.issuer).slice(0, 200) : null,
      summary: p.summary ? String(p.summary).slice(0, 1200) : null,
      key_points: list(p.key_points),
      action_items: list(p.action_items),
      next_review: date(p.next_review),
      status: "ready",
    };
    const { data: saved } = await sa.from("documents").update(update).eq("id", doc.id).select("*").single();
    if (update.next_review) {
      const due = new Date(`${update.next_review}T09:00:00+05:00`).getTime() - 14 * 86400_000;
      if (due > Date.now()) {
        await sa.from("reminders").insert({
          child_id: doc.child_id,
          user_id: opts.userId,
          title: `${update.title}: ${opts.lang === "kk" ? "қайта қарау" : opts.lang === "en" ? "review" : "пересмотр"} ${update.next_review}`,
          due_at: new Date(due).toISOString(),
        });
      }
    }
    return saved;
  } catch (e) {
    console.error("extract", e);
    await sa.from("documents").update({ status: "failed" }).eq("id", doc.id);
    throw e;
  }
}

export async function weeklyInsight(opts: { db: DB; sa: DB; userId: string | null; childId: string; lang: Lang }) {
  const ws = weekStartAlmaty();
  const ctx = await childContext(opts.db, opts.childId, { notes: 60, since: ws.iso });
  if (!ctx || ctx.notesCount === 0) return null;
  const content = await complete({
    db: opts.sa,
    userId: opts.userId,
    kind: "insight",
    tier: "smart",
    system: insightSystem(opts.lang),
    messages: [{ role: "user", content: ctx.text }],
    maxTokens: 700,
  });
  await opts.sa.from("insights").upsert({ child_id: opts.childId, week_start: ws.date, content }, { onConflict: "child_id,week_start" });
  return content;
}

