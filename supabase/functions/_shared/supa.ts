import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

export const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
export const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

export type DB = SupabaseClient;

export function admin(): DB {
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Client that acts as the calling user, so Row Level Security applies. */
export function asUser(authHeader: string): DB {
  return createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function userFrom(req: Request) {
  const auth = req.headers.get("Authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data.user) return null;
  return { user: data.user, auth };
}

const configCache = new Map<string, string | null>();
export async function config(db: DB, key: string, fallback: string): Promise<string> {
  if (configCache.has(key)) return configCache.get(key) ?? fallback;
  const { data } = await db.rpc("app_config_get", { p_key: key });
  configCache.set(key, (data as string) ?? null);
  return (data as string) ?? fallback;
}
