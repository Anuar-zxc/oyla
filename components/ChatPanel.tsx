"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowUp, Mic, RotateCcw, Square } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { streamChat, aiErrorText } from "@/lib/ai";
import { clearChat } from "@/app/app/actions";
import { Markdown } from "./Markdown";
import { Button, Textarea, cx } from "./ui";
import { useDictation } from "./useDictation";
import { Mark } from "./Logo";

type Msg = { id: string; role: "user" | "assistant"; content: string };

export function ChatPanel({ childId, childName, initial }: { childId: string; childName: string; initial: Msg[] }) {
  const { d, locale } = useI18n();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const dict = useDictation(locale, (t) => setText((p) => (p ? `${p.trimEnd()} ${t}` : t)));

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  async function send(content: string) {
    const body = content.trim();
    if (!body || busy) return;
    dict.stop();
    setErr(null);
    setBusy(true);
    setText("");
    const userMsg: Msg = { id: crypto.randomUUID(), role: "user", content: body };
    const botId = crypto.randomUUID();
    setMsgs((m) => [...m, userMsg, { id: botId, role: "assistant", content: "" }]);
    const r = await streamChat(childId, body, (full) => setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, content: full } : x))));
    if (!r.ok) {
      setMsgs((m) => m.filter((x) => x.id !== botId));
      setErr(aiErrorText(r.error, d));
      setText(body);
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-[calc(100dvh-220px)] flex-col">
      <div className="flex-1">
        {msgs.length === 0 ? (
          <div className="flex flex-col items-start gap-4 py-6">
            <Mark className="size-10 text-primary" />
            <p className="max-w-lg text-[15.5px] text-ink-2">{d.chat.sub}</p>
            <div className="flex flex-col gap-2">
              {d.chat.suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="min-h-11 cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-left text-[15px] text-ink transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="flex flex-col gap-5 pb-4" aria-live="polite">
            {msgs.map((m) => (
              <li key={m.id} className={cx("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "user" ? (
                  <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15.5px] text-primary-ink">{m.content}</p>
                ) : (
                  <div className="flex max-w-[92%] gap-3">
                    <Mark className="mt-1 size-6 shrink-0 text-primary" />
                    {m.content ? (
                      <Markdown text={m.content} className="text-ink" />
                    ) : (
                      <span className="typing mt-2 inline-flex gap-1" aria-label={d.common.aiWorking}>
                        <span className="size-2 rounded-full bg-ink-3" />
                        <span className="size-2 rounded-full bg-ink-3" />
                        <span className="size-2 rounded-full bg-ink-3" />
                      </span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
        <div ref={end} />
      </div>

      <div className="sticky bottom-20 z-10 mt-4 lg:bottom-4">
        {err ? <p className="mb-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink-2 shadow">{err}</p> : null}
        <form
          className="flex items-end gap-2 rounded-2xl border border-line-strong bg-surface p-2 shadow-[var(--shadow-soft)]"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <label htmlFor="chat-input" className="sr-only">
            {d.chat.placeholder}
          </label>
          <Textarea
            id="chat-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(text);
              }
            }}
            rows={1}
            maxLength={4000}
            placeholder={`${d.chat.placeholder} (${childName})`}
            className="min-h-11 flex-1 resize-none border-0 bg-transparent focus:ring-0"
          />
          <button
            type="button"
            onClick={() => (dict.listening ? dict.stop() : dict.start())}
            aria-pressed={dict.listening}
            aria-label={d.capture.dictate}
            className={cx(
              "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl transition-colors",
              dict.listening ? "bg-clay-soft text-clay" : "text-ink-3 hover:bg-surface-2 hover:text-ink",
            )}
          >
            {dict.listening ? <Square className="size-5" /> : <Mic className="size-5" />}
          </button>
          <Button type="submit" className="size-11 shrink-0 px-0" disabled={!text.trim()} loading={busy} aria-label={d.common.send}>
            {!busy ? <ArrowUp className="size-5" /> : null}
          </Button>
        </form>
        <div className="mt-2 flex items-center justify-between gap-2 px-1">
          <p className="text-xs text-ink-3">{d.chat.disclaimer}</p>
          {msgs.length ? (
            <button
              onClick={() =>
                start(async () => {
                  await clearChat(childId);
                  setMsgs([]);
                })
              }
              className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 text-xs text-ink-3 hover:bg-surface-2 hover:text-ink"
            >
              <RotateCcw className="size-3.5" aria-hidden /> {d.chat.clear}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
