"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, LogOut, Send, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { createTgLinkCode, unlinkTelegram, updateName } from "@/app/app/actions";
import { signOut } from "@/app/actions";
import { supabaseBrowser } from "@/lib/supabase/client";
import { BOT_USERNAME, FUNCTIONS_URL, SUPABASE_ANON_KEY } from "@/lib/env";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { Button, Field, Input } from "./ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function SettingsPanels({
  name,
  tgLinked,
  tgUsername,
  usage,
  limit,
}: {
  name: string;
  tgLinked: boolean;
  tgUsername: string | null;
  usage: number;
  limit: number;
}) {
  const { d } = useI18n();
  const s = d.settings;
  const router = useRouter();
  const [nm, setNm] = useState(name);
  const [saved, setSaved] = useState(false);
  const [tgLink, setTgLink] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  async function exportData() {
    setExporting(true);
    const sb = supabaseBrowser();
    const tables = ["children", "child_members", "entries", "entry_comments", "goals", "goal_steps", "strategies", "meetings", "tasks", "documents", "reports", "insights", "reminders", "chat_messages"];
    const out: Record<string, unknown> = { exported_at: new Date().toISOString() };
    const { data: profile } = await sb.from("profiles").select("id, display_name, locale, plan, created_at").maybeSingle();
    out.profile = profile;
    for (const t of tables) {
      const { data } = await sb.from(t).select("*").limit(10000);
      out[t] = data ?? [];
    }
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `oyla-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setExporting(false);
  }

  async function deleteAccount() {
    setDeleting(true);
    setErr(null);
    const sb = supabaseBrowser();
    const { data } = await sb.auth.getSession();
    const res = await fetch(`${FUNCTIONS_URL}/ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}`, apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({ action: "delete" }),
    }).catch(() => null);
    if (!res?.ok) {
      setErr(d.common.error);
      setDeleting(false);
      return;
    }
    await sb.auth.signOut();
    window.location.href = "/";
  }

  return (
    <div className="flex flex-col gap-5">
      <Section title={s.account}>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              await updateName(nm);
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            });
          }}
        >
          <Field label={s.name} htmlFor="st-name" className="flex-1">
            <Input id="st-name" value={nm} onChange={(e) => setNm(e.target.value)} maxLength={80} required />
          </Field>
          <Button type="submit" variant="secondary" loading={pending}>
            {saved ? d.common.saved : d.common.save}
          </Button>
        </form>
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">{s.language}</p>
          <LangSwitcher />
          <p className="mb-2 mt-5 text-sm font-medium">{d.theme.label}</p>
          <ThemeToggle />
        </div>
      </Section>

      <Section title={s.telegram}>
        {tgLinked ? (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">
              {s.tgLinked}
              {tgUsername ? ` (@${tgUsername})` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={`https://t.me/${BOT_USERNAME}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-medium text-primary-ink hover:bg-primary-hover">
                <Send className="size-4" aria-hidden /> {s.tgOpen}
              </a>
              <Button variant="ghost" onClick={() => start(() => unlinkTelegram())}>
                {s.tgUnlink}
              </Button>
            </div>
          </div>
        ) : tgLink ? (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">{s.tgHint}</p>
            <a href={tgLink} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-primary px-4 text-[15px] font-medium text-primary-ink hover:bg-primary-hover">
              <ExternalLink className="size-4" aria-hidden /> {s.tgOpen}
            </a>
            <Button variant="ghost" size="sm" className="w-fit" onClick={() => router.refresh()}>
              {d.common.done}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-[15px] text-ink-2">{s.tgNotLinked}</p>
            <Button
              className="w-fit"
              loading={pending}
              onClick={() =>
                start(async () => {
                  const r = await createTgLinkCode();
                  if (r.ok) setTgLink(`https://t.me/${BOT_USERNAME}?start=${r.data as string}`);
                  else setErr(d.common.error);
                })
              }
            >
              <Send className="size-4" aria-hidden /> {s.tgConnect}
            </Button>
          </div>
        )}
      </Section>

      <Section title={s.plan}>
        <p className="text-[15px] text-ink-2">{s.planPilot}</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (usage / Math.max(1, limit)) * 100)}%` }} />
          </div>
          <span className="text-sm text-ink-3">{fmt(s.usage, { n: usage, max: limit })}</span>
        </div>
      </Section>

      <Section title={s.data}>
        <p className="text-[15px] text-ink-2">{s.exportHint}</p>
        <Button variant="secondary" className="mt-3" loading={exporting} onClick={exportData}>
          {!exporting ? <Download className="size-4" aria-hidden /> : null} {s.export}
        </Button>
        <div className="mt-6 border-t border-line pt-5">
          <p className="font-medium text-danger">{s.deleteTitle}</p>
          <p className="mt-1 text-[15px] text-ink-2">{s.deleteHint}</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <Field label={s.deleteConfirm} htmlFor="del-confirm" className="flex-1">
              <Input id="del-confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
            </Field>
            <Button variant="danger" disabled={confirmText.trim().toLowerCase() !== s.deleteWord} loading={deleting} onClick={deleteAccount}>
              <Trash2 className="size-4" aria-hidden /> {s.deleteButton}
            </Button>
          </div>
        </div>
      </Section>

      {err ? <p className="text-sm text-danger">{err}</p> : null}

      <form action={signOut}>
        <Button variant="ghost" type="submit">
          <LogOut className="size-4" aria-hidden /> {d.common.signOut}
        </Button>
      </form>
    </div>
  );
}
