import { MeetingsBoard } from "@/components/MeetingsBoard";
import { EmptyState, PageHeader } from "@/components/ui";
import { getSupabase, requireChild } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Meeting } from "@/lib/types";

export default async function MeetingsPage() {
  const { child, access } = await requireChild();
  const { d } = await getDict();
  if (!access.family) return <EmptyState text={d.common.noAccess} />;
  const supabase = await getSupabase();
  const now = new Date(Date.now() - 2 * 3600_000).toISOString();
  const [up, past] = await Promise.all([
    supabase.from("meetings").select("*").eq("child_id", child.id).gte("starts_at", now).order("starts_at"),
    supabase.from("meetings").select("*").eq("child_id", child.id).lt("starts_at", now).order("starts_at", { ascending: false }).limit(20),
  ]);
  return (
    <div>
      <PageHeader title={d.meetings.title} sub={d.meetings.sub} />
      <MeetingsBoard childId={child.id} upcoming={(up.data as Meeting[]) ?? []} past={(past.data as Meeting[]) ?? []} />
    </div>
  );
}
