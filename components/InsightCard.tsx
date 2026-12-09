"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { callAI, aiErrorText } from "@/lib/ai";
import { Markdown } from "./Markdown";
import { Button } from "./ui";

export function InsightCard({ childId, initial, canGenerate }: { childId: string; initial: string | null; canGenerate: boolean }) {
  const { d } = useI18n();
  const [content, setContent] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Sparkles className="size-5 text-ochre" aria-hidden />
        {d.home.insightTitle}
      </h2>
      {content ? (
        <Markdown text={content} className="mt-3" />
      ) : (
        <p className="mt-2 text-[15px] text-ink-2">{d.home.insightEmpty}</p>
      )}
      {canGenerate ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            setErr(null);
            const r = await callAI<{ content: string }>("weekly_insight", { child_id: childId });
            if (r.ok) setContent(r.data.content);
            else setErr(aiErrorText(r.error, d));
            setBusy(false);
          }}
        >
          {busy ? d.common.aiWorking : content ? d.common.regenerate : d.home.insightGenerate}
        </Button>
      ) : null}
      {err ? <p className="mt-2 text-sm text-ink-3">{err}</p> : null}
    </section>
  );
}
