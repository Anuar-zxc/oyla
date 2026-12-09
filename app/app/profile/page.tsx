import { ProfileView } from "@/components/ProfileView";
import { PageHeader } from "@/components/ui";
import { getSupabase, requireChild } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import type { Child } from "@/lib/types";

export default async function ProfilePage() {
  const { child, access } = await requireChild();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const { data } = await supabase.from("children").select("*").eq("id", child.id).single();
  return (
    <div>
      <PageHeader title={d.profile.title} sub={d.profile.sub} />
      <ProfileView child={data as Child} canEdit={access.family} isOwner={child.role === "owner"} />
    </div>
  );
}
