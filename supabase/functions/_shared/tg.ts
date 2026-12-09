import { admin } from "./supa.ts";

let cachedToken: string | null = Deno.env.get("TELEGRAM_BOT_TOKEN") || null;

/** Env secret first, then Supabase Vault (encrypted). */
async function botToken(): Promise<string> {
  if (cachedToken) return cachedToken;
  const { data } = await admin().rpc("get_app_secret", { p_name: "telegram_bot_token" });
  cachedToken = (data as string) || null;
  return cachedToken ?? "";
}

export type Button = { text: string; callback_data?: string; url?: string };

export async function tg<T = unknown>(method: string, payload: Record<string, unknown>): Promise<T | null> {
  const token = await botToken();
  if (!token) {
    console.error("tg: no bot token");
    return null;
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json().catch(() => null);
  if (!body?.ok) {
    console.error("tg", method, body?.description);
    return null;
  }
  return body.result as T;
}

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Assistant Markdown → Telegram HTML (bold, headings, bullets). */
export function mdToTg(md: string) {
  return md
    .split("\n")
    .map((line) => {
      const h = /^#{1,4}\s+(.*)$/.exec(line);
      let l = esc(h ? h[1].replace(/\*\*/g, "") : line);
      l = l.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      l = l.replace(/^\s*[-*]\s+/, "• ");
      return h ? `<b>${l}</b>` : l;
    })
    .join("\n")
    .trim();
}

export async function send(chatId: number, html: string, buttons?: Button[][]) {
  const text = html.length > 4000 ? html.slice(0, 3990) + "…" : html;
  return tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(buttons ? { reply_markup: { inline_keyboard: buttons } } : {}),
  });
}

export async function typing(chatId: number, action: "typing" | "upload_document" = "typing") {
  await tg("sendChatAction", { chat_id: chatId, action });
}

export async function downloadFile(fileId: string): Promise<{ bytes: Uint8Array; path: string } | null> {
  const file = await tg<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
  if (!file?.file_path) return null;
  const res = await fetch(`https://api.telegram.org/file/bot${await botToken()}/${file.file_path}`);
  if (!res.ok) return null;
  return { bytes: new Uint8Array(await res.arrayBuffer()), path: file.file_path };
}

const KK_MONTHS = ["қаң.", "ақп.", "нау.", "сәу.", "мам.", "мау.", "шіл.", "там.", "қыр.", "қаз.", "қар.", "жел."];
const KK_DAYS = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"];

export function fmtWhen(iso: string, lang: "kk" | "ru" | "en") {
  if (lang === "kk") {
    const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
    const hh = String(d.getUTCHours()).padStart(2, "0");
    const mm = String(d.getUTCMinutes()).padStart(2, "0");
    return `${KK_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${KK_MONTHS[d.getUTCMonth()]}, ${hh}:${mm}`;
  }
  const loc = lang === "en" ? "en-GB" : "ru-RU";
  return new Intl.DateTimeFormat(loc, { timeZone: "Asia/Almaty", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
