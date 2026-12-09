import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  FileText,
  ListChecks,
  Lock,
  MessagesSquare,
  ScrollText,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  Trash2,
  Users,
} from "lucide-react";
import { Logo, Mark } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Reveal } from "@/components/Reveal";
import { Scribble, Shanyrak } from "@/components/Ornament";
import { Badge, buttonClass, cx } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";
import { getUser } from "@/lib/data";
import { BOT_USERNAME } from "@/lib/env";
import { CATEGORY_BAR, CATEGORY_TONE } from "@/lib/categories";
import type { Category } from "@/lib/types";

const MARQUEE = ["Тыныштық", "Спокойствие", "Calm", "Түсіну", "Понимание", "Understanding", "Қолдау", "Поддержка", "Support", "Үй", "Дом", "Home"];

// Positions for the "scattered papers" picture (desktop)
const SCATTER = [
  { l: "4%", t: "6%", r: -6 },
  { l: "52%", t: "2%", r: 4 },
  { l: "20%", t: "28%", r: 3 },
  { l: "62%", t: "30%", r: -4 },
  { l: "2%", t: "56%", r: 5 },
  { l: "46%", t: "60%", r: -3 },
  { l: "14%", t: "82%", r: -2 },
  { l: "58%", t: "84%", r: 6 },
];

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx("rounded-[18px] border border-line bg-surface", className)}>{children}</div>;
}

