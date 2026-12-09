import { ChildForm } from "@/components/ChildForm";
import { Mark } from "@/components/Logo";
import { getDict } from "@/lib/i18n/server";

export default async function OnboardingPage() {
  const { d } = await getDict();
  return (
    <div className="mx-auto max-w-2xl">
      <Mark className="mb-5 size-10 text-primary" />
      <h1 className="text-[30px] font-semibold sm:text-[36px]">{d.onboarding.title}</h1>
      <p className="mt-2 max-w-xl text-ink-2">{d.onboarding.sub}</p>
      <div className="mt-8 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
        <ChildForm />
      </div>
    </div>
  );
}
