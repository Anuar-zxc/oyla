"use client";

import { useState, useTransition } from "react";
import { Lock, MessageCircle, Send, Sparkles, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { addComment, deleteEntry } from "@/app/app/actions";
import { CATEGORY_BAR, CATEGORY_TONE } from "@/lib/categories";
import { fmtTime, fmtDateTime } from "@/lib/format";
import type { Comment, Entry } from "@/lib/types";
import { Badge, Button, Input, cx } from "./ui";

export function EntryCard({
  entry,
  names,
  me,
  canDelete,
  showDate,
}: {
  entry: Entry;
  names: Record<string, string>;
  me: string;
  canDelete: boolean;
  showDate?: boolean;
}) {
  const { d, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [pending, start] = useTransition();
  const [gone, setGone] = useState(false);
  const author = entry.author_id ? (entry.author_id === me ? d.common.you : names[entry.author_id] ?? "—") : "—";
  const showBody = entry.summary && entry.summary.trim() !== entry.body.trim();

  async function loadComments() {
    const { data } = await supabaseBrowser()
      .from("entry_comments")
      .select("id, entry_id, author_id, body, created_at")
      .eq("entry_id", entry.id)
      .order("created_at");
    setComments((data as Comment[]) ?? []);
  }

  if (gone) return null;

  return (
    <article className="group relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
      <span aria-hidden className={cx("absolute inset-y-0 left-0 w-1", CATEGORY_BAR[entry.category])} />
      <div className="py-3.5 pl-5 pr-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Badge tone={CATEGORY_TONE[entry.category]}>{d.categories[entry.category]}</Badge>
          <span className="text-ink-3">
            {showDate ? fmtDateTime(entry.occurred_at, locale) : fmtTime(entry.occurred_at, locale)} · {author}
          </span>
          {entry.is_private ? (
            <span className="inline-flex items-center gap-1 text-ink-3">
              <Lock className="size-3.5" aria-hidden />
              {d.story.privateBadge}
            </span>
          ) : null}
          {entry.source === "telegram" ? <span className="text-ink-3">· {d.story.fromTelegram}</span> : null}
        </div>

        <p className="mt-2 text-[15.5px] leading-relaxed text-ink">{entry.summary || entry.body}</p>
        {showBody ? (
          <details className="mt-1.5">
            <summary className="cursor-pointer text-sm text-ink-3 hover:text-ink-2">{d.common.more}</summary>
            <p className="mt-1.5 whitespace-pre-line text-[15px] text-ink-2">{entry.body}</p>
          </details>
        ) : null}
        {entry.helped ? (
          <p className="mt-2 flex items-start gap-2 rounded-lg bg-ok-soft px-2.5 py-1.5 text-sm text-ok">
            <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
            {entry.helped}
          </p>
        ) : null}
        {entry.tags?.length ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {entry.tags.slice(0, 6).map((t) => (
              <span key={t} className="text-xs text-ink-3">
                #{t}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-2 flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !open;
              setOpen(next);
              if (next && comments === null) loadComments();
            }}
            aria-expanded={open}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-surface-2 hover:text-ink"
          >
            <MessageCircle className="size-4" aria-hidden />
            {d.story.comments}
            {comments?.length ? ` · ${comments.length}` : ""}
          </button>
          {canDelete || entry.author_id === me ? (
            <button
              type="button"
              onClick={() => {
                if (!confirm(d.common.confirmDelete)) return;
                setGone(true);
                start(() => deleteEntry(entry.id));
              }}
              className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 opacity-70 hover:bg-danger-soft hover:text-danger hover:opacity-100"
              aria-label={d.story.deleteEntry}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>

        {open ? (
          <div className="mt-2 border-t border-line pt-3">
            {comments === null ? (
              <p className="text-sm text-ink-3">{d.common.loading}</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {comments.map((c) => (
                  <li key={c.id} className="text-[15px]">
                    <span className="font-medium text-ink">
                      {c.author_id === me ? d.common.you : names[c.author_id ?? ""] ?? "—"}
                    </span>
                    <span className="ml-2 text-xs text-ink-3">{fmtDateTime(c.created_at, locale)}</span>
                    <p className="text-ink-2">{c.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const body = draft.trim();
                if (!body) return;
                start(async () => {
                  const r = await addComment(entry.id, body);
                  if (r.ok) {
                    setDraft("");
                    await loadComments();
                  }
                });
              }}
            >
              <label className="sr-only" htmlFor={`c-${entry.id}`}>
                {d.story.commentPlaceholder}
              </label>
              <Input
                id={`c-${entry.id}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={d.story.commentPlaceholder}
                maxLength={2000}
              />
              <Button type="submit" variant="secondary" loading={pending} aria-label={d.story.addComment}>
                {!pending ? <Send className="size-4" /> : null}
              </Button>
            </form>
          </div>
        ) : null}
      </div>
    </article>
  );
}
