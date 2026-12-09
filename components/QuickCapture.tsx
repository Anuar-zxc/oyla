"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Check, Mic, Square } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { callAI, aiErrorText, type AIError } from "@/lib/ai";
import { supabaseBrowser } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/format";
import type { Category } from "@/lib/types";
import { Button, Textarea, Toggle, cx } from "./ui";
import { useDictation } from "./useDictation";

type CaptureResponse = {
  entry: { id: string; category: Category; summary: string | null };
  reminders: { title: string; due_at: string }[];
  ai: boolean;
  ai_error?: AIError;
  crisis?: string | null;
};

export function QuickCapture({
  childId,
  family,
  autoFocus,
  compact,
}: {
  childId: string;
  family: boolean;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const [text, setText] = useState("");
  const [isPrivate, setPrivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [result, setResult] = useState<CaptureResponse | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  const dict = useDictation(locale, (t) => {
    setUsedVoice(true);
    setText((prev) => (prev ? `${prev.trimEnd()} ${t}` : t));
  });

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  async function submit() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    setNote(null);
    setResult(null);
    dict.stop();
    const res = await callAI<CaptureResponse>("capture", {
      child_id: childId,
      text: body,
      is_private: isPrivate,
      source: usedVoice ? "voice" : "web",
    });
    if (res.ok) {
      setResult(res.data);
      if (res.data.crisis) setNote(res.data.crisis);
      else if (!res.data.ai && res.data.ai_error) setNote(aiErrorText(res.data.ai_error, d));
    } else {
      // The function was unreachable: save the note as is so nothing gets lost.
      const supabase = supabaseBrowser();
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("entries").insert({
        child_id: childId,
        author_id: u.user?.id,
        body: body.slice(0, 8000),
        is_private: isPrivate,
        source: usedVoice ? "voice" : "web",
      });
      if (error) {
        setNote(d.common.error);
        setBusy(false);
        return;
      }
      setNote(aiErrorText(res.error, d));
    }
    setText("");
    setUsedVoice(false);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface p-3 shadow-[var(--shadow-soft)] sm:p-4">
      <div className="-mx-1 mb-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {d.capture.starters.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setText((prev) => (prev ? `${prev.trimEnd()}\n${s}` : s));
              requestAnimationFrame(() => {
                const el = ref.current;
                if (el) {
                  el.focus();
                  el.setSelectionRange(el.value.length, el.value.length);
                }
              });
            }}
            className="min-h-8 shrink-0 cursor-pointer rounded-full border border-line bg-surface-2/60 px-3 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
          >
            {s.replace(/[:\s]+$/, "")}
          </button>
        ))}
      </div>
      <label htmlFor="capture" className="sr-only">
        {d.home.captureTitle}
      </label>
      <Textarea
        id="capture"
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
        }}
        placeholder={d.capture.placeholder}
        maxLength={8000}
        className={cx("border-0 bg-transparent px-1 focus:ring-0", compact ? "min-h-20" : "min-h-28")}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={dict.listening ? "clay" : "secondary"}
            size="sm"
            onClick={() => {
              if (dict.listening) dict.stop();
              else if (!dict.start()) setNote(d.capture.noSpeech);
            }}
            aria-pressed={dict.listening}
          >
            {dict.listening ? <Square className="size-4" /> : <Mic className="size-4" />}
            {dict.listening ? d.capture.listening : d.capture.dictate}
          </Button>
          {family ? (
            <div className="hidden sm:block">
              <Toggle checked={isPrivate} onChange={setPrivate} label={d.capture.private} />
            </div>
          ) : null}
        </div>
        <Button onClick={submit} loading={busy} disabled={!text.trim()}>
          {busy ? d.common.aiWorking : d.capture.send}
        </Button>
      </div>
      {family ? (
        <div className="mt-1 sm:hidden">
          <Toggle checked={isPrivate} onChange={setPrivate} label={d.capture.private} />
        </div>
      ) : null}

      {result ? (
        <div className="rise mt-3 rounded-xl bg-primary-soft px-3.5 py-3 text-[15px] text-primary" role="status">
          <p className="flex items-center gap-2 font-medium">
            <Check className="size-4" aria-hidden />
            {fmt(d.capture.savedIn, { category: d.categories[result.entry.category] ?? d.categories.other })}
          </p>
          {result.entry.summary ? <p className="mt-1 text-ink-2">{result.entry.summary}</p> : null}
          {result.reminders.map((r, i) => (
            <p key={i} className="mt-1 flex items-center gap-2 text-ink-2">
              <BellRing className="size-4 text-primary" aria-hidden />
              {fmt(d.capture.reminder, { title: r.title, when: fmtDateTime(r.due_at, locale) })}
            </p>
          ))}
        </div>
      ) : null}
      {note ? (
        <p className={cx("mt-3 whitespace-pre-line text-sm", result?.crisis ? "rounded-xl bg-danger-soft px-3.5 py-3 text-[15px] text-ink" : "text-ink-3")} role="status">
          {note}
          {result?.crisis ? (
            <a href="/app/help" className="mt-2 block font-medium text-danger underline">
              {d.nav.help}
            </a>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
