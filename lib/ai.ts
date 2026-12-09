"use client";

import { FUNCTIONS_URL, SUPABASE_ANON_KEY } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/client";

export type AIError = "limit" | "budget" | "auth" | "error";
export type AIResult<T> = { ok: true; data: T } | { ok: false, error: AIError };

async function token() {
  const { data } = await supabaseBrowser().auth.getSession();
  return data.session?.access_token ?? null;
}

function mapError(status: number, body: { error?: string } | null): AIError {
  if (body?.error === "daily_limit") return "limit";
  if (body?.error === "budget") return "budget";
  if (status === 401) return "auth";
  return "error";
}

export async function callAI<T>(action: string, payload: Record<string, unknown>): Promise<AIResult<T>> {
  const t = await token();
  if (!t) return { ok: false, error: "auth" };
  try {
    const res = await fetch(`${FUNCTIONS_URL}/ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}`, apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ action, ...payload }),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.ok) return { ok: false, error: mapError(res.status, body) };
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: "error" };
  }
}

/** Streams assistant text. Resolves with the full answer or an error code. */
export async function streamChat(
  childId: string,
  message: string,
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<AIResult<string>> {
  const t = await token();
  if (!t) return { ok: false, error: "auth" };
  try {
    const res = await fetch(`${FUNCTIONS_URL}/ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${t}`, apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ action: "chat", child_id: childId, message }),
      signal,
    });
    if (!res.ok || !res.body) {
      const body = await res.json().catch(() => null);
      return { ok: false, error: mapError(res.status, body) };
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let full = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = dec.decode(value, { stream: true });
      full += chunk;
      onDelta(full);
    }
    return { ok: true, data: full };
  } catch {
    return { ok: false, error: "error" };
  }
}

export function aiErrorText(e: AIError, d: { common: { aiLimit: string; aiBudget: string; aiError: string } }) {
  if (e === "limit") return d.common.aiLimit;
  if (e === "budget") return d.common.aiBudget;
  return d.common.aiError;
}
