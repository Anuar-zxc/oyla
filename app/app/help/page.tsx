import Link from "next/link";
import { MessagesSquare, PenLine, Phone } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { getSupabase, requireChild } from "@/lib/data";
import { getDict } from "@/lib/i18n/server";

export default async function HelpPage() {
  const { child, access } = await requireChild();
  const { d } = await getDict();
  const supabase = await getSupabase();
  const [{ data: c }, { data: s }] = await Promise.all([
    supabase.from("children").select("what_helps").eq("id", child.id).maybeSingle(),
    supabase.from("strategies").select("id, title, how").eq("child_id", child.id).gte("rating", 2).order("rating", { ascending: false }).limit(6),
  ]);
  const strategies = (s as { id: string; title: string; how: string | null }[]) ?? [];
  const whatHelps = (c as { what_helps: string | null } | null)?.what_helps;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[30px] font-semibold text-clay sm:text-[36px]">{d.help.title}</h1>
      <p className="mt-2 text-lg text-ink-2">{d.help.sub}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{d.help.stepsTitle}</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {d.help.steps.map((st, i) => (
            <li key={st.title} className="flex gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-clay-soft font-display text-lg font-semibold text-clay">{i + 1}</span>
              <div>
                <p className="font-medium text-ink">{st.title}</p>
                <p className="text-[15.5px] text-ink-2">{st.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">
          {d.help.yours}: {child.name}
        </h2>
        {whatHelps || strategies.length ? (
          <div className="mt-3 flex flex-col gap-2">
            {whatHelps ? <p className="rounded-xl bg-primary-soft px-4 py-3 text-[15.5px] text-ink">{whatHelps}</p> : null}
            {strategies.map((st) => (
              <div key={st.id} className="rounded-xl border border-line bg-surface px-4 py-3">
                <p className="font-medium">{st.title}</p>
                {st.how ? <p className="text-[15px] text-ink-2">{st.how}</p> : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-ink-2">
            {d.help.yoursEmpty}{" "}
            <Link className="font-medium text-primary underline" href="/app/strategies">
              {d.nav.strategies}
            </Link>
          </p>
        )}
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        {access.family ? (
          <Link href="/app/chat" className={buttonClass("primary", "lg")}>
            <MessagesSquare className="size-5" aria-hidden /> {d.help.talk}
          </Link>
        ) : null}
        {access.add ? (
          <Link href="/app/story?new=1" className={buttonClass("secondary", "lg")}>
            <PenLine className="size-5" aria-hidden /> {d.help.record}
          </Link>
        ) : null}
      </div>

      <section className="mt-10 rounded-[var(--radius-card)] border border-danger/25 bg-danger-soft/60 p-5">
        <h2 className="text-lg font-semibold text-danger">{d.help.emergency}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {d.help.numbers.map((n) => (
            <li key={n.n}>
              <a href={`tel:${n.n}`} className="flex min-h-14 items-center gap-3 rounded-xl bg-surface px-4 py-2 hover:bg-surface-2">
                <Phone className="size-5 shrink-0 text-danger" aria-hidden />
                <span className="font-display text-2xl font-semibold text-ink">{n.n}</span>
                <span className="text-sm leading-snug text-ink-2">{n.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
