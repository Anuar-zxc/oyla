import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  Check,
  FileText,
  Lightbulb,
  ListChecks,
  MessagesSquare,
  ScrollText,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
} from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { Badge, buttonClass, cx } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";
import { getUser } from "@/lib/data";
import { BOT_USERNAME } from "@/lib/env";
import { CATEGORY_BAR, CATEGORY_TONE } from "@/lib/categories";
import type { Category } from "@/lib/types";

const FEATURE_ICONS = [MessagesSquare, BookOpen, Smile, FileText, CalendarDays, Target, ListChecks, ScrollText];

export default async function Landing() {
  const { d } = await getDict();
  const L = d.landing;
  const user = await getUser();
  const startHref = user ? "/app" : "/signup";

  return (
    <div className="paper-grain">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Oyla">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-6 text-[15px] text-ink-2 md:flex">
            <a href="#how" className="hover:text-ink">
              {L.navHow}
            </a>
            <a href="#features" className="hover:text-ink">
              {L.navFeatures}
            </a>
            <a href="#trust" className="hover:text-ink">
              {L.navTrust}
            </a>
            <a href="#pricing" className="hover:text-ink">
              {L.navPricing}
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LangSwitcher compact />
            </div>
            {user ? (
              <Link href="/app" className={buttonClass("primary", "sm")}>
                {d.nav.home}
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonClass("ghost", "sm")}>
                  {d.common.signIn}
                </Link>
                <span className="hidden sm:block">
                  <Link href="/signup" className={buttonClass("primary", "sm")}>
                    {L.heroCta}
                  </Link>
                </span>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
          <div>
            <p className="text-[15px] font-medium text-clay">{L.heroEyebrow}</p>
            <h1 className="mt-4 text-[40px] font-semibold leading-[1.08] sm:text-[54px]">{L.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-2">{L.heroSub}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={startHref} className={buttonClass("primary", "lg")}>
                {L.heroCta} <ArrowRight className="size-5" aria-hidden />
              </Link>
              <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "lg")}>
                <Send className="size-5" aria-hidden /> {L.heroCtaTg}
              </a>
            </div>
            <p className="mt-4 text-sm text-ink-3">{L.heroNote}</p>
            <div className="mt-6 sm:hidden">
              <LangSwitcher />
            </div>
          </div>

          {/* Product vignette: a real note becoming a filed entry */}
          <div className="relative" aria-hidden>
            <div className="rounded-[20px] border border-line bg-surface p-4 shadow-[var(--shadow-soft)]">
              <p className="rounded-xl bg-surface-2/70 px-3.5 py-3 text-[15px] leading-relaxed text-ink">{L.demoNote}</p>
              <div className="mt-3 rounded-xl bg-primary-soft px-3.5 py-2.5 text-sm text-primary">
                <p className="flex items-center gap-2 font-medium">
                  <Check className="size-4" /> {L.demoSaved}
                </p>
                <p className="mt-1 flex items-center gap-2 text-ink-2">
                  <Sparkles className="size-4 text-ok" /> {L.demoHelped}
                </p>
              </div>
            </div>
            <div className="relative ml-6 mt-0 flex flex-col gap-3 pl-6 pt-5">
              <span className="stitch absolute bottom-6 left-0 top-0 w-[2px]" />
              {L.demoEntries.map((e) => {
                const cat = e.cat as Category;
                return (
                  <div key={e.text} className="relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface py-3 pl-5 pr-4">
                    <span className={cx("absolute inset-y-0 left-0 w-1", CATEGORY_BAR[cat])} />
                    <Badge tone={CATEGORY_TONE[cat]}>{d.categories[cat]}</Badge>
                    <p className="mt-1.5 text-[15px] text-ink">{e.text}</p>
                  </div>
                );
              })}
              <div className="flex items-center gap-2 rounded-xl border border-dashed border-line-strong px-3 py-2 text-sm text-ink-3">
                <BellRing className="size-4 text-clay" />
                {d.meetings.briefTitle} · {d.roles.tutor}
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section className="border-y border-line bg-surface/70">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
            <Mark className="mx-auto size-9 text-clay" />
            <h2 className="mt-5 text-[28px] font-semibold sm:text-[34px]">{L.problemTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-ink-2">{L.problemText}</p>
          </div>
        </section>

        {/* How */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-[30px] font-semibold sm:text-[36px]">{L.howTitle}</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {L.how.map((s, i) => (
              <li key={s.title} className="relative">
                <span className="font-display text-[64px] font-semibold leading-none text-primary/20">{i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-primary text-primary-ink">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-2xl text-[30px] font-semibold sm:text-[36px]">{L.featuresTitle}</h2>
            <ul className="mt-10 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-primary-ink/15 bg-primary-ink/15 sm:grid-cols-2 lg:grid-cols-4">
              {L.features.map((f, i) => {
                const Icon = FEATURE_ICONS[i] ?? Lightbulb;
                return (
                  <li key={f.title} className="bg-primary p-6">
                    <Icon className="size-6 opacity-80" aria-hidden />
                    <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed opacity-80">{f.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Telegram */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-[30px] font-semibold sm:text-[36px]">{L.tgTitle}</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-2">{L.tgText}</p>
            <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "lg", "mt-6")}>
              <Send className="size-5" aria-hidden /> @{BOT_USERNAME}
            </a>
          </div>
          <div className="rounded-[20px] border border-line bg-sky-soft/60 p-5" aria-hidden>
            <div className="flex flex-col gap-3">
              {L.tgDemo.map((m, i) => (
                <p
                  key={i}
                  className={cx(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed",
                    m.me ? "self-end rounded-br-md bg-primary text-primary-ink" : "self-start rounded-bl-md bg-surface text-ink",
                  )}
                >
                  {m.text}
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="scroll-mt-20 border-y border-line bg-surface/70">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <ShieldCheck className="size-9 text-primary" aria-hidden />
              <h2 className="mt-4 text-[30px] font-semibold sm:text-[36px]">{L.trustTitle}</h2>
              <p className="mt-4 text-ink-2">{d.common.notMedical}</p>
              <Link href="/trust" className="mt-5 inline-flex min-h-11 items-center gap-1.5 font-medium text-primary hover:underline">
                {L.footerTrust} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {L.trust.map((t) => (
                <li key={t} className="flex gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 text-[15.5px]">
                  <Check className="mt-0.5 size-5 shrink-0 text-ok" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-[30px] font-semibold sm:text-[36px]">{L.pricingTitle}</h2>
          <p className="mt-3 max-w-2xl rounded-xl bg-ochre-soft px-4 py-3 text-[15.5px] text-ink">{L.pricingPilot}</p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {L.plans.map((p, i) => (
              <div key={p.name} className={cx("rounded-[20px] border p-6", i === 1 ? "border-primary bg-surface shadow-[var(--shadow-soft)]" : "border-line bg-surface/70")}>
                <p className="font-display text-xl font-semibold">{p.name}</p>
                <p className="mt-3">
                  <span className="font-display text-4xl font-semibold">{p.price}</span>
                  <span className="ml-2 text-ink-3">{p.period}</span>
                </p>
                <ul className="mt-5 flex flex-col gap-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[15.5px] text-ink-2">
                      <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-5 text-ink-2">{L.villageNote}</p>
        </section>

        {/* Final */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="rounded-[24px] bg-clay-soft px-6 py-14 text-center sm:px-12">
            <h2 className="text-[30px] font-semibold sm:text-[38px]">{L.finalTitle}</h2>
            <p className="mx-auto mt-3 max-w-xl text-lg text-ink-2">{L.finalText}</p>
            <Link href={startHref} className={buttonClass("primary", "lg", "mt-7")}>
              {L.heroCta} <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Mark className="size-6 text-primary" />
            <span>{L.footerMade} · © {new Date().getFullYear()} Oyla</span>
          </div>
          <p className="max-w-xl">{d.common.notMedical}</p>
          <Link href="/trust" className="hover:text-ink">
            {L.footerTrust}
          </Link>
        </div>
      </footer>
    </div>
  );
}
