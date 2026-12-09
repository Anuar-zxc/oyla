import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import { admin, config, type DB } from "../_shared/supa.ts";
import { guard } from "../_shared/claude.ts";
import { answer, extractDocument, fileNote, weeklyInsight } from "../_shared/core.ts";
import { crisisText, type Lang } from "../_shared/prompts.ts";
import { BOT, f } from "../_shared/bot-i18n.ts";
import { downloadFile, esc, fmtWhen, mdToTg, send, tg, typing, type Button } from "../_shared/tg.ts";
import { runCron } from "../_shared/cron.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

type Profile = {
  id: string;
  display_name: string | null;
  locale: Lang;
  telegram_chat_id: number | null;
  tg_active_child: string | null;
  tg_state: { await?: string } | null;
};
type Kid = { child_id: string; role: string; can_add: boolean; name: string; family: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GEMINI = Deno.env.get("GEMINI_API_KEY") ?? "";
const LANGS: Lang[] = ["kk", "ru", "en"];
const LANG_LABEL: Record<Lang, string> = { kk: "Қазақша", ru: "Русский", en: "English" };

async function profileByChat(sa: DB, chatId: number) {
  const { data } = await sa
    .from("profiles")
    .select("id, display_name, locale, telegram_chat_id, tg_active_child, tg_state")
    .eq("telegram_chat_id", chatId)
    .maybeSingle();
  return data as Profile | null;
}

async function kidsOf(sa: DB, userId: string): Promise<Kid[]> {
  const { data } = await sa.from("child_members").select("child_id, role, can_add, children(name)").eq("user_id", userId).order("created_at");
  return ((data as unknown as { child_id: string; role: string; can_add: boolean; children: { name: string } | null }[]) ?? []).map((r) => ({
    child_id: r.child_id,
    role: r.role,
    can_add: r.can_add,
    name: r.children?.name ?? "—",
    family: r.role === "owner" || r.role === "parent",
  }));
}

async function activeKid(sa: DB, p: Profile): Promise<Kid | null> {
  const kids = await kidsOf(sa, p.id);
  return kids.find((k) => k.child_id === p.tg_active_child) ?? kids[0] ?? null;
}

async function setState(sa: DB, userId: string, state: Record<string, unknown>) {
  await sa.from("profiles").update({ tg_state: state }).eq("id", userId);
}

async function siteUrl(sa: DB) {
  return (await config(sa, "site_url", "https://oyla.vercel.app")).replace(/\/$/, "");
}

function langPicker(prefix: string): Button[][] {
  return [LANGS.map((l) => ({ text: LANG_LABEL[l], callback_data: `${prefix}:${l}` }))];
}

// --- Creating an account from Telegram ------------------------------------------------
async function createTgAccount(sa: DB, chatId: number, from: { first_name?: string; username?: string }, lang: Lang) {
  const email = `tg${chatId}@users.oyla.invalid`;
  const password = crypto.randomUUID() + crypto.randomUUID();
  let uid: string | null = null;
  const { data, error } = await sa.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: (from.first_name ?? "").slice(0, 80) || "Parent", locale: lang, telegram: true },
  });
  if (data?.user) uid = data.user.id;
  else if (error) {
    // Already created earlier (e.g. unlinked later): find it again.
    const { data: list } = await sa.auth.admin.listUsers({ page: 1, perPage: 1000 });
    uid = list?.users.find((u) => u.email === email)?.id ?? null;
    if (!uid) throw error;
  }
  await sa.from("profiles").update({ telegram_chat_id: null }).eq("telegram_chat_id", chatId);
  await sa
    .from("profiles")
    .update({ telegram_chat_id: chatId, telegram_username: from.username ?? null, locale: lang, tg_state: { await: "child_name" } })
    .eq("id", uid);
  return uid!;
}

