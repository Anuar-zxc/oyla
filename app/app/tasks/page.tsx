import { TasksBoard } from "@/components/TasksBoard";
import { PageHeader } from "@/components/ui";
import { getNames, getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Task } from "@/lib/types";

export default async function TasksPage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const names = await getNames();
  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("child_id", child.id)
    .order("status")
    .order("due_on", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <div>
      <PageHeader title={d.tasks.title} sub={d.tasks.sub} />
      <TasksBoard childId={child.id} tasks={(data as Task[]) ?? []} names={names} me={user.id} canAdd={access.add} family={access.family} />
    </div>
  );
}
