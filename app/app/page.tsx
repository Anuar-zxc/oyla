import Link from "next/link";
import { ArrowRight, BellRing, CalendarDays, LifeBuoy, ListChecks } from "lucide-react";
import { QuickCapture } from "@/components/QuickCapture";
import { EntryCard } from "@/components/EntryCard";
import { InsightCard } from "@/components/InsightCard";
import { EmptyState, SectionTitle } from "@/components/ui";
import { Shanyrak } from "@/components/Ornament";
import { fmt } from "@/lib/i18n";
import { getNames, getProfile, getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { fmtDateTime, fmtDate, greetingKey } from "@/lib/format";
import type { Entry } from "@/lib/types";

function weekStart() {
  const now = new Date(Date.now() + 5 * 3600_000);
  const dow = (now.getUTCDay() + 6) % 7;
  now.setUTCDate(now.getUTCDate() - dow);
  return now.toISOString().slice(0, 10);
}

export default async function HomePage() {
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d, locale } = await getDict();
  const supabase = await getSupabase();
  const profile = await getProfile();
  const names = await getNames();
  const nowIso = new Date().toISOString();
  const soon = new Date(Date.now() + 14 * 86400_000).toISOString();

  const weekIso = new Date(`${weekStart()}T00:00:00+05:00`).toISOString();
  const [weekAll, weekWins] = access.story
    ? await Promise.all([
        supabase.from("entries").select("id", { count: "exact", head: true }).eq("child_id", child.id).gte("occurred_at", weekIso),
        supabase.from("entries").select("id", { count: "exact", head: true }).eq("child_id", child.id).eq("category", "win").gte("occurred_at", weekIso),
      ])
    : [{ count: 0 }, { count: 0 }];
  const [entriesQ, remindersQ, meetingsQ, tasksQ, goalsQ, insightQ] = await Promise.all([
    access.story
      ? supabase.from("entries").select("*").eq("child_id", child.id).order("occurred_at", { ascending: false }).limit(5)
      : Promise.resolve({ data: [] }),
    supabase
      .from("reminders")
      .select("id, title, due_at")
      .eq("child_id", child.id)
      .eq("done", false)
      .gte("due_at", new Date(Date.now() - 6 * 3600_000).toISOString())
      .lte("due_at", soon)
      .order("due_at")
      .limit(5),
    access.family
      ? supabase.from("meetings").select("id, title, with_whom, starts_at").eq("child_id", child.id).gte("starts_at", nowIso).lte("starts_at", soon).order("starts_at").limit(4)
      : Promise.resolve({ data: [] }),
    supabase.from("tasks").select("id, title, due_on").eq("child_id", child.id).eq("status", "open").order("due_on", { ascending: true, nullsFirst: false }).limit(4),
    supabase.from("goals").select("id, title, status, goal_steps(id, done)").eq("child_id", child.id).eq("status", "active").order("created_at").limit(3),
    access.family
      ? supabase.from("insights").select("content").eq("child_id", child.id).eq("week_start", weekStart()).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const entries = (entriesQ.data as Entry[]) ?? [];
  const reminders = (remindersQ.data as { id: string; title: string; due_at: string }[]) ?? [];
  const meetings = (meetingsQ.data as { id: string; title: string; with_whom: string | null; starts_at: string }[]) ?? [];
  const tasks = (tasksQ.data as { id: string; title: string; due_on: string | null }[]) ?? [];
  const goals = (goalsQ.data as unknown as { id: string; title: string; goal_steps: { id: string; done: boolean }[] }[]) ?? [];
  const insight = (insightQ.data as { content: string } | null)?.content ?? null;
  const upcoming = [
    ...meetings.map((m) => ({ id: m.id, at: m.starts_at, title: m.with_whom ? `${m.title} · ${m.with_whom}` : m.title, kind: "meeting" as const })),
    ...reminders.map((r) => ({ id: r.id, at: r.due_at, title: r.title, kind: "reminder" as const })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const firstName = (profile?.display_name ?? "").split(" ")[0];

  return (
    <div className="flex flex-col gap-8">
      <header className="bg-sky-gradient relative isolate overflow-hidden rounded-[28px] px-6 py-7 text-white shadow-[var(--shadow-lg)] sm:px-9 sm:py-10">
        <span aria-hidden className="blob drift right-[10%] top-[-80px] -z-10 size-[260px] bg-[#ffd75e] opacity-40" />
        <Shanyrak spin className="pointer-events-none absolute -right-24 -top-28 -z-10 size-[400px] text-sun opacity-60" />
        <p className="text-white/80 first-letter:uppercase">{fmtDate(new Date(), locale, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="mt-1 text-[32px] font-extrabold leading-tight sm:text-[44px]">
          {d.home[greetingKey()]}
          {firstName ? <span className="text-sun">, {firstName}</span> : ""}
        </h1>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/20 py-1 pl-1 pr-3 text-sm font-semibold backdrop-blur">
            <span className="grid size-6 place-items-center rounded-full bg-sun font-display text-xs font-bold text-[#2b1d00]">{child.name.slice(0, 1).toUpperCase()}</span>
            {child.name}
          </span>
          {access.story ? (
            <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-medium backdrop-blur">
              {fmt(d.home.weekStats, { n: weekAll.count ?? 0, w: weekWins.count ?? 0 })}
            </span>
          ) : null}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-8">
          {access.add ? (
            <section>
              <SectionTitle>{d.home.captureTitle}</SectionTitle>
              <QuickCapture childId={child.id} family={access.family} />
            </section>
          ) : null}

          {access.story ? (
            <section>
              <SectionTitle
                action={
                  entries.length ? (
                    <Link href="/app/story" className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-primary hover:underline">
                      {d.home.seeAll} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  ) : null
                }
              >
                {d.home.recent}
              </SectionTitle>
              {entries.length ? (
                <div className="flex flex-col gap-3">
                  {entries.map((e) => (
                    <EntryCard key={e.id} entry={e} names={names} me={user.id} canDelete={access.family} showDate />
                  ))}
                </div>
              ) : (
                <EmptyState title={d.home.emptyStoryTitle} text={d.home.emptyStoryText} />
              )}
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-5">
          <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
            <h2 className="text-lg font-semibold">{d.home.upcoming}</h2>
            {upcoming.length ? (
              <ul className="mt-3 flex flex-col gap-3">
                {upcoming.slice(0, 6).map((u) => (
                  <li key={`${u.kind}-${u.id}`} className="flex gap-3">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-2">
                      {u.kind === "meeting" ? <CalendarDays className="size-4" aria-hidden /> : <BellRing className="size-4" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] leading-snug text-ink">{u.title}</span>
                      <span className="text-sm text-ink-3">{fmtDateTime(u.at, locale)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[15px] text-ink-2">{d.home.noUpcoming}</p>
            )}
            {tasks.length ? (
              <div className="stitch-x mt-4 pt-4">
                <Link href="/app/tasks" className="flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink">
                  <ListChecks className="size-4" aria-hidden /> {d.home.openTasks}: {tasks.length}
                </Link>
                <ul className="mt-2 flex flex-col gap-1">
                  {tasks.map((t) => (
                    <li key={t.id} className="text-[15px] text-ink">
                      {t.title}
                      {t.due_on ? <span className="text-ink-3"> · {fmtDate(t.due_on, locale)}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {access.family ? <InsightCard childId={child.id} initial={insight} canGenerate={entries.length > 0} /> : null}

          {goals.length ? (
            <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <h2 className="text-lg font-semibold">{d.home.goalsTitle}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {goals.map((g) => {
                  const total = g.goal_steps.length;
                  const done = g.goal_steps.filter((s) => s.done).length;
                  const pct = total ? Math.round((done / total) * 100) : 0;
                  return (
                    <li key={g.id}>
                      <Link href="/app/goals" className="block text-[15px] text-ink hover:underline">
                        {g.title}
                      </Link>
                      {total ? (
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-ink-3">
                            {done}/{total}
                          </span>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <Link
            href="/app/help"
            className="group rounded-[var(--radius-card)] border border-clay/25 bg-clay-soft p-5 transition-[filter] hover:brightness-[0.97]"
          >
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-clay">
              <LifeBuoy className="size-5" aria-hidden /> {d.home.helpNowTitle}
            </p>
            <p className="mt-1 text-[15px] text-ink-2">{d.home.helpNowText}</p>
          </Link>
        </aside>
      </div>
    </div>
  );
}
