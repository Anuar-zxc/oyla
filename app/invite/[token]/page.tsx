import Link from "next/link";
import { AuthFrame } from "@/components/AuthFrame";
import { AcceptInvite } from "@/components/AcceptInvite";
import { buttonClass } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { getSupabase, getUser } from "@/lib/data";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { d } = await getDict();
  const supabase = await getSupabase();
  const safe = /^[a-f0-9]{16,64}$/.test(token) ? token : "";
  const { data } = safe ? await supabase.rpc("get_invite", { p_token: safe }) : { data: null };
  const inv = data as { child_name: string; role: string; inviter: string | null; valid: boolean } | null;
  const user = await getUser();

  if (!inv || !inv.valid) {
    return (
      <AuthFrame title={d.village.acceptTitle}>
        <p className="text-[15px] text-ink-2">{d.village.invalid}</p>
      </AuthFrame>
    );
  }
  const next = `/invite/${safe}`;
  return (
    <AuthFrame title={d.village.acceptTitle}>
      <p className="text-[15.5px] text-ink">
        {fmt(d.village.acceptSub, {
          inviter: inv.inviter ?? "—",
          role: d.roles[inv.role as keyof typeof d.roles] ?? inv.role,
          child: inv.child_name,
        })}
      </p>
      <div className="mt-5">
        {user ? (
          <AcceptInvite token={safe} />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">{d.village.loginToAccept}</p>
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className={buttonClass("primary", "lg")}>
              {d.common.signUp}
            </Link>
            <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonClass("secondary", "lg")}>
              {d.common.signIn}
            </Link>
          </div>
        )}
      </div>
    </AuthFrame>
  );
}
