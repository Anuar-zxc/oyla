"use client";

import { useActionState, useState, useTransition } from "react";
import { CalendarDays, MapPin, Printer, Sparkles, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { callAI, aiErrorText } from "@/lib/ai";
import { createMeeting, deleteMeeting } from "@/app/app/actions";
import { fmtDateTime, toLocalInput } from "@/lib/format";
import type { Meeting } from "@/lib/types";
import { AddPanel } from "./AddPanel";
import { Markdown } from "./Markdown";
import { Button, EmptyState, Field, Input, Select, Textarea, cx } from "./ui";

const MEETING_ROLES = ["teacher", "tutor", "special_educator", "psychologist", "resource_specialist", "pmpk", "other"] as const;

function MeetingForm({ childId, close }: { childId: string; close: () => void }) {
  const { d } = useI18n();
  const m = d.meetings;
  const [state, action, pending] = useActionState(async (p: unknown, f: FormData) => {
    const r = await createMeeting(p, f);
    if (r.ok) close();
    return r;
  }, null);
  const tomorrow = new Date(Date.now() + 86400_000);
  tomorrow.setUTCHours(10, 0, 0, 0);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="child_id" value={childId} />
      <Field label={m.titleLabel} htmlFor="m-title" className="sm:col-span-2">
        <Input id="m-title" name="title" required maxLength={300} placeholder={m.titlePlaceholder} autoFocus />
      </Field>
      <Field label={m.with} htmlFor="m-with" optional={d.common.optional}>
        <Input id="m-with" name="with_whom" maxLength={200} placeholder={m.withPlaceholder} />
      </Field>
      <Field label={m.role} htmlFor="m-role">
        <Select id="m-role" name="role" defaultValue="teacher">
          {MEETING_ROLES.map((r) => (
            <option key={r} value={r}>
              {d.roles[r]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={m.when} htmlFor="m-when">
        <Input id="m-when" name="starts_at" type="datetime-local" required defaultValue={toLocalInput(tomorrow)} />
      </Field>
      <Field label={m.place} htmlFor="m-place" optional={d.common.optional}>
        <Input id="m-place" name="place" maxLength={300} />
      </Field>
      <Field label={m.notes} htmlFor="m-notes" optional={d.common.optional} className="sm:col-span-2">
        <Textarea id="m-notes" name="notes" />
      </Field>
      {state && !state.ok ? <p className="text-sm text-danger sm:col-span-2">{d.common.error}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {d.common.save}
        </Button>
      </div>
    </form>
  );
}

function MeetingCard({ m, past }: { m: Meeting; past?: boolean }) {
  const { d, locale } = useI18n();
  const [brief, setBrief] = useState(m.brief);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <article className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-5", past && "opacity-80", pending && "opacity-50")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm text-ink-3">
            <CalendarDays className="size-4" aria-hidden />
            {fmtDateTime(m.starts_at, locale)}
            {m.role ? ` · ${d.roles[m.role as keyof typeof d.roles] ?? m.role}` : ""}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold">{m.title}</h3>
          {m.with_whom ? <p className="text-[15px] text-ink-2">{m.with_whom}</p> : null}
          {m.place ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-3">
              <MapPin className="size-3.5" aria-hidden /> {m.place}
            </p>
          ) : null}
          {m.notes ? <p className="mt-2 whitespace-pre-line text-[15px] text-ink-2">{m.notes}</p> : null}
        </div>
        <div className="no-print flex items-center gap-1">
          {!past ? (
            <Button
              variant={brief ? "secondary" : "primary"}
              size="sm"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                setErr(null);
                const r = await callAI<{ brief: string }>("meeting_brief", { meeting_id: m.id });
                if (r.ok) setBrief(r.data.brief);
                else setErr(aiErrorText(r.error, d));
                setBusy(false);
              }}
            >
              {!busy ? <Sparkles className="size-4" aria-hidden /> : null}
              {busy ? d.common.aiWorking : brief ? d.common.regenerate : d.meetings.brief}
            </Button>
          ) : null}
          <button
            onClick={() => confirm(d.common.confirmDelete) && start(() => deleteMeeting(m.id))}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
            aria-label={d.common.delete}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {err ? <p className="mt-2 text-sm text-ink-3">{err}</p> : null}
      {brief ? (
        <div className="mt-4 rounded-xl bg-surface-2/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display font-semibold">{d.meetings.briefTitle}</p>
            <Button variant="ghost" size="sm" className="no-print" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden /> {d.common.print}
            </Button>
          </div>
          <Markdown text={brief} className="mt-2" />
        </div>
      ) : null}
    </article>
  );
}

export function MeetingsBoard({ childId, upcoming, past }: { childId: string; upcoming: Meeting[]; past: Meeting[] }) {
  const { d } = useI18n();
  return (
    <div className="flex flex-col gap-6">
      <div className="no-print">
        <AddPanel label={d.meetings.add}>{(close) => <MeetingForm childId={childId} close={close} />}</AddPanel>
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">{d.meetings.upcoming}</h2>
        {upcoming.length ? (
          <div className="flex flex-col gap-3">
            {upcoming.map((m) => (
              <MeetingCard key={m.id} m={m} />
            ))}
          </div>
        ) : (
          <EmptyState text={d.meetings.empty} />
        )}
      </section>
      {past.length ? (
        <section className="no-print">
          <h2 className="mb-3 text-lg font-semibold">{d.meetings.past}</h2>
          <div className="flex flex-col gap-3">
            {past.map((m) => (
              <MeetingCard key={m.id} m={m} past />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