// --- Notes and questions -----------------------------------------------------------------
async function onText(sa: DB, chatId: number, p: Profile, raw: string, source: "telegram" | "voice") {
  const t = BOT[p.locale];
  const kid = await activeKid(sa, p);
  if (!kid) return send(chatId, t.noChild);
  if (!(kid.family || kid.can_add)) return send(chatId, t.noAdd);

  const forcedQuestion = raw.startsWith("?") || raw.startsWith("/ask");
  const text = raw.replace(/^\/ask(@\w+)?\s*/, "").replace(/^\?\s*/, "").trim();
  if (!text) return send(chatId, t.help);
  await typing(chatId);

  if (forcedQuestion && kid.family) return ask(sa, chatId, p, kid, text);

  const r = await fileNote({
    db: sa,
    sa,
    userId: p.id,
    childId: kid.child_id,
    text,
    isPrivate: false,
    source: source === "voice" ? "voice" : "telegram",
    useAI: true,
    saveIntents: kid.family ? ["note"] : ["note", "question"],
  });
  if (r.intent === "crisis" && !r.entry) return send(chatId, esc(crisisText(p.locale)));
  if (r.intent === "question" && !r.entry) return ask(sa, chatId, p, kid, text);
  if (!r.entry) return send(chatId, t.error);

  const lines: string[] = [];
  if (r.ai) {
    lines.push(f(t.savedIn, { category: t.categories[r.entry.category] ?? r.entry.category }));
    if (r.entry.summary) lines.push(`<i>${esc(r.entry.summary)}</i>`);
  } else {
    lines.push(r.aiError === "limit" ? t.limit : r.aiError === "budget" ? t.budget : t.savedPlain);
  }
  for (const rem of r.reminders) lines.push(esc(f(t.reminder, { title: rem.title, when: fmtWhen(rem.due_at, p.locale) })));
  const buttons: Button[][] = [[{ text: t.btnUndo, callback_data: `undo:${r.entry.id}` }]];
  if (kid.family) buttons[0].push({ text: t.btnWasQuestion, callback_data: `ask:${r.entry.id}` });
  return send(chatId, lines.join("\n"), buttons);
}

async function ask(sa: DB, chatId: number, p: Profile, kid: Kid, question: string) {
  const t = BOT[p.locale];
  if (!kid.family) return send(chatId, t.familyOnlyQ);
  const g = await guard(sa, p.id);
  if (g !== "ok") return send(chatId, g === "daily_limit" ? t.limit : g === "budget" ? t.budget : t.error);
  await typing(chatId);
  const text = await answer({ db: sa, sa, userId: p.id, childId: kid.child_id, lang: p.locale, question, channel: "telegram" });
  return send(chatId, mdToTg(text));
}

// --- Documents ------------------------------------------------------------------------------
async function onDocument(sa: DB, chatId: number, p: Profile, fileId: string, mime: string, size: number | undefined, name: string | undefined) {
  const t = BOT[p.locale];
  const kid = await activeKid(sa, p);
  if (!kid) return send(chatId, t.noChild);
  if (!kid.family) return send(chatId, t.docFamilyOnly);
  if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(mime)) return send(chatId, t.docBadType);
  if (size && size > 10 * 1024 * 1024) return send(chatId, t.docTooBig);
  await send(chatId, t.docReading);
  await typing(chatId, "upload_document");
  const file = await downloadFile(fileId);
  if (!file || file.bytes.byteLength > 10 * 1024 * 1024) return send(chatId, t.docTooBig);
  const ext = mime === "application/pdf" ? "pdf" : mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const path = `${kid.child_id}/${crypto.randomUUID()}.${ext}`;
  const up = await sa.storage.from("documents").upload(path, file.bytes, { contentType: mime });
  if (up.error) return send(chatId, t.error);
  const title = (name ?? "").replace(/\.[^.]+$/, "").slice(0, 200) || "Telegram";
  const { data: doc } = await sa
    .from("documents")
    .insert({ child_id: kid.child_id, uploaded_by: p.id, title, file_path: path, mime, size_bytes: file.bytes.byteLength })
    .select("id")
    .single();
  if (!doc) return send(chatId, t.error);
  const g = await guard(sa, p.id);
  if (g !== "ok") {
    await sa.from("documents").update({ status: "failed" }).eq("id", doc.id);
    return send(chatId, g === "daily_limit" ? t.limit : t.budget);
  }
  try {
    const saved = await extractDocument({ sa, userId: p.id, docId: doc.id, lang: p.locale });
    const lines = [f(t.docSaved, { title: esc(saved.title) })];
    if (saved.summary) lines.push("", esc(saved.summary));
    for (const k of (saved.key_points as string[]) ?? []) lines.push(`• ${esc(k)}`);
    if ((saved.action_items as string[])?.length) {
      lines.push("");
      for (const a of saved.action_items as string[]) lines.push(`→ ${esc(a)}`);
    }
    return send(chatId, lines.join("\n"));
  } catch {
    return send(chatId, t.docFailed);
  }
}

