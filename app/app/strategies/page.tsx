import { StrategiesBoard } from "@/components/StrategiesBoard";
import { PageHeader } from "@/components/ui";
import { getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Strategy } from "@/lib/types";

export default async function StrategiesPage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("strategies")
    .select("*")
    .eq("child_id", child.id)
    .order("rating", { ascending: false })
    .order("created_at", { ascending: false });
  return (
    <div>
      <PageHeader title={d.strategies.title} sub={d.strategies.sub} />
      <StrategiesBoard childId={child.id} items={(data as Strategy[]) ?? []} canAdd={access.add} family={access.family} me={user.id} />
    </div>
  );
}
