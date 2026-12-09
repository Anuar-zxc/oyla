import { AppShell } from "@/components/shell/AppShell";
import { getActive, requireUser } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const { child, children: items, access } = await getActive();
  return (
    <AppShell items={items} active={child} access={access}>
      {children}
    </AppShell>
  );
}
