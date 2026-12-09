import { VillageBoard, type Invite, type Member } from "@/components/VillageBoard";
import { EmptyState, PageHeader } from "@/components/ui";
import { getNames, getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export default async function VillagePage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d } = await getDict();
  if (!access.family) return <EmptyState text={d.common.noAccess} />;
  const supabase = await getSupabase();
  const names = await getNames();
  const [m, i] = await Promise.all([
    supabase.from("child_members").select("user_id, role, can_view_story, can_add, can_view_docs, created_at").eq("child_id", child.id).order("created_at"),
    supabase
      .from("invites")
      .select("id, token, role, expires_at")
      .eq("child_id", child.id)
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false }),
  ]);
  const members: Member[] = ((m.data as Omit<Member, "name">[]) ?? []).map((x) => ({ ...x, name: names[x.user_id] ?? "—" }));
  return (
    <div>
      <PageHeader title={d.village.title} sub={d.village.sub} />
      <VillageBoard childId={child.id} members={members} invites={(i.data as Invite[]) ?? []} me={user.id} />
    </div>
  );
}
