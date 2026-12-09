"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ACTIVE_CHILD_COOKIE } from "@/lib/data";
import { fromLocalInput } from "@/lib/format";
import { VILLAGE_ROLES, type Role } from "@/lib/types";

type Result = { ok: true; data?: unknown } | { ok: false; error: string };

const str = (f: FormData, k: string, max = 2000) => {
  const v = f.get(k);
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t.length ? t : null;
};

async function ctx() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

function refresh() {
  revalidatePath("/app", "layout");
}

// Children -------------------------------------------------------------------

export async function setActiveChild(id: string) {
  (await cookies()).set(ACTIVE_CHILD_COOKIE, id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}

function childFields(f: FormData) {
  const year = Number(str(f, "birth_year", 4));
  return {
    name: str(f, "name", 80) ?? "",
    birth_year: Number.isFinite(year) && year >= 1990 && year <= 2100 ? year : null,
    languages: str(f, "languages", 300),
    strengths: str(f, "strengths"),
    interests: str(f, "interests"),
    what_helps: str(f, "what_helps"),
    hard_things: str(f, "hard_things"),
    communication: str(f, "communication"),
    about: str(f, "about", 4000),
  };
}

export async function createChild(_: unknown, f: FormData): Promise<Result> {
  const { supabase, user } = await ctx();
  const fields = childFields(f);
  if (!fields.name) return { ok: false, error: "name" };
  const { data, error } = await supabase
    .from("children")
    .insert({ ...fields, owner_id: user.id })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "insert" };
  (await cookies()).set(ACTIVE_CHILD_COOKIE, data.id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
  redirect("/app");
}

export async function updateChild(_: unknown, f: FormData): Promise<Result> {
  const { supabase } = await ctx();
  const id = str(f, "id", 64);
  const fields = childFields(f);
  if (!id || !fields.name) return { ok: false, error: "name" };
  const { error } = await supabase.from("children").update(fields).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteChild(id: string) {
  const { supabase } = await ctx();
  const { data: files } = await supabase.storage.from("documents").list(id, { limit: 1000 });
  if (files?.length) await supabase.storage.from("documents").remove(files.map((x) => `${id}/${x.name}`));
  await supabase.from("children").delete().eq("id", id);
  (await cookies()).delete(ACTIVE_CHILD_COOKIE);
  refresh();
  redirect("/app");
}

// Entries & comments ---------------------------------------------------------

export async function deleteEntry(id: string) {
  const { supabase } = await ctx();
  await supabase.from("entries").delete().eq("id", id);
  refresh();
}

export async function addComment(entryId: string, body: string): Promise<Result> {
  const { supabase, user } = await ctx();
  const text = body.trim().slice(0, 2000);
  if (!text) return { ok: false, error: "empty" };
  const { error } = await supabase.from("entry_comments").insert({ entry_id: entryId, body: text, author_id: user.id });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

// Goals ----------------------------------------------------------------------

export async function createGoal(_: unknown, f: FormData): Promise<Result> {
  const { supabase, user } = await ctx();
  const title = str(f, "title", 200);
  const child_id = str(f, "child_id", 64);
  if (!title || !child_id) return { ok: false, error: "title" };
  const { data, error } = await supabase
    .from("goals")
    .insert({
      child_id,
      title,
      area: str(f, "area", 40) ?? "other",
      description: str(f, "description"),
      target_date: str(f, "target_date", 10),
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "insert" };
  const steps = (str(f, "steps", 4000) ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (steps.length) {
    await supabase.from("goal_steps").insert(steps.map((t, i) => ({ goal_id: data.id, title: t.slice(0, 200), position: i })));
  }
  refresh();
  return { ok: true };
}

export async function setGoalStatus(id: string, status: "active" | "achieved" | "paused") {
  const { supabase } = await ctx();
  await supabase.from("goals").update({ status }).eq("id", id);
  refresh();
}

export async function deleteGoal(id: string) {
  const { supabase } = await ctx();
  await supabase.from("goals").delete().eq("id", id);
  refresh();
}

export async function addStep(goalId: string, title: string) {
  const { supabase } = await ctx();
  const t = title.trim().slice(0, 200);
  if (!t) return;
  const { count } = await supabase.from("goal_steps").select("id", { count: "exact", head: true }).eq("goal_id", goalId);
  await supabase.from("goal_steps").insert({ goal_id: goalId, title: t, position: count ?? 0 });
  refresh();
}

export async function toggleStep(id: string, done: boolean) {
  const { supabase } = await ctx();
  await supabase.from("goal_steps").update({ done, done_at: done ? new Date().toISOString() : null }).eq("id", id);
  refresh();
}

export async function deleteStep(id: string) {
  const { supabase } = await ctx();
  await supabase.from("goal_steps").delete().eq("id", id);
  refresh();
}

// Strategies -------------------------------------------------------------------

export async function createStrategy(_: unknown, f: FormData): Promise<Result> {
  const { supabase, user } = await ctx();
  const title = str(f, "title", 200);
  const child_id = str(f, "child_id", 64);
  if (!title || !child_id) return { ok: false, error: "title" };
  const rating = Math.min(3, Math.max(1, Number(str(f, "rating", 1) ?? 3)));
  const { error } = await supabase.from("strategies").insert({
    child_id,
    title,
    when_to_use: str(f, "when_to_use"),
    how: str(f, "how"),
    rating,
    created_by: user.id,
  });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function takeStarter(childId: string, title: string, how: string) {
  const { supabase, user } = await ctx();
  await supabase.from("strategies").insert({
    child_id: childId,
    title: title.slice(0, 200),
    how: how.slice(0, 2000),
    rating: 2,
    source: "library",
    created_by: user.id,
  });
  refresh();
}

export async function setStrategyRating(id: string, rating: number) {
  const { supabase } = await ctx();
  await supabase.from("strategies").update({ rating: Math.min(3, Math.max(1, rating)) }).eq("id", id);
  refresh();
}

export async function deleteStrategy(id: string) {
  const { supabase } = await ctx();
  await supabase.from("strategies").delete().eq("id", id);
  refresh();
}

// Meetings -------------------------------------------------------------------------

export async function createMeeting(_: unknown, f: FormData): Promise<Result> {
  const { supabase, user } = await ctx();
  const title = str(f, "title", 300);
  const child_id = str(f, "child_id", 64);
  const starts_at = fromLocalInput(str(f, "starts_at", 20) ?? "");
  if (!title || !child_id || !starts_at) return { ok: false, error: "title" };
  const { error } = await supabase.from("meetings").insert({
    child_id,
    title,
    with_whom: str(f, "with_whom", 200),
    role: str(f, "role", 40),
    starts_at,
    place: str(f, "place", 300),
    notes: str(f, "notes", 4000),
    created_by: user.id,
  });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteMeeting(id: string) {
  const { supabase } = await ctx();
  await supabase.from("meetings").delete().eq("id", id);
  refresh();
}

// Home tasks -------------------------------------------------------------------------

export async function createTask(_: unknown, f: FormData): Promise<Result> {
  const { supabase, user } = await ctx();
  const title = str(f, "title", 300);
  const child_id = str(f, "child_id", 64);
  if (!title || !child_id) return { ok: false, error: "title" };
  const { error } = await supabase.from("tasks").insert({
    child_id,
    title,
    description: str(f, "description", 4000),
    due_on: str(f, "due_on", 10),
    created_by: user.id,
  });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function completeTask(id: string, note: string) {
  const { supabase, user } = await ctx();
  await supabase
    .from("tasks")
    .update({ status: "done", done_note: note.trim().slice(0, 2000) || null, done_at: new Date().toISOString(), done_by: user.id })
    .eq("id", id);
  refresh();
}

export async function reopenTask(id: string) {
  const { supabase } = await ctx();
  await supabase.from("tasks").update({ status: "open", done_at: null, done_note: null, done_by: null }).eq("id", id);
  refresh();
}

export async function deleteTask(id: string) {
  const { supabase } = await ctx();
  await supabase.from("tasks").delete().eq("id", id);
  refresh();
}

// Village ---------------------------------------------------------------------------

export async function createInvite(
  childId: string,
  role: string,
  perms: { story: boolean; add: boolean; docs: boolean },
): Promise<Result> {
  const { supabase, user } = await ctx();
  if (!VILLAGE_ROLES.includes(role as Role)) return { ok: false, error: "role" };
  const { data, error } = await supabase
    .from("invites")
    .insert({
      child_id: childId,
      role,
      can_view_story: perms.story,
      can_add: perms.add,
      can_view_docs: perms.docs,
      created_by: user.id,
    })
    .select("token")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "insert" };
  refresh();
  return { ok: true, data: data.token };
}

export async function revokeInvite(id: string) {
  const { supabase } = await ctx();
  await supabase.from("invites").delete().eq("id", id);
  refresh();
}

export async function removeMember(childId: string, userId: string) {
  const { supabase } = await ctx();
  await supabase.from("child_members").delete().eq("child_id", childId).eq("user_id", userId);
  refresh();
}

export async function updateMember(childId: string, userId: string, perms: { story: boolean; add: boolean; docs: boolean }) {
  const { supabase } = await ctx();
  await supabase
    .from("child_members")
    .update({ can_view_story: perms.story, can_add: perms.add, can_view_docs: perms.docs })
    .eq("child_id", childId)
    .eq("user_id", userId);
  refresh();
}

export async function acceptInvite(token: string): Promise<Result> {
  const { supabase } = await ctx();
  const { data, error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error || !data) return { ok: false, error: error?.message ?? "invalid" };
  (await cookies()).set(ACTIVE_CHILD_COOKIE, data as string, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
  return { ok: true };
}

// Documents & reports ---------------------------------------------------------------

export async function deleteDocument(id: string) {
  const { supabase } = await ctx();
  const { data } = await supabase.from("documents").select("file_path").eq("id", id).maybeSingle();
  if (data?.file_path) await supabase.storage.from("documents").remove([data.file_path]);
  await supabase.from("documents").delete().eq("id", id);
  refresh();
}

export async function deleteReport(id: string) {
  const { supabase } = await ctx();
  await supabase.from("reports").delete().eq("id", id);
  refresh();
}

export async function updateReport(id: string, content: string) {
  const { supabase } = await ctx();
  await supabase.from("reports").update({ content: content.slice(0, 20000) }).eq("id", id);
  refresh();
}

export async function clearChat(childId: string) {
  const { supabase, user } = await ctx();
  await supabase.from("chat_messages").delete().eq("user_id", user.id).eq("child_id", childId);
  refresh();
}

// Settings ---------------------------------------------------------------------------

export async function updateName(name: string) {
  const { supabase, user } = await ctx();
  const n = name.trim().slice(0, 80);
  if (!n) return;
  await supabase.from("profiles").update({ display_name: n }).eq("id", user.id);
  refresh();
}

export async function createTgLinkCode(): Promise<Result> {
  const { supabase } = await ctx();
  const { data, error } = await supabase.rpc("create_tg_link_code");
  if (error || !data) return { ok: false, error: error?.message ?? "rpc" };
  return { ok: true, data };
}

export async function unlinkTelegram() {
  const { supabase } = await ctx();
  await supabase.rpc("unlink_telegram");
  refresh();
}
