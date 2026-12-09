import { DocsBoard } from "@/components/DocsBoard";
import { PageHeader, EmptyState } from "@/components/ui";
import { getSupabase, requireChild } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Doc } from "@/lib/types";

export default async function DocsPage() {
  const { child, access } = await requireChild();
  const { d } = await getDict();
  if (!access.docs) return <EmptyState text={d.common.noAccess} />;
  const supabase = await getSupabase();
  const { data } = await supabase.from("documents").select("*").eq("child_id", child.id).order("created_at", { ascending: false });
  return (
    <div>
      <PageHeader title={d.docs.title} sub={d.docs.sub} />
      <DocsBoard childId={child.id} docs={(data as Doc[]) ?? []} family={access.family} />
    </div>
  );
}
