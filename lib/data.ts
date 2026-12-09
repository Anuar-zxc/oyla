import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { accessOf, type ChildLite } from "@/lib/types";

export const ACTIVE_CHILD_COOKIE = "oyla_child";

export const getSupabase = cache(async () => createClient());

export const getUser = cache(async () => {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const requireUser = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
});

export type Profile = {
  id: string;
  display_name: string | null;
  locale: "kk" | "ru" | "en";
  plan: string;
  telegram_chat_id: number | null;
  telegram_username: string | null;
};

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, locale, plan, telegram_chat_id, telegram_username")
    .eq("id", user.id)
    .maybeSingle();
  return (data as Profile) ?? null;
});

export const getChildren = cache(async (): Promise<ChildLite[]> => {
  const supabase = await getSupabase();
  const { data } = await supabase.rpc("my_children");
  return (data as ChildLite[]) ?? [];
});

export const getActive = cache(async () => {
  const children = await getChildren();
  const wanted = (await cookies()).get(ACTIVE_CHILD_COOKIE)?.value;
  const child = children.find((c) => c.id === wanted) ?? children[0] ?? null;
  return { child, children, access: accessOf(child) };
});

/** For pages that need a child: sends to onboarding when there is none. */
export async function requireChild() {
  await requireUser();
  const a = await getActive();
  if (!a.child) redirect("/app/onboarding");
  return a as typeof a & { child: ChildLite };
}

export const getNames = cache(async (): Promise<Record<string, string>> => {
  const supabase = await getSupabase();
  const { data } = await supabase.rpc("co_member_names");
  const map: Record<string, string> = {};
  for (const r of (data as { user_id: string; display_name: string | null }[]) ?? []) {
    map[r.user_id] = r.display_name ?? "—";
  }
  return map;
});
