import { SettingsPanels } from "@/components/SettingsPanels";
import { PageHeader } from "@/components/ui";
import { getProfile, getSupabase, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getProfile();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const startOfDay = new Date(Date.now() + 5 * 3600_000);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const since = new Date(startOfDay.getTime() - 5 * 3600_000).toISOString();
  const { count } = await supabase.from("ai_usage").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  return (
    <div className="max-w-3xl">
      <PageHeader title={d.settings.title} />
      <SettingsPanels
        name={profile?.display_name ?? ""}
        tgLinked={!!profile?.telegram_chat_id}
        tgUsername={profile?.telegram_username ?? null}
        usage={count ?? 0}
        limit={40}
      />
    </div>
  );
}
