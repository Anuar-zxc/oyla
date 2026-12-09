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
import { Logo, Mark, MarkBadge } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Reveal } from "@/components/Reveal";
import { Scribble, Shanyrak } from "@/components/Ornament";
import { Badge, buttonClass, cx } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";
import { getUser } from "@/lib/data";
import { BOT_USERNAME } from "@/lib/env";
import { CATEGORY_BAR } from "@/lib/categories";
import type { Category } from "@/lib/types";

const MARQUEE = ["Тыныштық", "Спокойствие", "Calm", "Түсіну", "Понимание", "Understanding", "Қолдау", "Поддержка", "Support", "Үй", "Дом", "Home"];

const SCATTER = [
  { l: "2%", t: "4%", r: -6 },
  { l: "54%", t: "0%", r: 4 },
  { l: "18%", t: "26%", r: 3 },
  { l: "64%", t: "28%", r: -4 },
  { l: "0%", t: "56%", r: 5 },
  { l: "50%", t: "62%", r: -3 },
  { l: "12%", t: "84%", r: -2 },
  { l: "60%", t: "86%", r: 6 },
];
const CHIP_TONES = [
  "bg-sky-soft text-sky",
  "bg-sun-soft text-ochre",
  "bg-plum-soft text-plum",
  "bg-ok-soft text-ok",
  "bg-clay-soft text-clay",
  "bg-indigo-soft text-indigo",
  "bg-olive-soft text-olive",
  "bg-primary-soft text-primary",
];
const KICKER = { ru: "Знакомо?", kk: "Таныс па?", en: "Sound familiar?" } as const;

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cx("rounded-[22px] border border-line bg-surface", className)}>{children}</div>;
}

