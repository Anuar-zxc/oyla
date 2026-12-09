"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Printer, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n";
import { callAI, aiErrorText } from "@/lib/ai";
import { deleteReport, updateReport } from "@/app/app/actions";
import { fmtDate } from "@/lib/format";
import type { Report } from "@/lib/types";
import { Markdown } from "./Markdown";
import { Button, EmptyState, Field, Input, Select, Textarea, cx } from "./ui";

const AUDIENCES = ["teacher", "tutor", "psychologist", "pmpk", "specialist", "family"] as const;

function ReportView({ r }: { r: Report }) {
  const { d, locale } = useI18n();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(r.content);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  return (
    <article className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-5", pending && "opacity-70")}>
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-3">
          {d.reports.audiences[r.audience as keyof typeof d.reports.audiences] ?? r.audience}
          {r.period_from ? ` · ${fmtDate(r.period_from, locale)} — ${fmtDate(r.period_to ?? r.period_from, locale)}` : ""} · {d.lang[r.lang as "kk"] ?? r.lang}
        </p>
        <div className="flex flex-wrap gap-1">
          <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)}>
            {editing ? d.common.cancel : d.common.edit}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? d.common.copied : d.common.copy}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" aria-hidden /> {d.common.print}
          </Button>
          <button
            onClick={() => confirm(d.common.confirmDelete) && start(() => deleteReport(r.id))}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
            aria-label={d.common.delete}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {editing ? (
        <div className="mt-3 flex flex-col gap-2">
          <label className="sr-only" htmlFor={`r-${r.id}`}>
            {d.reports.title}
          </label>
          <Textarea id={`r-${r.id}`} value={text} onChange={(e) => setText(e.target.value)} className="min-h-96 font-[inherit]" />
          <div>
            <Button
              loading={pending}
              onClick={() =>
                start(async () => {
                  await updateReport(r.id, text);
                  setEditing(false);
                })
              }
            >
              {d.common.save}
            </Button>
          </div>
        </div>
      ) : (
        <Markdown text={text} className="mt-4 text-ink" />
      )}
      <p className="mt-4 border-t border-line pt-3 text-xs text-ink-3">{d.reports.disclaimer}</p>
    </article>
  );
}

export function ReportsBoard({ childId, reports }: { childId: string; reports: Report[] }) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
  const [audience, setAudience] = useState<string>("teacher");
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [lang, setLang] = useState<string>(locale);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <form
        className="no-print grid gap-4 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr(null);
          const r = await callAI("report", { child_id: childId, audience, from, to, lang });
          if (!r.ok) setErr(aiErrorText(r.error, d));
          setBusy(false);
          router.refresh();
        }}
      >
        <Field label={d.reports.audience} htmlFor="r-aud">
          <Select id="r-aud" value={audience} onChange={(e) => setAudience(e.target.value)}>
            {AUDIENCES.map((a) => (
              <option key={a} value={a}>
                {d.reports.audiences[a]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={d.reports.from} htmlFor="r-from">
          <Input id="r-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label={d.reports.to} htmlFor="r-to">
          <Input id="r-to" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label={d.reports.language} htmlFor="r-lang">
          <Select id="r-lang" value={lang} onChange={(e) => setLang(e.target.value)}>
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {d.lang[l]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit" loading={busy}>
            {busy ? d.common.aiWorking : d.reports.generate}
          </Button>
          {err ? <p className="text-sm text-ink-3">{err}</p> : null}
        </div>
      </form>

      {reports.length ? (
        <div className="flex flex-col gap-4">
          {reports.map((r) => (
            <ReportView key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <EmptyState text={d.reports.empty} />
      )}
    </div>
  );
}
