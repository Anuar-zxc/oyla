"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { createStrategy, deleteStrategy, setStrategyRating, takeStarter } from "@/app/app/actions";
import type { Strategy } from "@/lib/types";
import { AddPanel } from "./AddPanel";
import { Button, EmptyState, Field, Input, Textarea, cx } from "./ui";

function StrategyForm({ childId, close }: { childId: string; close: () => void }) {
  const { d } = useI18n();
  const s = d.strategies;
  const [state, action, pending] = useActionState(async (p: unknown, f: FormData) => {
    const r = await createStrategy(p, f);
    if (r.ok) close();
    return r;
  }, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="child_id" value={childId} />
      <Field label={s.titleLabel} htmlFor="s-title">
        <Input id="s-title" name="title" required maxLength={200} placeholder={s.titlePlaceholder} autoFocus />
      </Field>
      <Field label={s.when} htmlFor="s-when" optional={d.common.optional}>
        <Textarea id="s-when" name="when_to_use" placeholder={s.whenPlaceholder} className="min-h-20" />
      </Field>
      <Field label={s.how} htmlFor="s-how" optional={d.common.optional}>
        <Textarea id="s-how" name="how" placeholder={s.howPlaceholder} className="min-h-20" />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{s.rating}</legend>
        <div className="flex flex-wrap gap-2">
          {[
            [3, s.ratingGood],
            [2, s.ratingSome],
            [1, s.ratingNotYet],
          ].map(([v, label]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="rating" value={v} defaultChecked={v === 3} className="peer sr-only" />
              <span className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-3.5 text-sm text-ink-2 peer-checked:border-primary peer-checked:bg-primary-soft peer-checked:text-primary peer-focus-visible:outline-3 peer-focus-visible:outline-primary">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state && !state.ok ? <p className="text-sm text-danger">{d.common.error}</p> : null}
      <div>
        <Button type="submit" loading={pending}>
          {d.common.save}
        </Button>
      </div>
    </form>
  );
}

const RATING_STYLE: Record<number, string> = {
  3: "bg-ok-soft text-ok",
  2: "bg-ochre-soft text-ochre",
  1: "bg-surface-2 text-ink-3",
};

export function StrategiesBoard({
  childId,
  items,
  canAdd,
  family,
  me,
}: {
  childId: string;
  items: Strategy[];
  canAdd: boolean;
  family: boolean;
  me: string;
}) {
  const { d } = useI18n();
  const s = d.strategies;
  const [pending, start] = useTransition();
  const [taken, setTaken] = useState<Set<string>>(new Set(items.map((i) => i.title)));
  const label = (r: number) => (r === 3 ? s.ratingGood : r === 2 ? s.ratingSome : s.ratingNotYet);

  return (
    <div className={cx("flex flex-col gap-8", pending && "opacity-90")}>
      <section className="flex flex-col gap-4">
        {canAdd ? <AddPanel label={s.add}>{(close) => <StrategyForm childId={childId} close={close} />}</AddPanel> : null}
        {items.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((it) => (
              <article key={it.id} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold leading-snug">{it.title}</h3>
                  {family || it.created_by === me ? (
                    <button
                      onClick={() => confirm(d.common.confirmDelete) && start(() => deleteStrategy(it.id))}
                      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
                      aria-label={d.common.delete}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  ) : null}
                </div>
                {it.when_to_use ? (
                  <p className="mt-2 text-sm text-ink-3">
                    <span className="font-medium text-ink-2">{s.when}:</span> {it.when_to_use}
                  </p>
                ) : null}
                {it.how ? <p className="mt-1.5 text-[15px] text-ink-2">{it.how}</p> : null}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-3" role="group" aria-label={s.rating}>
                  {[3, 2, 1].map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={!canAdd}
                      aria-pressed={it.rating === r}
                      onClick={() => start(() => setStrategyRating(it.id, r))}
                      className={cx(
                        "min-h-8 cursor-pointer rounded-full px-2.5 text-xs font-medium transition-colors disabled:cursor-default",
                        it.rating === r ? RATING_STYLE[r] : "text-ink-3 hover:bg-surface-2",
                      )}
                    >
                      {label(r)}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState text={s.empty} />
        )}
      </section>

      {canAdd ? (
        <section>
          <h2 className="text-lg font-semibold">{s.library}</h2>
          <p className="mt-1 text-[15px] text-ink-2">{s.librarySub}</p>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {s.starter.map((st) => {
              const has = taken.has(st.title);
              return (
                <li key={st.title} className="stitch-x flex flex-col rounded-xl bg-surface-2/60 p-3.5 pb-3" style={{ backgroundPosition: "bottom" }}>
                  <p className="font-medium text-ink">{st.title}</p>
                  <p className="mt-1 text-sm text-ink-2">{st.text}</p>
                  <button
                    type="button"
                    disabled={has}
                    onClick={() => {
                      setTaken(new Set([...taken, st.title]));
                      start(() => takeStarter(childId, st.title, st.text));
                    }}
                    className="mt-2 inline-flex min-h-9 w-fit cursor-pointer items-center gap-1.5 rounded-lg px-1 text-sm font-medium text-primary hover:underline disabled:cursor-default disabled:text-ok disabled:no-underline"
                  >
                    {has ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                    {has ? s.taken : s.take}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
