import Link from "next/link";
import { QuickCapture } from "@/components/QuickCapture";
import { EntryCard } from "@/components/EntryCard";
import { PatternsPanel } from "@/components/PatternsPanel";
import { EmptyState, PageHeader, cx } from "@/components/ui";
import { getNames, getSupabase, requireChild, requireUser } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";
import { CATEGORIES, isCategory } from "@/lib/categories";
import { dayKey, relativeDay } from "@/lib/format";
import type { Entry } from "@/lib/types";

export default async function StoryPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const { child, access } = await requireChild();
  const { d, locale } = await getDict();
  const supabase = await getSupabase();
  const names = await getNames();
  const cat = isCategory(sp.c) ? sp.c : null;
  const limit = Math.min(400, Math.max(30, Number(sp.n) || 40));

  let q = supabase.from("entries").select("*").eq("child_id", child.id).order("occurred_at", { ascending: false }).limit(limit + 1);
  if (cat) q = q.eq("category", cat);
  const { data } = await q;
  const all = (data as Entry[]) ?? [];
  const entries = all.slice(0, limit);
  const hasMore = all.length > limit;

  const groups: { key: string; label: string; items: Entry[] }[] = [];
  for (const e of entries) {
    const k = dayKey(e.occurred_at);
    let g = groups[groups.length - 1];
    if (!g || g.key !== k) {
      g = { key: k, label: relativeDay(e.occurred_at, locale, d.common), items: [] };
      groups.push(g);
    }
    g.items.push(e);
  }

  const chip = (value: string | null, label: string) => {
    const href = value ? `/app/story?c=${value}` : "/app/story";
    const on = value === cat;
    return (
      <Link
        key={value ?? "all"}
        href={href}
        aria-current={on ? "true" : undefined}
        className={cx(
          "inline-flex min-h-9 shrink-0 items-center rounded-full border px-3 text-sm transition-colors",
          on ? "border-primary bg-primary text-primary-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
        )}
      >
        {label}
      </Link>
    );
  };

  return (
    <div>
      <PageHeader title={d.story.title} sub={d.story.sub} />
      {access.add ? (
        <div className="mb-8">
          <QuickCapture childId={child.id} family={access.family} autoFocus={sp.new === "1"} compact />
        </div>
      ) : null}

      {access.story ? (
        <>
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <nav aria-label={d.story.filter} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
              {chip(null, d.common.all)}
              {CATEGORIES.map((c) => chip(c, d.categories[c]))}
            </nav>
            {access.family && entries.length >= 3 ? (
              <div className="lg:w-72 lg:shrink-0">
                <PatternsPanel childId={child.id} />
              </div>
            ) : null}
          </div>

          {groups.length ? (
            <div className="flex flex-col gap-7">
              {groups.map((g) => (
                <section key={g.key} className="relative">
                  <h2 className="mb-3 font-display text-base font-semibold capitalize text-ink-2">{g.label}</h2>
                  <div className="flex flex-col gap-3">
                    {g.items.map((e) => (
                      <EntryCard key={e.id} entry={e} names={names} me={user.id} canDelete={access.family} />
                    ))}
                  </div>
                </section>
              ))}
              {hasMore ? (
                <Link
                  href={`/app/story?${new URLSearchParams({ ...(cat ? { c: cat } : {}), n: String(limit + 40) })}`}
                  className="mx-auto inline-flex min-h-11 items-center rounded-xl border border-line-strong px-5 text-[15px] text-ink-2 hover:text-ink"
                  scroll={false}
                >
                  {d.story.loadMore}
                </Link>
              ) : null}
            </div>
          ) : (
            <EmptyState text={d.story.empty} />
          )}
        </>
      ) : null}
    </div>
  );
}
