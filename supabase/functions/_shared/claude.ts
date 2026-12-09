import { admin, config, type DB } from "./supa.ts";

const API = "https://api.anthropic.com/v1/messages";
let cachedKey: string | null = Deno.env.get("ANTHROPIC_API_KEY") || null;

/** Env secret first, then Supabase Vault (encrypted). */
export async function apiKey(): Promise<string> {
  if (cachedKey) return cachedKey;
  const { data } = await admin().rpc("get_app_secret", { p_name: "anthropic_api_key" });
  cachedKey = (data as string) || null;
  return cachedKey ?? "";
}

export type Tier = "fast" | "smart";
export type Usage = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number };
export type Block =
  | { type: "text"; text: string; cache_control?: { type: "ephemeral" } }
  | { type: "image"; source: { type: "base64"; media_type: string; data: string } }
  | { type: "document"; source: { type: "base64"; media_type: "application/pdf"; data: string } };
export type Msg = { role: "user" | "assistant"; content: string | Block[] };

// Estimated USD per million tokens. Tune in private.app_config without redeploying.
const DEFAULT_PRICE: Record<Tier, { in: number; out: number }> = {
  fast: { in: 1, out: 5 },
  smart: { in: 3, out: 15 },
};

export async function modelFor(db: DB, tier: Tier) {
  return tier === "fast" ? await config(db, "model_fast", "claude-haiku-5-5") : await config(db, "model_smart", "claude-sonnet-5-5");
}

export async function costOf(db: DB, tier: Tier, u: Usage) {
  const pin = Number(await config(db, `price_${tier}_in`, String(DEFAULT_PRICE[tier].in)));
  const pout = Number(await config(db, `price_${tier}_out`, String(DEFAULT_PRICE[tier].out)));
  const write = (u.cache_creation_input_tokens ?? 0) * 1.25;
  const read = (u.cache_read_input_tokens ?? 0) * 0.1;
  return ((u.input_tokens + write + read) * pin + u.output_tokens * pout) / 1_000_000;
}

export type Guard = "ok" | "daily_limit" | "budget" | "no_key";

function almatyDayStartIso() {
  const now = new Date(Date.now() + 5 * 3600_000);
  now.setUTCHours(0, 0, 0, 0);
  return new Date(now.getTime() - 5 * 3600_000).toISOString();
}

/** Per-user daily cap plus a global monthly spend cap, so a $100 key can't be drained. */
export async function guard(db: DB, userId: string | null): Promise<Guard> {
  if (!(await apiKey())) return "no_key";
  const budget = Number(await config(db, "ai_monthly_budget_usd", "80"));
  const { data: spent } = await db.rpc("ai_spend_month");
  if (Number(spent ?? 0) >= budget) return "budget";
  if (userId) {
    const limit = Number(await config(db, "ai_daily_limit", "40"));
    const { count } = await db
      .from("ai_usage")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", almatyDayStartIso());
    if ((count ?? 0) >= limit) return "daily_limit";
  }
  return "ok";
}

export async function logUsage(db: DB, userId: string | null, kind: string, tier: Tier, model: string, u: Usage) {
  const cost = await costOf(db, tier, u);
  await db.from("ai_usage").insert({
    user_id: userId,
    kind,
    model,
    input_tokens: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
    output_tokens: u.output_tokens,
    cost_usd: Number(cost.toFixed(5)),
  });
}

async function headers() {
  return {
    "x-api-key": await apiKey(),
    "anthropic-version": "2023-06-01",
    "content-type": "application/json",
  };
}

// How to switch off extended thinking differs per model: some accept "disabled",
// others only "between_tools". Learn it on the first 400 and remember per model.
const thinkingOff = new Map<string, string>();

async function post(model: string, body: Record<string, unknown>): Promise<Response> {
  const mode = thinkingOff.get(model) ?? "disabled";
  let res = await fetch(API, {
    method: "POST",
    headers: await headers(),
    body: JSON.stringify({ model, ...body, thinking: { type: mode } }),
  });
  if (res.status === 400) {
    const text = await res.clone().text();
    const alt = /between_tools/.test(text) ? "between_tools" : /disabled/.test(text) && mode !== "disabled" ? "disabled" : null;
    if (alt && alt !== mode) {
      thinkingOff.set(model, alt);
      res = await fetch(API, {
        method: "POST",
        headers: await headers(),
        body: JSON.stringify({ model, ...body, thinking: { type: alt } }),
      });
    }
  }
  return res;
}

export async function complete(opts: {
  db: DB;
  userId: string | null;
  kind: string;
  tier: Tier;
  system: string | Block[];
  messages: Msg[];
  maxTokens: number;
}): Promise<string> {
  const model = await modelFor(opts.db, opts.tier);
  const res = await post(model, { max_tokens: opts.maxTokens, system: opts.system, messages: opts.messages });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`claude ${res.status}: ${t.slice(0, 300)}`);
  }
  const body = await res.json();
  if (body.usage) await logUsage(opts.db, opts.userId, opts.kind, opts.tier, model, body.usage);
  return (body.content ?? [])
    .filter((b: { type: string }) => b.type === "text")
    .map((b: { text: string }) => b.text)
    .join("")
    .trim();
}

/** Streams plain text; logs usage and calls onDone with the full text at the end. */
export async function stream(opts: {
  db: DB;
  userId: string | null;
  kind: string;
  tier: Tier;
  system: string | Block[];
  messages: Msg[];
  maxTokens: number;
  onDone: (text: string) => Promise<void>;
}): Promise<ReadableStream<Uint8Array>> {
  const model = await modelFor(opts.db, opts.tier);
  const res = await post(model, { max_tokens: opts.maxTokens, system: opts.system, messages: opts.messages, stream: true });
  if (!res.ok || !res.body) {
    const t = await res.text();
    throw new Error(`claude ${res.status}: ${t.slice(0, 300)}`);
  }
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const reader = res.body.getReader();
  const usage: Usage = { input_tokens: 0, output_tokens: 0 };
  let full = "";
  let buf = "";
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      // Read until something is enqueued: a pull that enqueues nothing is never called again.
      for (;;) {
        const { value, done } = await reader.read();
        if (done) {
          try {
            await logUsage(opts.db, opts.userId, opts.kind, opts.tier, model, usage);
            await opts.onDone(full.trim());
          } finally {
            controller.close();
          }
          return;
        }
        let sent = false;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const ev = JSON.parse(raw);
            if (ev.type === "message_start" && ev.message?.usage) {
              const u = ev.message.usage;
              usage.input_tokens = u.input_tokens ?? 0;
              usage.cache_creation_input_tokens = u.cache_creation_input_tokens ?? 0;
              usage.cache_read_input_tokens = u.cache_read_input_tokens ?? 0;
            } else if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") {
              full += ev.delta.text;
              controller.enqueue(enc.encode(ev.delta.text));
              sent = true;
            } else if (ev.type === "message_delta" && ev.usage) {
              usage.output_tokens = ev.usage.output_tokens ?? usage.output_tokens;
            }
          } catch {
            // ignore keep-alive and partial frames
          }
        }
        if (sent) return;
      }
    },
    cancel() {
      reader.cancel();
    },
  });
}

/** Pulls the first JSON object out of a model reply. */
export function parseJson<T>(text: string): T | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