export default async function Landing() {
  const { d, locale } = await getDict();
  const L = d.landing;
  const P = L.preview;
  const user = await getUser();
  const startHref = user ? "/app" : "/signup";
  const childName = locale === "en" ? "Aisha" : "Айша";
  const featureIcons = [MessagesSquare, BookOpen, Smile, FileText, CalendarDays, Target, ListChecks, ScrollText];
  const F = L.features;

  const feature = (i: number, children: React.ReactNode, className?: string, delay = 0) => {
    const Icon = featureIcons[i];
    return (
      <Reveal delay={delay} className={cx("lift flex flex-col overflow-hidden rounded-[20px] border border-line bg-surface", className)}>
        <div className="p-6 pb-4">
          <Icon className="size-5 text-clay" aria-hidden />
          <h3 className="mt-3 font-display text-xl font-semibold">{F[i].title}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{F[i].text}</p>
        </div>
        <div className="mt-auto px-6 pb-6" aria-hidden>
          {children}
        </div>
      </Reveal>
    );
  };

  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Oyla">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-[15px] text-ink-2 md:flex">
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
            <div className="hidden items-center gap-2 lg:flex">
              <LangSwitcher compact />
              <ThemeToggle />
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
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="paper-grain relative">
          <Shanyrak spin className="pointer-events-none absolute -right-56 -top-40 size-[720px] text-primary opacity-[0.09] lg:-right-32" />
          <div className="relative mx-auto grid max-w-6xl gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:pb-28 lg:pt-20">
            <div className="rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-clay/25 bg-clay-soft/70 px-3 py-1 text-sm font-medium text-clay">
                <Sparkles className="size-4" aria-hidden /> {L.heroEyebrow}
              </p>
              <h1 className="mt-6 text-[40px] font-semibold leading-[1.05] tracking-[-0.025em] break-words sm:text-[56px] lg:text-[60px] xl:text-[64px]">
                {L.heroPre}{" "}
                <span className="relative inline-block whitespace-nowrap italic text-primary">
                  {L.heroEm}
                  <Scribble className="absolute -bottom-1.5 left-[-4%] h-3.5 w-[108%] text-clay sm:-bottom-2.5 sm:h-5" />
                </span>
                {L.heroPost ? ` ${L.heroPost}` : ""}
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-2 sm:text-[19px]">{L.heroSub}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={startHref} className={buttonClass("primary", "lg", "h-13 px-7 text-[17px]")}>
                  {L.heroCta} <ArrowRight className="size-5" aria-hidden />
                </Link>
                <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "lg", "h-13 px-6 text-[17px]")}>
                  <Send className="size-5" aria-hidden /> {L.heroCtaTg}
                </a>
              </div>
              <p className="mt-5 flex items-center gap-2 text-sm text-ink-3">
                <Lock className="size-4 shrink-0" aria-hidden /> {L.heroNote}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2 lg:hidden">
                <LangSwitcher compact />
                <ThemeToggle />
              </div>
            </div>

            {/* Product composition */}
            <div className="relative mx-auto w-full max-w-[540px] lg:h-[560px]" aria-hidden>
              <Card className="relative z-10 shadow-[var(--shadow-soft)] lg:absolute lg:left-0 lg:top-[72px] lg:w-[440px]">
                <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                  <span className="size-2.5 rounded-full bg-clay/70" />
                  <span className="size-2.5 rounded-full bg-ochre/70" />
                  <span className="size-2.5 rounded-full bg-ok/70" />
                  <span className="ml-3 grid size-6 place-items-center rounded-full bg-clay-soft font-display text-xs font-semibold text-clay">{childName[0]}</span>
                  <span className="text-sm font-medium">{childName}</span>
                  <span className="text-sm text-ink-3">· {d.common.today}</span>
                </div>
                <div className="p-4">
                  <p className="rounded-xl bg-surface-2/80 px-4 py-3 text-[15px] leading-relaxed text-ink">{L.demoNote}</p>
                  <div className="mt-3 rounded-xl bg-primary-soft px-4 py-3 text-sm">
                    <p className="flex items-center gap-2 font-medium text-primary">
                      <Check className="size-4 shrink-0" /> {L.demoSaved}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-ink-2">
                      <Sparkles className="size-4 shrink-0 text-ok" /> {L.demoHelped}
                    </p>
                  </div>
                </div>
              </Card>

              <div className="float relative z-20 mt-4 w-[78%] sm:w-[250px] lg:absolute lg:-right-2 lg:top-0 lg:mt-0" style={{ ["--tilt" as string]: "3deg" }}>
                <Card className="overflow-hidden shadow-[var(--shadow-soft)]">
                  <div className="relative py-3.5 pl-5 pr-4">
                    <span className={cx("absolute inset-y-0 left-0 w-1", CATEGORY_BAR.win)} />
                    <Badge tone={CATEGORY_TONE.win}>{d.categories.win}</Badge>
                    <p className="mt-1.5 text-[15px] leading-snug">{L.demoEntries[0].text}</p>
                  </div>
                </Card>
              </div>

              <div className="float-slow absolute -left-8 bottom-12 z-20 hidden w-[250px] lg:block" style={{ ["--tilt" as string]: "-2deg" }}>
                <Card className="bg-sky-soft p-3 shadow-[var(--shadow-soft)]">
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-sky">
                    <Send className="size-3.5" /> @{BOT_USERNAME}
                  </div>
                  <p className="rounded-2xl rounded-bl-md bg-surface px-3 py-2 text-[13.5px] leading-snug text-ink">{L.tgDemo[1].text}</p>
                </Card>
              </div>

              <div className="absolute -bottom-2 right-0 z-0 hidden w-[278px] rotate-[-2deg] lg:block">
                <Card className="p-4 shadow-[var(--shadow-soft)]">
                  <p className="flex items-center gap-2 font-display font-semibold">
                    <CalendarDays className="size-4 text-clay" /> {d.meetings.briefTitle}
                  </p>
                  <ul className="mt-2.5 flex flex-col gap-1.5">
                    {P.briefItems.map((b) => (
                      <li key={b} className="flex gap-2 text-[13.5px] leading-snug text-ink-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-primary" /> {b}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* ── Trilingual marquee ───────────────────────────────── */}
        <div className="overflow-hidden border-y border-line bg-surface py-4" aria-hidden>
          <div className="marquee flex w-max items-center gap-8 whitespace-nowrap font-display text-[26px] italic text-ink-2">
            {[...MARQUEE, ...MARQUEE].map((w, i) => (
              <span key={i} className="flex items-center gap-8">
                {w}
                <Mark className="size-5 text-clay" />
              </span>
            ))}
          </div>
        </div>

        {/* ── Problem ──────────────────────────────────────────── */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <span className="block font-display text-[96px] leading-[0.6] text-clay/40" aria-hidden>
              “
            </span>
            <h2 className="text-[32px] font-semibold leading-tight sm:text-[40px]">{L.problemTitle}</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">{L.problemText}</p>
          </Reveal>
          <Reveal delay={120} className="relative">
            <div className="flex flex-wrap gap-2.5 lg:hidden" aria-hidden>
              {L.scattered.map((s) => (
                <span key={s} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink-2 shadow-sm">
                  {s}
                </span>
              ))}
            </div>
            <div className="relative hidden h-[380px] lg:block" aria-hidden>
              {L.scattered.map((s, i) => (
                <span
                  key={s}
                  className="absolute rounded-lg border border-line bg-surface px-3.5 py-2 text-[15px] text-ink-2 shadow-[var(--shadow-soft)]"
                  style={{ left: SCATTER[i].l, top: SCATTER[i].t, transform: `rotate(${SCATTER[i].r}deg)` }}
                >
                  {s}
                </span>
              ))}
              <span className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-ink shadow-[var(--shadow-soft)] ring-8 ring-primary-soft">
                <Mark className="size-12" />
              </span>
            </div>
          </Reveal>
        </section>

        {/* ── How ──────────────────────────────────────────────── */}
        <section id="how" className="scroll-mt-20 border-y border-line bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <Reveal>
              <h2 className="text-[32px] font-semibold sm:text-[40px]">{L.howTitle}</h2>
            </Reveal>
            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {L.how.map((s, i) => (
                <Reveal as="li" key={s.title} delay={i * 110} className="lift flex flex-col rounded-[20px] border border-line bg-surface p-6">
                  <span className="font-display text-5xl font-semibold leading-none text-primary/25">0{i + 1}</span>
                  <div className="my-6 h-[124px] rounded-2xl bg-surface-2/70 p-4" aria-hidden>
                    {i === 0 ? (
                      <div className="flex h-full flex-col justify-between">
                        <p className="w-[88%] rounded-xl rounded-bl-sm bg-surface px-3 py-2 text-[13px] leading-snug text-ink shadow-sm">{L.demoNote.slice(0, 64)}…</p>
                        <div className="flex items-center gap-2 self-end">
                          <ArrowRight className="size-4 text-ink-3" />
                          <Badge tone="sky">{d.categories.school}</Badge>
                        </div>
                      </div>
                    ) : i === 1 ? (
                      <div className="flex h-full gap-3">
                        <div className="flex w-[40%] flex-col gap-1.5 rounded-lg bg-surface p-2.5 shadow-sm">
                          <span className="h-1.5 w-3/4 rounded bg-line-strong" />
                          <span className="h-1.5 w-full rounded bg-line" />
                          <span className="h-1.5 w-full rounded bg-ochre/40" />
                          <span className="h-1.5 w-5/6 rounded bg-ochre/40" />
                          <span className="h-1.5 w-full rounded bg-line" />
                          <span className="h-1.5 w-2/3 rounded bg-line" />
                        </div>
                        <ul className="flex flex-1 flex-col justify-center gap-1.5">
                          {P.docPoints.map((p) => (
                            <li key={p} className="flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-2">
                              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-clay" /> {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="flex h-full flex-col justify-center gap-3">
                        <div className="flex -space-x-2.5">
                          {["A", "Т", "Ә", "П"].map((x, k) => (
                            <span
                              key={k}
                              className={cx(
                                "grid size-10 place-items-center rounded-full border-2 border-surface font-display font-semibold",
                                ["bg-clay-soft text-clay", "bg-sky-soft text-sky", "bg-ochre-soft text-ochre", "bg-plum-soft text-plum"][k],
                              )}
                            >
                              {x}
                            </span>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone="sky">{d.roles.teacher}</Badge>
                          <Badge tone="ochre">{d.roles.tutor}</Badge>
                          <Badge tone="plum">{d.roles.relative}</Badge>
                        </div>
                      </div>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.text}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ── Features (bento) ─────────────────────────────────── */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <Reveal>
            <h2 className="max-w-2xl text-[32px] font-semibold sm:text-[40px]">{L.featuresTitle}</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {feature(
              0,
              <div className="flex flex-col gap-2.5 rounded-2xl bg-surface-2/70 p-4">
                <p className="max-w-[80%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13.5px] text-primary-ink">{P.chatQ}</p>
                <div className="flex max-w-[92%] gap-2">
                  <Mark className="mt-1 size-5 shrink-0 text-primary" />
                  <p className="rounded-2xl rounded-bl-md bg-surface px-3.5 py-2 text-[13.5px] leading-relaxed text-ink">{P.chatA}</p>
                </div>
              </div>,
              "md:col-span-2 lg:col-span-4",
            )}
            {feature(
              1,
              <ul className="relative flex flex-col gap-2 pl-5">
                <span className="stitch absolute bottom-2 left-1 top-2 w-[2px]" />
                {P.storyItems.map((s, i) => {
                  const cat = (["win", "regulation", "communication"] as Category[])[i];
                  return (
                    <li key={s} className="relative rounded-xl border border-line bg-surface px-3 py-2 text-[13.5px]">
                      <span className={cx("absolute -left-[18px] top-3 size-2.5 rounded-full ring-4 ring-surface", CATEGORY_BAR[cat])} />
                      {s}
                    </li>
                  );
                })}
              </ul>,
              "lg:col-span-2",
              80,
            )}
            {feature(
              3,
              <div className="rounded-2xl bg-sky-soft/60 p-4">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <FileText className="size-4 text-sky" /> {P.docTitle}
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {P.docPoints.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-[13px] text-ink-2">
                      <Check className="size-3.5 shrink-0 text-sky" /> {p}
                    </li>
                  ))}
                </ul>
              </div>,
              "lg:col-span-2",
            )}
            {feature(
              4,
              <div className="rounded-2xl bg-clay-soft/60 p-4">
                {P.briefItems.map((b) => (
                  <p key={b} className="flex items-start gap-2 py-0.5 text-[13px] leading-snug text-ink-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-clay" /> {b}
                  </p>
                ))}
              </div>,
              "lg:col-span-2",
              80,
            )}
            {feature(
              5,
              <div className="rounded-2xl bg-surface-2/70 p-4">
                <p className="text-sm font-medium">{P.goalTitle}</p>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface">
                  <div className="h-full w-2/3 rounded-full bg-primary" />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {P.goalSteps.map((s, i) => (
                    <span key={s} className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs", i < 2 ? "bg-primary-soft text-primary" : "bg-surface text-ink-3")}>
                      {i < 2 ? <Check className="size-3" /> : null}
                      {s}
                    </span>
                  ))}
                </div>
              </div>,
              "lg:col-span-2",
              160,
            )}
            {feature(
              6,
              <div className="rounded-2xl bg-surface-2/70 p-4">
                <p className="text-sm font-medium">{P.taskTitle}</p>
                <p className="mt-2 rounded-lg bg-ok-soft px-3 py-1.5 text-[13px] text-ok">
                  <Check className="mr-1 inline size-3.5" /> {P.taskNote}
                </p>
              </div>,
              "lg:col-span-2",
            )}
            {feature(
              2,
              <div className="flex flex-wrap gap-1.5">
                {P.profileChips.map((c, i) => (
                  <span key={c} className={cx("rounded-full px-3 py-1 text-[13px]", ["bg-ok-soft text-ok", "bg-sky-soft text-sky", "bg-primary-soft text-primary", "bg-ochre-soft text-ochre"][i % 4])}>
                    {c}
                  </span>
                ))}
              </div>,
              "lg:col-span-2",
              80,
            )}
            {feature(
              7,
              <div className="rounded-2xl border border-dashed border-line-strong p-4">
                {P.reportLines.map((r, i) => (
                  <div key={r} className="flex items-center gap-2 py-1">
                    <span className="font-display text-sm text-ink-3">{i + 1}.</span>
                    <span className="text-[13.5px] text-ink-2">{r}</span>
                    <span className="ml-auto h-1.5 w-12 shrink-0 rounded bg-line" />
                  </div>
                ))}
              </div>,
              "lg:col-span-2",
              160,
            )}
          </div>
        </section>

        {/* ── Telegram ─────────────────────────────────────────── */}
        <section className="border-y border-line bg-sky-soft/40">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2">
            <Reveal>
              <h2 className="text-[32px] font-semibold sm:text-[40px]">{L.tgTitle}</h2>
              <p className="mt-5 text-lg leading-relaxed text-ink-2">{L.tgText}</p>
              <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg", "mt-8")}>
                <Send className="size-5" aria-hidden /> @{BOT_USERNAME}
              </a>
            </Reveal>
            <Reveal delay={120} className="flex justify-center">
              <div className="w-[300px] max-w-full rounded-[44px] border border-line-strong bg-ink p-3 shadow-[var(--shadow-soft)]" aria-hidden>
                <div className="overflow-hidden rounded-[34px] bg-surface">
                  <div className="flex items-center gap-2.5 border-b border-line bg-surface px-4 pb-3 pt-6">
                    <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-ink">
                      <Mark className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold leading-tight">Oyla</p>
                      <p className="text-xs text-ink-3">@{BOT_USERNAME}</p>
                    </div>
                  </div>
                  <div className="flex min-h-[340px] flex-col justify-end gap-2.5 bg-sky-soft/50 px-3 py-4">
                    {L.tgDemo.map((m, i) => (
                      <p
                        key={i}
                        className={cx(
                          "max-w-[86%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug",
                          m.me ? "self-end rounded-br-md bg-primary text-primary-ink" : "self-start rounded-bl-md bg-surface text-ink shadow-sm",
                        )}
                      >
                        {m.text}
                      </p>
                    ))}
                    <div className="mt-1 flex gap-1.5 self-start">
                      {["/today", "/week", "/sos"].map((c) => (
                        <span key={c} className="rounded-lg bg-surface/80 px-2.5 py-1 text-xs text-ink-2">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── Trust ────────────────────────────────────────────── */}
        <section id="trust" className="relative scroll-mt-20 overflow-hidden bg-primary text-primary-ink">
          <Shanyrak className="pointer-events-none absolute -bottom-64 -left-40 size-[620px] opacity-[0.12]" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.15fr]">
            <Reveal>
              <ShieldCheck className="size-10 opacity-90" aria-hidden />
              <h2 className="mt-5 text-[32px] font-semibold sm:text-[40px]">{L.trustTitle}</h2>
              <p className="mt-4 max-w-md text-lg opacity-85">{d.common.notMedical}</p>
              <Link href="/trust" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary-ink/30 px-4 font-medium hover:bg-primary-ink/10">
                {L.footerTrust} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Reveal>
            <ul className="grid gap-3 sm:grid-cols-2">
              {L.trust.map((t, i) => {
                const Icon = [Lock, ShieldCheck, Users, Trash2][i] ?? Check;
                return (
                  <Reveal as="li" key={t} delay={i * 80} className="rounded-[18px] border border-primary-ink/15 bg-primary-ink/[0.06] p-5">
                    <Icon className="size-5 opacity-80" aria-hidden />
                    <p className="mt-3 text-[16px] leading-snug">{t}</p>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── Pricing ──────────────────────────────────────────── */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <Reveal>
            <h2 className="text-[32px] font-semibold sm:text-[40px]">{L.pricingTitle}</h2>
            <p className="mt-4 max-w-2xl text-lg text-ink-2">{L.pricingPilot}</p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {L.plans.map((p, i) => (
              <Reveal
                key={p.name}
                delay={i * 100}
                className={cx("relative rounded-[22px] border p-7", i === 1 ? "border-primary bg-surface shadow-[var(--shadow-soft)]" : "border-line bg-surface/70")}
              >
                {i === 1 ? <span className="absolute -top-3 right-6 rounded-full bg-clay px-3 py-1 text-xs font-semibold text-white">{L.pilotBadge}</span> : null}
                <p className="font-display text-xl font-semibold">{p.name}</p>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="font-display text-5xl font-semibold tracking-tight">{p.price}</span>
                  <span className="text-ink-3">{p.period}</span>
                </p>
                <ul className="mt-6 flex flex-col gap-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5 text-[15.5px] text-ink-2">
                      <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 flex items-center gap-2 text-ink-2">
            <Users className="size-5 shrink-0 text-clay" aria-hidden /> {L.villageNote}
          </p>
        </section>

        {/* ── Final CTA ────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <Reveal className="relative overflow-hidden rounded-[28px] bg-clay-soft px-6 pb-40 pt-16 text-center sm:px-12">
            <h2 className="text-[34px] font-semibold sm:text-[46px]">{L.finalTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-ink-2">{L.finalText}</p>
            <Link href={startHref} className={buttonClass("primary", "lg", "relative z-10 mt-8 h-13 px-7 text-[17px]")}>
              {L.heroCta} <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Shanyrak className="pointer-events-none absolute -bottom-[210px] left-1/2 size-[420px] -translate-x-1/2 text-clay opacity-40" />
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Mark className="size-6 text-primary" />
            <span>
              {L.footerMade} · © {new Date().getFullYear()} Oyla
            </span>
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
