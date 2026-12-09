import { AuthFrame } from "@/components/AuthFrame";
import { TgLogin } from "@/components/TgLogin";
import { getDict } from "@/lib/i18n/server";

export default async function TgAuthPage({ searchParams }: { searchParams: Promise<{ th?: string }> }) {
  const { th } = await searchParams;
  const { d } = await getDict();
  return (
    <AuthFrame title={d.auth.tgLoginTitle}>
      <TgLogin tokenHash={th && /^[a-f0-9]{20,128}$/i.test(th) ? th : null} />
    </AuthFrame>
  );
}
