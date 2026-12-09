import { ChatPanel } from "@/components/ChatPanel";
import { EmptyState, PageHeader } from "@/components/ui";
import { getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export default async function ChatPage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d } = await getDict();
  if (!access.family) return <EmptyState text={d.chat.familyOnly} />;
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("chat_messages")
    .select("id, role, content")
    .eq("user_id", user.id)
    .eq("child_id", child.id)
    .order("created_at", { ascending: false })
    .limit(40);
  const initial = ((data as { id: string; role: "user" | "assistant"; content: string }[]) ?? []).reverse();
  return (
    <div>
      <PageHeader title={d.chat.title} />
      <ChatPanel childId={child.id} childName={child.name} initial={initial} />
    </div>
  );
}
