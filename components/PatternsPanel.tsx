"use client";

import { useState } from "react";
import { ScanSearch } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { callAI, aiErrorText } from "@/lib/ai";
import { Markdown } from "./Markdown";
import { Button } from "./ui";

export function PatternsPanel({ childId }: { childId: string }) {
  const { d } = useI18n();
  const [content, setContent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <Button
        variant="secondary"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          const r = await callAI<{ content: string }>("patterns", { child_id: childId });
          if (r.ok) setContent(r.data.content);
          else setErr(aiErrorText(r.error, d));
          setBusy(false);
        }}
      >
        {!busy ? <ScanSearch className="size-4" aria-hidden /> : null}
        {busy ? d.common.aiWorking : d.story.patterns}
      </Button>
      {err ? <p className="text-sm text-ink-3">{err}</p> : null}
      {content ? (
        <section className="rise rounded-[var(--radius-card)] border border-ochre/30 bg-ochre-soft/50 p-5">
          <h2 className="text-lg font-semibold">{d.story.patternsTitle}</h2>
          <Markdown text={content} className="mt-3" />
          <p className="mt-4 text-sm text-ink-3">{d.story.patternsNote}</p>
        </section>
      ) : null}
    </div>
  );
}
