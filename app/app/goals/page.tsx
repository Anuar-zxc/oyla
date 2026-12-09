import { GoalsBoard } from "@/components/GoalsBoard";
import { PageHeader } from "@/components/ui";
import { getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Goal } from "@/lib/types";

export default async function GoalsPage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("goals")
    .select("*, goal_steps(id, title, done, position)")
    .eq("child_id", child.id)
    .order("created_at", { ascending: false });
  return (
    <div>
      <PageHeader title={d.goals.title} sub={d.goals.sub} />
      <GoalsBoard childId={child.id} goals={(data as Goal[]) ?? []} canAdd={access.add} family={access.family} me={user.id} />
    </div>
  );
}