// --- Voice (optional, needs GEMINI_API_KEY) --------------------------------------------------
async function transcribe(bytes: Uint8Array, mime: string): Promise<string | null> {
  if (!GEMINI) return null;
  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { inline_data: { mime_type: mime, data: encodeBase64(bytes) } },
            { text: "Transcribe this voice message verbatim. It may be in Kazakh, Russian or English, or mixed. Output only the transcript." },
          ],
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body?.candidates?.[0]?.content?.parts?.map((x: { text?: string }) => x.text ?? "").join("").trim() || null;
}

// --- Commands ----------------------------------------------------------------------------------
async function onCommand(sa: DB, chatId: number, p: Profile, cmd: string) {
  const t = BOT[p.locale];
  switch (cmd) {
    case "/help":
      return send(chatId, t.help);
    case "/sos":
      return send(chatId, `${t.sosSteps}\n\n${esc(crisisText(p.locale))}`);
    case "/lang":
      return send(chatId, "Тіл · Язык · Language", langPicker("setlang"));
    case "/new":
      await setState(sa, p.id, { await: "child_name" });
      return send(chatId, t.askChildName);
    case "/child": {
      const kids = await kidsOf(sa, p.id);
      if (!kids.length) return send(chatId, t.noChild);
      return send(
        chatId,
        t.chooseChild,
        kids.map((k) => [{ text: `${k.child_id === p.tg_active_child ? "● " : ""}${k.name}`, callback_data: `child:${k.child_id}` }]),
      );
    }
    case "/web": {
      const { data: u } = await sa.auth.admin.getUserById(p.id);
      const email = u?.user?.email;
      if (!email) return send(chatId, t.error);
      const { data, error } = await sa.auth.admin.generateLink({ type: "magiclink", email });
      const hashed = data?.properties?.hashed_token;
      if (error || !hashed) return send(chatId, t.error);
      return send(chatId, f(t.webLogin, { link: `${await siteUrl(sa)}/auth/tg?th=${hashed}` }));
    }
    case "/today": {
      const kid = await activeKid(sa, p);
      if (!kid) return send(chatId, t.noChild);
      const end = new Date(Date.now() + 5 * 3600_000);
      end.setUTCHours(23, 59, 59, 0);
      const until = new Date(end.getTime() + 86400_000 - 5 * 3600_000).toISOString();
      const now = new Date().toISOString();
      const [m, r, tk] = await Promise.all([
        kid.family
          ? sa.from("meetings").select("title, with_whom, starts_at").eq("child_id", kid.child_id).gte("starts_at", now).lte("starts_at", until).order("starts_at")
          : Promise.resolve({ data: [] }),
        sa.from("reminders").select("title, due_at").eq("user_id", p.id).eq("done", false).gte("due_at", now).lte("due_at", until).order("due_at"),
        sa.from("tasks").select("title, due_on").eq("child_id", kid.child_id).eq("status", "open").limit(5),
      ]);
      const lines: string[] = [];
      for (const x of (m.data as { title: string; with_whom: string | null; starts_at: string }[]) ?? [])
        lines.push(`• ${fmtWhen(x.starts_at, p.locale)} — ${esc(x.title)}${x.with_whom ? ` (${esc(x.with_whom)})` : ""}`);
      for (const x of (r.data as { title: string; due_at: string }[]) ?? []) lines.push(`• ${fmtWhen(x.due_at, p.locale)} — ${esc(x.title)}`);
      for (const x of (tk.data as { title: string }[]) ?? []) lines.push(`□ ${esc(x.title)}`);
      return send(chatId, lines.length ? `${t.todayTitle} · ${esc(kid.name)}\n${lines.join("\n")}` : t.todayEmpty);
    }
    case "/week": {
      const kid = await activeKid(sa, p);
      if (!kid) return send(chatId, t.noChild);
      if (!kid.family) return send(chatId, t.familyOnlyQ);
      const g = await guard(sa, p.id);
      if (g !== "ok") return send(chatId, g === "daily_limit" ? t.limit : t.budget);
      await typing(chatId);
      const content = await weeklyInsight({ db: sa, sa, userId: p.id, childId: kid.child_id, lang: p.locale });
      return send(chatId, content ? `${f(t.weekTitle, { name: esc(kid.name) })}\n\n${mdToTg(content)}` : t.weekNone);
    }
    default:
      return send(chatId, t.help);
  }
}

