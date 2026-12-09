"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Link2, Send, Trash2, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { createInvite, removeMember, revokeInvite, updateMember } from "@/app/app/actions";
import { fmtDate } from "@/lib/format";
import { VILLAGE_ROLES, type Role } from "@/lib/types";
import { AddPanel } from "./AddPanel";
import { Badge, Button, Field, Select, Toggle, cx } from "./ui";

export type Member = { user_id: string; role: Role; can_view_story: boolean; can_add: boolean; can_view_docs: boolean; name: string };
export type Invite = { id: string; token: string; role: Role; expires_at: string };

const DEFAULTS: Record<string, { story: boolean; add: boolean; docs: boolean }> = {
  parent: { story: true, add: true, docs: true },
  teacher: { story: true, add: true, docs: false },
  tutor: { story: true, add: true, docs: false },
  special_educator: { story: true, add: true, docs: true },
  psychologist: { story: true, add: true, docs: true },
  resource_specialist: { story: true, add: true, docs: true },
  relative: { story: true, add: true, docs: false },
  nanny: { story: true, add: true, docs: false },
  other: { story: true, add: false, docs: false },
};

function CopyLink({ url }: { url: string }) {
  const { d } = useI18n();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-xl border border-line-strong bg-surface-2/60 px-3 py-2">
        <Link2 className="size-4 shrink-0 text-ink-3" aria-hidden />
        <span className="min-w-0 flex-1 truncate font-mono text-sm text-ink-2">{url}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? d.common.copied : d.common.copy}
        </Button>
        <a
          className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink hover:bg-surface-2"
          href={`https://t.me/share/url?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Send className="size-4" aria-hidden /> Telegram
        </a>
        <a
          className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink hover:bg-surface-2"
          href={`https://wa.me/?text=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
}

function InviteForm({ childId }: { childId: string }) {
  const { d } = useI18n();
  const v = d.village;
  const [role, setRole] = useState<string>("teacher");
  const [perms, setPerms] = useState(DEFAULTS.teacher);
  const [url, setUrl] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const [pending, start] = useTransition();
  if (url)
    return (
      <div className="flex flex-col gap-3">
        <p className="text-[15px] text-ink-2">{v.linkReady}</p>
        <CopyLink url={url} />
      </div>
    );
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setErr(false);
        start(async () => {
          const r = await createInvite(childId, role, perms);
          if (r.ok) setUrl(`${window.location.origin}/invite/${r.data as string}`);
          else setErr(true);
        });
      }}
    >
      <Field label={v.role} htmlFor="inv-role">
        <Select
          id="inv-role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPerms(DEFAULTS[e.target.value] ?? DEFAULTS.other);
          }}
        >
          {VILLAGE_ROLES.map((r) => (
            <option key={r} value={r}>
              {d.roles[r]}
            </option>
          ))}
        </Select>
      </Field>
      {role !== "parent" ? (
        <div className="flex flex-col">
          <Toggle label={v.permStory} checked={perms.story} onChange={(x) => setPerms({ ...perms, story: x })} />
          <Toggle label={v.permAdd} checked={perms.add} onChange={(x) => setPerms({ ...perms, add: x })} />
          <Toggle label={v.permDocs} checked={perms.docs} onChange={(x) => setPerms({ ...perms, docs: x })} />
        </div>
      ) : null}
      {err ? <p className="text-sm text-danger">{d.common.error}</p> : null}
      <div>
        <Button type="submit" loading={pending}>
          {v.create}
        </Button>
      </div>
    </form>
  );
}

function MemberRow({ m, childId, me }: { m: Member; childId: string; me: string }) {
  const { d } = useI18n();
  const [pending, start] = useTransition();
  const [perms, setPerms] = useState({ story: m.can_view_story, add: m.can_add, docs: m.can_view_docs });
  const family = m.role === "owner" || m.role === "parent";
  const editable = m.role !== "owner" && m.user_id !== me;
  const save = (next: typeof perms) => {
    setPerms(next);
    start(() => updateMember(childId, m.user_id, next));
  };
  return (
    <li className={cx("flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between", pending && "opacity-70")}>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-primary-soft font-display font-semibold text-primary">
          {m.name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <p className="font-medium text-ink">
            {m.name}
            {m.user_id === me ? <span className="font-normal text-ink-3"> · {d.common.you}</span> : null}
          </p>
          <Badge tone={family ? "primary" : "neutral"}>{d.roles[m.role]}</Badge>
        </div>
      </div>
      {editable && !family ? (
        <div className="flex flex-col gap-0.5 sm:items-end">
          <Toggle label={d.village.permStory} checked={perms.story} onChange={(x) => save({ ...perms, story: x })} />
          <Toggle label={d.village.permAdd} checked={perms.add} onChange={(x) => save({ ...perms, add: x })} />
          <Toggle label={d.village.permDocs} checked={perms.docs} onChange={(x) => save({ ...perms, docs: x })} />
          <button
            onClick={() => confirm(d.common.confirmDelete) && start(() => removeMember(childId, m.user_id))}
            className="mt-1 inline-flex min-h-9 w-fit cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-danger-soft hover:text-danger"
          >
            <Trash2 className="size-4" aria-hidden /> {d.village.remove}
          </button>
        </div>
      ) : editable ? (
        <button
          onClick={() => confirm(d.common.confirmDelete) && start(() => removeMember(childId, m.user_id))}
          className="inline-flex min-h-9 w-fit cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="size-4" aria-hidden /> {d.village.remove}
        </button>
      ) : null}
    </li>
  );
}

export function VillageBoard({ childId, members, invites, me }: { childId: string; members: Member[]; invites: Invite[]; me: string }) {
  const { d, locale } = useI18n();
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-6">
      <AddPanel label={d.village.invite} title={d.village.inviteTitle}>
        {() => <InviteForm childId={childId} />}
      </AddPanel>

      <section className="rounded-[var(--radius-card)] border border-line bg-surface px-5">
        <h2 className="flex items-center gap-2 pt-5 text-lg font-semibold">
          <UserPlus className="size-5 text-ink-3" aria-hidden /> {d.village.members}
        </h2>
        <ul className="divide-y divide-line">
          {members.map((m) => (
            <MemberRow key={m.user_id} m={m} childId={childId} me={me} />
          ))}
        </ul>
      </section>

      {invites.length ? (
        <section className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-5", pending && "opacity-70")}>
          <h2 className="text-lg font-semibold">{d.village.pending}</h2>
          <ul className="mt-3 flex flex-col gap-4">
            {invites.map((i) => (
              <li key={i.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[15px]">
                    <span className="font-medium">{d.roles[i.role]}</span>
                    <span className="text-ink-3"> · {fmtDate(i.expires_at, locale)}</span>
                  </p>
                  <button
                    onClick={() => start(() => revokeInvite(i.id))}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-ink-3 hover:bg-danger-soft hover:text-danger"
                  >
                    {d.village.revoke}
                  </button>
                </div>
                <CopyLink url={`${typeof window !== "undefined" ? window.location.origin : ""}/invite/${i.token}`} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