function IconTile({ icon: Icon, tone }: { icon: typeof Send; tone: string }) {
  return (
    <span className={cx("grid size-11 place-items-center rounded-2xl", tone)}>
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

export default async function Landing() {
  const { d, locale } = await getDict();
  const L = d.landing;
  const P = L.preview;
  const user = await getUser();
  const startHref = user ? "/app" : "/signup";
  const childName = locale === "en" ? "Aisha" : "Айша";
  const F = L.features;

  const feature = (i: number, icon: typeof Send, tone: string, bg: string, children: React.ReactNode, className?: string, delay = 0) => (
    <Reveal delay={delay} className={cx("lift flex flex-col overflow-hidden rounded-[26px] border border-line", bg, className)}>
      <div className="p-6 pb-4">
        <IconTile icon={icon} tone={tone} />
        <h3 className="mt-4 text-xl font-bold">{F[i].title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{F[i].text}</p>
      </div>
      <div className="mt-auto px-6 pb-6" aria-hidden>
        {children}
      </div>
    </Reveal>
  );

  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" aria-label="Oyla">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-[15px] font-medium text-ink-2 md:flex">
            <a href="#how" className="hover:text-primary">
              {L.navHow}
            </a>
            <a href="#features" className="hover:text-primary">
              {L.navFeatures}
            </a>
            <a href="#trust" className="hover:text-primary">
              {L.navTrust}
            </a>
            <a href="#pricing" className="hover:text-primary">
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
        <section className="relative isolate">
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
            <span className="blob drift -left-24 top-10 size-[420px] bg-[#7cc8f8]" />
            <span className="blob drift-2 right-[-120px] top-[-60px] size-[460px] bg-[#ffd75e]" />
            <span className="blob drift bottom-[-140px] left-[30%] size-[380px] bg-[#ffb3a3]" />
            <span className="blob drift-2 bottom-10 right-[18%] size-[260px] bg-[#9be7c4]" />
          </div>
          <div className="relative mx-auto grid max-w-6xl gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-28 lg:pt-20">
            <div className="pop">
              <p className="inline-flex items-center gap-2 rounded-full bg-surface/80 px-3.5 py-1.5 text-sm font-semibold text-ochre shadow-[var(--shadow-soft)] ring-1 ring-sun/50 backdrop-blur">
                <Sparkles className="size-4 text-sun" aria-hidden /> {L.heroEyebrow}
              </p>
              <h1 className="mt-6 text-[38px] font-extrabold leading-[1.05] tracking-[-0.035em] break-words sm:text-[54px] lg:text-[58px] xl:text-[62px]">
                {L.heroPre}{" "}
                <span className="relative inline-block whitespace-nowrap">
                  <span className="text-gradient">{L.heroEm}</span>
                  <Scribble className="absolute -bottom-2 left-[-4%] h-3.5 w-[108%] text-sun sm:-bottom-3 sm:h-5" />
                </span>
                {L.heroPost ? ` ${L.heroPost}` : ""}
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-2 sm:text-[19px]">{L.heroSub}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={startHref} className={buttonClass("primary", "lg", "h-14 px-7 text-[17px]")}>
                  {L.heroCta} <ArrowRight className="size-5" aria-hidden />
                </Link>
                <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "lg", "h-14 px-6 text-[17px]")}>
                  <Send className="size-5 text-primary" aria-hidden /> {L.heroCtaTg}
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
            <div className="relative mx-auto w-full max-w-[540px] lg:h-[580px]" aria-hidden>
              <Shanyrak spin className="pointer-events-none absolute left-1/2 top-1/2 hidden size-[560px] -translate-x-1/2 -translate-y-1/2 text-sun opacity-60 lg:block" />
              <Card className="pop relative z-10 overflow-hidden shadow-[var(--shadow-lg)] lg:absolute lg:left-0 lg:top-[84px] lg:w-[440px]">
                <div className="bg-sky-gradient flex items-center gap-2 px-4 py-3 text-white">
                  <span className="grid size-7 place-items-center rounded-full bg-white/20 font-display text-sm font-bold">{childName[0]}</span>
                  <span className="text-sm font-semibold">{childName}</span>
                  <span className="text-sm text-white/80">· {d.common.today}</span>
                  <span className="ml-auto rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium">Oyla</span>
                </div>
                <div className="p-4">
                  <p className="rounded-2xl bg-surface-2 px-4 py-3 text-[15px] leading-relaxed text-ink">{L.demoNote}</p>
                  <div className="mt-3 rounded-2xl bg-primary-soft px-4 py-3 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-primary">
                      <Check className="size-4 shrink-0" /> {L.demoSaved}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 text-ink-2">
                      <Sparkles className="size-4 shrink-0 text-ochre" /> {L.demoHelped}
                    </p>
                  </div>
                </div>
              </Card>

              <div className="float relative z-20 mt-4 w-[80%] sm:w-[250px] lg:absolute lg:-right-2 lg:top-2 lg:mt-0" style={{ ["--tilt" as string]: "4deg" }}>
                <Card className="overflow-hidden border-ok/30 shadow-[var(--shadow-lg)]">
                  <div className="relative bg-ok-soft py-3.5 pl-5 pr-4">
                    <span className={cx("absolute inset-y-0 left-0 w-1.5", CATEGORY_BAR.win)} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-ok">★ {d.categories.win}</span>
                    <p className="mt-1.5 text-[15px] font-medium leading-snug text-ink">{L.demoEntries[0].text}</p>
                  </div>
                </Card>
              </div>

              <div className="float-slow absolute -left-8 bottom-10 z-20 hidden w-[250px] lg:block" style={{ ["--tilt" as string]: "-3deg" }}>
                <div className="bg-sky-gradient rounded-[22px] p-3 text-white shadow-[var(--shadow-lg)]">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/90">
                    <Send className="size-3.5" /> @{BOT_USERNAME}
                  </div>
                  <p className="rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[13.5px] leading-snug text-[#0d1b2e]">{L.tgDemo[1].text}</p>
                </div>
              </div>

              <div className="absolute -bottom-2 right-0 z-0 hidden w-[278px] rotate-[-3deg] lg:block">
                <Card className="border-sun/40 bg-sun-soft p-4 shadow-[var(--shadow-lg)]">
                  <p className="flex items-center gap-2 font-display font-bold">
                    <CalendarDays className="size-4 text-ochre" /> {d.meetings.briefTitle}
                  </p>
                  <ul className="mt-2.5 flex flex-col gap-1.5">
                    {P.briefItems.map((b) => (
                      <li key={b} className="flex gap-2 text-[13.5px] leading-snug text-ink-2">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-ochre" /> {b}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* ── Trilingual marquee ───────────────────────────────── */}
        <div className="bg-sky-gradient overflow-hidden py-4 text-white" aria-hidden>
          <div className="marquee flex w-max items-center gap-8 whitespace-nowrap font-display text-[26px] font-bold">
            {[...MARQUEE, ...MARQUEE].map((w, i) => (
              <span key={i} className="flex items-center gap-8">
                {w}
                <Mark className="size-6 text-sun" />
              </span>
            ))}
          </div>
        </div>

        {/* ── Problem ──────────────────────────────────────────── */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-clay">{KICKER[locale]}</p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-tight sm:text-[42px]">{L.problemTitle}</h2>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink-2">{L.problemText}</p>
          </Reveal>
          <Reveal delay={120} className="relative">
            <div className="flex flex-wrap gap-2.5 lg:hidden" aria-hidden>
              {L.scattered.map((s, i) => (
                <span key={s} className={cx("rounded-xl px-3 py-1.5 text-sm font-medium", CHIP_TONES[i % CHIP_TONES.length])}>
                  {s}
                </span>
              ))}
            </div>
            <div className="relative hidden h-[400px] lg:block" aria-hidden>
              <span className="blob left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 bg-[#7cc8f8]" />
              {L.scattered.map((s, i) => (
                <span
                  key={s}
                  className={cx("absolute rounded-xl px-3.5 py-2 text-[15px] font-medium shadow-[var(--shadow-soft)]", i % 2 ? "float" : "float-slow", CHIP_TONES[i % CHIP_TONES.length])}
                  style={{ left: SCATTER[i].l, top: SCATTER[i].t, ["--tilt" as string]: `${SCATTER[i].r}deg`, animationDelay: `${-i * 0.7}s` }}
                >
                  {s}
                </span>
              ))}
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[30px] ring-8 ring-surface/70">
                <MarkBadge className="size-24 rounded-[28px]" />
              </span>
            </div>
          </Reveal>
        </section>

        {/* ── How ──────────────────────────────────────────────── */}
        <section id="how" className="relative isolate scroll-mt-20 overflow-hidden">
          <div aria-hidden className="absolute inset-0 -z-10">
            <span className="blob drift left-[-100px] top-20 size-[320px] bg-[#ffd75e] opacity-30" />
            <span className="blob drift-2 bottom-0 right-[-80px] size-[360px] bg-[#b8a6ff] opacity-30" />
          </div>
          <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
            <Reveal>
              <h2 className="text-[32px] font-extrabold sm:text-[42px]">{L.howTitle}</h2>
            </Reveal>
            <ol className="mt-12 grid gap-5 md:grid-cols-3">
              {L.how.map((s, i) => {
                const tone = ["bg-sky-soft", "bg-sun-soft", "bg-plum-soft"][i];
                const num = ["bg-sky-gradient text-white", "bg-sun text-[#2b1d00]", "bg-plum text-white"][i];
                return (
                  <Reveal as="li" key={s.title} delay={i * 110} className="lift flex flex-col rounded-[26px] border border-line bg-surface p-6 shadow-[var(--shadow-soft)]">
                    <span className={cx("grid size-12 place-items-center rounded-2xl font-display text-xl font-extrabold", num)}>{i + 1}</span>
                    <div className={cx("my-6 h-[128px] rounded-2xl p-4", tone)} aria-hidden>
                      {i === 0 ? (
                        <div className="flex h-full flex-col justify-between">
                          <p className="w-[90%] rounded-2xl rounded-bl-sm bg-surface px-3 py-2 text-[13px] leading-snug text-ink shadow-sm">{L.demoNote.slice(0, 64)}…</p>
                          <div className="flex items-center gap-2 self-end">
                            <ArrowRight className="size-4 text-sky" />
                            <Badge tone="sky">{d.categories.school}</Badge>
                          </div>
                        </div>
                      ) : i === 1 ? (
                        <div className="flex h-full gap-3">
                          <div className="flex w-[40%] flex-col gap-1.5 rounded-xl bg-surface p-2.5 shadow-sm">
                            <span className="h-1.5 w-3/4 rounded bg-line-strong" />
                            <span className="h-1.5 w-full rounded bg-line" />
                            <span className="h-1.5 w-full rounded bg-sun" />
                            <span className="h-1.5 w-5/6 rounded bg-sun" />
                            <span className="h-1.5 w-full rounded bg-line" />
                            <span className="h-1.5 w-2/3 rounded bg-line" />
                          </div>
                          <ul className="flex flex-1 flex-col justify-center gap-1.5">
                            {P.docPoints.map((p) => (
                              <li key={p} className="flex items-start gap-1.5 text-[12.5px] font-medium leading-snug text-ink-2">
                                <Check className="mt-0.5 size-3.5 shrink-0 text-ochre" /> {p}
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
                                  "grid size-11 place-items-center rounded-full border-[3px] border-surface font-display font-bold",
                                  ["bg-clay text-white", "bg-sky text-white", "bg-sun text-[#2b1d00]", "bg-plum text-white"][k],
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
                    <h3 className="text-xl font-bold">{s.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{s.text}</p>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </section>

        {/* ── Features (bento) ─────────────────────────────────── */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <Reveal>
            <h2 className="max-w-2xl text-[32px] font-extrabold sm:text-[42px]">{L.featuresTitle}</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {feature(
              0,
              MessagesSquare,
              "bg-sky-gradient text-white",
              "bg-sky-soft/60",
              <div className="flex flex-col gap-2.5 rounded-2xl bg-surface p-4 shadow-sm">
                <p className="max-w-[80%] self-end rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13.5px] text-primary-ink">{P.chatQ}</p>
                <div className="flex max-w-[94%] gap-2">
                  <MarkBadge className="mt-1 size-7 rounded-lg" />
                  <p className="rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-2 text-[13.5px] leading-relaxed text-ink">{P.chatA}</p>
                </div>
              </div>,
              "md:col-span-2 lg:col-span-4",
            )}
            {feature(
              1,
              BookOpen,
              "bg-ok text-white",
              "bg-ok-soft/60",
              <ul className="relative flex flex-col gap-2 pl-5">
                <span className="stitch absolute bottom-2 left-1 top-2 w-[3px]" />
                {P.storyItems.map((s, i) => {
                  const cat = (["win", "regulation", "communication"] as Category[])[i];
                  return (
                    <li key={s} className="relative rounded-xl bg-surface px-3 py-2 text-[13.5px] font-medium shadow-sm">
                      <span className={cx("absolute -left-[19px] top-3 size-3 rounded-full ring-4 ring-ok-soft", CATEGORY_BAR[cat])} />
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
              FileText,
              "bg-indigo text-white",
              "bg-indigo-soft/60",
              <div className="rounded-2xl bg-surface p-4 shadow-sm">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <FileText className="size-4 text-indigo" /> {P.docTitle}
                </p>
                <ul className="mt-2 flex flex-col gap-1">
                  {P.docPoints.map((p) => (
                    <li key={p} className="flex items-center gap-2 text-[13px] text-ink-2">
                      <Check className="size-3.5 shrink-0 text-indigo" /> {p}
                    </li>
                  ))}
                </ul>
              </div>,
              "lg:col-span-2",
            )}
            {feature(
              4,
              CalendarDays,
              "bg-sun text-[#2b1d00]",
              "bg-sun-soft/70",
              <div className="rounded-2xl bg-surface p-4 shadow-sm">
                {P.briefItems.map((b) => (
                  <p key={b} className="flex items-start gap-2 py-0.5 text-[13px] leading-snug text-ink-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-sun" /> {b}
                  </p>
                ))}
              </div>,
              "lg:col-span-2",
              80,
            )}
            {feature(
              5,
              Target,
              "bg-clay text-white",
              "bg-clay-soft/60",
              <div className="rounded-2xl bg-surface p-4 shadow-sm">
                <p className="text-sm font-semibold">{P.goalTitle}</p>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-surface-2">
                  <div className="bg-sky-gradient h-full w-2/3 rounded-full" />
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {P.goalSteps.map((s, i) => (
                    <span key={s} className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", i < 2 ? "bg-primary-soft text-primary" : "bg-surface-2 text-ink-3")}>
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
              ListChecks,
              "bg-olive text-white",
              "bg-olive-soft/60",
              <div className="rounded-2xl bg-surface p-4 shadow-sm">
                <p className="text-sm font-semibold">{P.taskTitle}</p>
                <p className="mt-2 rounded-xl bg-ok-soft px-3 py-1.5 text-[13px] font-medium text-ok">
                  <Check className="mr-1 inline size-3.5" /> {P.taskNote}
                </p>
              </div>,
              "lg:col-span-2",
            )}
            {feature(
              2,
              Smile,
              "bg-plum text-white",
              "bg-plum-soft/60",
              <div className="flex flex-wrap gap-1.5">
                {P.profileChips.map((c, i) => (
                  <span key={c} className={cx("rounded-full px-3 py-1 text-[13px] font-medium shadow-sm", ["bg-ok-soft text-ok", "bg-sky-soft text-sky", "bg-surface text-plum", "bg-sun-soft text-ochre"][i % 4])}>
                    {c}
                  </span>
                ))}
              </div>,
              "lg:col-span-2",
              80,
            )}
            {feature(
              7,
              ScrollText,
              "bg-primary text-primary-ink",
              "bg-primary-soft/60",
              <div className="rounded-2xl bg-surface p-4 shadow-sm">
                {P.reportLines.map((r, i) => (
                  <div key={r} className="flex items-center gap-2 py-1">
                    <span className="grid size-5 place-items-center rounded-md bg-primary-soft font-display text-xs font-bold text-primary">{i + 1}</span>
                    <span className="text-[13.5px] text-ink-2">{r}</span>
                    <span className="ml-auto h-1.5 w-10 shrink-0 rounded bg-line" />
                  </div>
                ))}
              </div>,
              "lg:col-span-2",
              160,
            )}
          </div>
        </section>

        {/* ── Telegram ─────────────────────────────────────────── */}
        <section className="relative isolate overflow-hidden">
          <div aria-hidden className="absolute inset-0 -z-10">
            <span className="blob drift right-[10%] top-10 size-[380px] bg-[#7cc8f8]" />
            <span className="blob drift-2 bottom-[-80px] right-[30%] size-[280px] bg-[#ffd75e] opacity-40" />
          </div>
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2">
            <Reveal>
              <IconTile icon={Send} tone="bg-sky-gradient text-white" />
              <h2 className="mt-5 text-[32px] font-extrabold sm:text-[42px]">{L.tgTitle}</h2>
              <p className="mt-5 text-lg leading-relaxed text-ink-2">{L.tgText}</p>
              <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg", "mt-8")}>
                <Send className="size-5" aria-hidden /> @{BOT_USERNAME}
              </a>
            </Reveal>
            <Reveal delay={120} className="flex justify-center">
              <div className="float w-[300px] max-w-full rounded-[46px] bg-[#0d1b2e] p-3 shadow-[var(--shadow-lg)] ring-1 ring-white/10" style={{ ["--tilt" as string]: "-2deg" }} aria-hidden>
                <div className="overflow-hidden rounded-[36px] bg-white">
                  <div className="bg-sky-gradient flex items-center gap-2.5 px-4 pb-3 pt-7 text-white">
                    <span className="grid size-9 place-items-center rounded-full bg-white/20 text-sun">
                      <Mark className="size-6" />
                    </span>
                    <div>
                      <p className="text-sm font-bold leading-tight">Oyla</p>
                      <p className="text-xs text-white/80">bot</p>
                    </div>
                  </div>
                  <div className="flex min-h-[340px] flex-col justify-end gap-2.5 bg-[#dbeefa] px-3 py-4">
                    {L.tgDemo.map((m, i) => (
                      <p
                        key={i}
                        className={cx(
                          "max-w-[86%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug",
                          m.me ? "self-end rounded-br-md bg-[#e2f7cb] text-[#0d1b2e]" : "self-start rounded-bl-md bg-white text-[#0d1b2e] shadow-sm",
                        )}
                      >
                        {m.text}
                      </p>
                    ))}
                    <div className="mt-1 flex gap-1.5 self-start">
                      {["/today", "/week", "/sos"].map((c) => (
                        <span key={c} className="rounded-lg bg-white/90 px-2.5 py-1 text-xs font-medium text-[#0b6fb0]">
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
        <section id="trust" className="bg-deep-gradient relative scroll-mt-20 overflow-hidden">
          <Shanyrak spin className="pointer-events-none absolute -bottom-56 -right-40 size-[620px] text-sun opacity-25" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.15fr]">
            <Reveal>
              <span className="grid size-12 place-items-center rounded-2xl bg-white/15 text-sun">
                <ShieldCheck className="size-6" aria-hidden />
              </span>
              <h2 className="mt-5 text-[32px] font-extrabold sm:text-[42px]">{L.trustTitle}</h2>
              <p className="mt-4 max-w-md text-lg text-white/85">{d.common.notMedical}</p>
              <Link href="/trust" className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-5 font-semibold text-[#0b4f80] hover:bg-white/90">
                {L.footerTrust} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Reveal>
            <ul className="grid gap-3 sm:grid-cols-2">
              {L.trust.map((t, i) => {
                const Icon = [Lock, ShieldCheck, Users, Trash2][i] ?? Check;
                return (
                  <Reveal as="li" key={t} delay={i * 80} className="rounded-[22px] border border-white/15 bg-white/10 p-5 backdrop-blur">
                    <Icon className="size-6 text-sun" aria-hidden />
                    <p className="mt-3 text-[16px] font-medium leading-snug text-white">{t}</p>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── Pricing ──────────────────────────────────────────── */}
        <section id="pricing" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-24 sm:px-6">
          <Reveal>
            <h2 className="text-[32px] font-extrabold sm:text-[42px]">{L.pricingTitle}</h2>
            <p className="mt-4 max-w-2xl text-lg text-ink-2">{L.pricingPilot}</p>
          </Reveal>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {L.plans.map((p, i) =>
              i === 1 ? (
                <Reveal key={p.name} delay={100} className="bg-sky-gradient relative rounded-[28px] p-[2px] shadow-[var(--shadow-lg)]">
                  <div className="h-full rounded-[26px] bg-surface p-7">
                    <span className="absolute -top-3.5 right-6 rounded-full bg-sun px-3.5 py-1 text-xs font-bold text-[#2b1d00] shadow">{L.pilotBadge}</span>
                    <p className="text-xl font-bold">{p.name}</p>
                    <p className="mt-4 flex items-baseline gap-2">
                      <span className="text-gradient font-display text-5xl font-extrabold tracking-tight">{p.price}</span>
                      <span className="text-ink-3">{p.period}</span>
                    </p>
                    <ul className="mt-6 flex flex-col gap-3">
                      {p.features.map((f) => (
                        <li key={f} className="flex gap-2.5 text-[15.5px] text-ink-2">
                          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-ink">
                            <Check className="size-3" aria-hidden />
                          </span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ) : (
                <Reveal key={p.name} className="rounded-[28px] border border-line bg-surface p-7">
                  <p className="text-xl font-bold">{p.name}</p>
                  <p className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-extrabold tracking-tight">{p.price}</span>
                    <span className="text-ink-3">{p.period}</span>
                  </p>
                  <ul className="mt-6 flex flex-col gap-3">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5 text-[15.5px] text-ink-2">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                          <Check className="size-3" aria-hidden />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ),
            )}
          </div>
          <p className="mt-6 flex items-center gap-2 font-medium text-ink-2">
            <Users className="size-5 shrink-0 text-primary" aria-hidden /> {L.villageNote}
          </p>
        </section>

        {/* ── Final CTA ────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <Reveal className="bg-deep-gradient relative overflow-hidden rounded-[32px] px-6 pb-44 pt-16 text-center sm:px-12">
            <span className="blob drift left-[-60px] top-[-60px] size-[260px] bg-[#29b6f6] opacity-40" />
            <h2 className="relative text-[34px] font-extrabold sm:text-[48px]">{L.finalTitle}</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/85">{L.finalText}</p>
            <Link href={startHref} className={buttonClass("sun", "lg", "relative z-10 mt-8 h-14 px-8 text-[17px]")}>
              {L.heroCta} <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Shanyrak spin className="pointer-events-none absolute -bottom-[230px] left-1/2 size-[460px] -translate-x-1/2 text-sun opacity-90" />
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <MarkBadge className="size-8 rounded-lg" />
            <span>
              {L.footerMade} · © {new Date().getFullYear()} Oyla
            </span>
          </div>
          <p className="max-w-xl">{d.common.notMedical}</p>
          <Link href="/trust" className="font-medium hover:text-primary">
            {L.footerTrust}
          </Link>
        </div>
      </footer>
    </div>
  );
}