// --- Callback buttons ------------------------------------------------------------------------
async function onCallback(sa: DB, cq: { id: string; data?: string; from: { id: number; first_name?: string; username?: string }; message?: { chat: { id: number }; message_id: number } }) {
  await tg("answerCallbackQuery", { callback_query_id: cq.id });
  const chatId = cq.message?.chat.id ?? cq.from.id;
  const [kind, arg] = (cq.data ?? "").split(":");
  const p = await profileByChat(sa, chatId);

  if (kind === "lang" && LANGS.includes(arg as Lang)) {
    const l = arg as Lang;
    if (p) {
      await sa.from("profiles").update({ locale: l }).eq("id", p.id);
      return send(chatId, BOT[l].langSet);
    }
    return send(chatId, BOT[l].howStart, [[{ text: BOT[l].btnNew, callback_data: `new:${l}` }], [{ text: BOT[l].btnWeb, callback_data: `web:${l}` }]]);
  }
  if (kind === "setlang" && LANGS.includes(arg as Lang) && p) {
    await sa.from("profiles").update({ locale: arg }).eq("id", p.id);
    return send(chatId, BOT[arg as Lang].langSet);
  }
  if (kind === "web" && LANGS.includes(arg as Lang)) {
    return send(chatId, f(BOT[arg as Lang].webSteps, { site: await siteUrl(sa) }));
  }
  if (kind === "new" && LANGS.includes(arg as Lang)) {
    if (p) return send(chatId, BOT[p.locale].askChildName);
    await createTgAccount(sa, chatId, cq.from, arg as Lang);
    return send(chatId, BOT[arg as Lang].askChildName);
  }
  if (!p) return send(chatId, BOT.ru.chooseLang, langPicker("lang"));
  const t = BOT[p.locale];

  if (kind === "child" && UUID.test(arg)) {
    const kids = await kidsOf(sa, p.id);
    const k = kids.find((x) => x.child_id === arg);
    if (!k) return send(chatId, t.notFound);
    await sa.from("profiles").update({ tg_active_child: k.child_id }).eq("id", p.id);
    return send(chatId, f(t.childSwitched, { name: esc(k.name) }));
  }
  if ((kind === "undo" || kind === "ask") && UUID.test(arg)) {
    const { data: e } = await sa.from("entries").select("id, body, child_id, author_id").eq("id", arg).maybeSingle();
    if (!e || e.author_id !== p.id) return send(chatId, t.notFound);
    await sa.from("reminders").delete().eq("entry_id", e.id);
    await sa.from("entries").delete().eq("id", e.id);
    if (cq.message) await tg("editMessageReplyMarkup", { chat_id: chatId, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
    if (kind === "undo") return send(chatId, t.undone);
    const kids = await kidsOf(sa, p.id);
    const kid = kids.find((k) => k.child_id === e.child_id);
    if (!kid) return send(chatId, t.notFound);
    return ask(sa, chatId, p, kid, e.body);
  }
}

// --- Messages ------------------------------------------------------------------------------------
type TgMessage = {
  chat: { id: number; type: string };
  from?: { first_name?: string; username?: string };
  text?: string;
  caption?: string;
  voice?: { file_id: string; mime_type?: string; file_size?: number };
  audio?: { file_id: string; mime_type?: string; file_size?: number };
  photo?: { file_id: string; file_size?: number }[];
  document?: { file_id: string; mime_type?: string; file_size?: number; file_name?: string };
};

async function onMessage(sa: DB, msg: TgMessage) {
  if (msg.chat.type !== "private") return;
  const chatId = msg.chat.id;
  const text = (msg.text ?? "").trim();
  let p = await profileByChat(sa, chatId);

  if (text.startsWith("/start")) {
    const payload = text.split(/\s+/)[1] ?? "";
    if (/^L[0-9A-F]{12}$/.test(payload)) {
      const { data: target } = await sa
        .from("profiles")
        .select("id, locale, tg_link_expires")
        .eq("tg_link_code", payload)
        .maybeSingle();
      if (!target || !target.tg_link_expires || new Date(target.tg_link_expires).getTime() < Date.now()) {
        return send(chatId, BOT[(p?.locale ?? "ru") as Lang].linkInvalid);
      }
      await sa.from("profiles").update({ telegram_chat_id: null }).eq("telegram_chat_id", chatId);
      await sa
        .from("profiles")
        .update({ telegram_chat_id: chatId, telegram_username: msg.from?.username ?? null, tg_link_code: null, tg_link_expires: null, tg_state: {} })
        .eq("id", target.id);
      p = await profileByChat(sa, chatId);
      const kid = p ? await activeKid(sa, p) : null;
      const t = BOT[(target.locale as Lang) ?? "ru"];
      return send(chatId, kid ? f(t.linked, { name: esc(kid.name) }) : t.noChild);
    }
    if (!p) return send(chatId, BOT.ru.chooseLang, langPicker("lang"));
    const kid = await activeKid(sa, p);
    return send(chatId, kid ? f(BOT[p.locale].linked, { name: esc(kid.name) }) : BOT[p.locale].noChild);
  }

  if (!p) return send(chatId, BOT.ru.chooseLang, langPicker("lang"));
  const t = BOT[p.locale];

  // Waiting for a child's name (Telegram-first onboarding or /new)
  if (p.tg_state?.await === "child_name" && text && !text.startsWith("/")) {
    const name = text.slice(0, 80);
    const { data: child, error } = await sa.from("children").insert({ owner_id: p.id, name }).select("id").single();
    if (error || !child) return send(chatId, t.error);
    await sa.from("profiles").update({ tg_active_child: child.id, tg_state: {} }).eq("id", p.id);
    return send(chatId, f(t.childCreated, { name: esc(name) }));
  }

  if (text.startsWith("/")) {
    const cmd = text.split(/[\s@]/)[0].toLowerCase();
    if (cmd === "/ask" || cmd === "/note") {
      const rest = text.replace(/^\/\w+(@\w+)?\s*/, "");
      return onText(sa, chatId, p, cmd === "/ask" ? `?${rest}` : rest, "telegram");
    }
    return onCommand(sa, chatId, p, cmd);
  }

  const voice = msg.voice ?? msg.audio;
  if (voice) {
    if (!GEMINI) return send(chatId, t.voiceUnsupported);
    if ((voice.file_size ?? 0) > 15 * 1024 * 1024) return send(chatId, t.docTooBig);
    await typing(chatId);
    const file = await downloadFile(voice.file_id);
    const transcript = file ? await transcribe(file.bytes, voice.mime_type ?? "audio/ogg") : null;
    if (!transcript) return send(chatId, t.voiceUnsupported);
    await send(chatId, esc(f(t.transcript, { text: transcript.slice(0, 600) })));
    return onText(sa, chatId, p, transcript, "voice");
  }

  if (msg.photo?.length) {
    const best = msg.photo[msg.photo.length - 1];
    return onDocument(sa, chatId, p, best.file_id, "image/jpeg", best.file_size, msg.caption ?? undefined);
  }
  if (msg.document) {
    return onDocument(sa, chatId, p, msg.document.file_id, msg.document.mime_type ?? "", msg.document.file_size, msg.document.file_name);
  }
  if (text) return onText(sa, chatId, p, text, "telegram");
  return send(chatId, t.help);
}

async function process(update: Record<string, unknown>) {
  const sa = admin();
  const id = Number(update.update_id);
  if (Number.isFinite(id)) {
    const { error } = await sa.from("tg_updates").insert({ update_id: id });
    if (error) return; // already handled (Telegram retry)
  }
  try {
    if (update.callback_query) await onCallback(sa, update.callback_query as Parameters<typeof onCallback>[1]);
    else if (update.message) await onMessage(sa, update.message as TgMessage);
  } catch (e) {
    console.error("bot", e);
    const chatId = (update.message as TgMessage | undefined)?.chat.id ?? (update.callback_query as { from?: { id: number } } | undefined)?.from?.id;
    if (chatId) await send(chatId, BOT.ru.error);
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (req.headers.has("x-cron-secret")) return runCron(req);
  const sa = admin();
  const secret = await config(sa, "tg_webhook_secret", "");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => null);
  if (!update) return new Response("ok");
  const work = process(update);
  if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) {
    EdgeRuntime.waitUntil(work);
    return new Response("ok");
  }
  await work;
  return new Response("ok");
});
