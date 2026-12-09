import { ReportsBoard } from "@/components/ReportsBoard";
import { EmptyState, PageHeader } from "@/components/ui";
import { getSupabase, requireChild } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Report } from "@/lib/types";

export default async function ReportsPage() {
  const { child, access } = await requireChild();
  const { d } = await getDict();
  if (!access.family) return <EmptyState text={d.common.noAccess} />;
  const supabase = await getSupabase();
  const { data } = await supabase.from("reports").select("*").eq("child_id", child.id).order("created_at", { ascending: false }).limit(20);
  return (
    <div>
      <PageHeader title={d.reports.title} sub={d.reports.sub} />
      <ReportsBoard childId={child.id} reports={(data as Report[]) ?? []} />
    </div>
  );
}
