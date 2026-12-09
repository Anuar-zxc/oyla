import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { d } = await getDict();
  return { title: d.trust.title };
}

export default async function TrustPage() {
  const { d } = await getDict();
  return (
    <div className="paper-grain min-h-dvh">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" aria-label="Oyla">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <LangSwitcher compact />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6">
        <h1 className="text-[34px] font-semibold sm:text-[42px]">{d.trust.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-2">{d.trust.intro}</p>
        <div className="mt-10 flex flex-col">
          {d.trust.sections.map((s, i) => (
            <section key={s.title} className="stitch-x grid gap-2 py-6 sm:grid-cols-[200px_1fr]" style={{ backgroundPosition: "top" }}>
              <h2 className="font-display text-lg font-semibold">
                <span className="mr-2 text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                {s.title}
              </h2>
              <p className="text-[15.5px] leading-relaxed text-ink-2">{s.text}</p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
