"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { deleteChild } from "@/app/app/actions";
import type { Child } from "@/lib/types";
import { ChildForm } from "./ChildForm";
import { Button, cx } from "./ui";

export function ProfileView({ child, canEdit, isOwner }: { child: Child; canEdit: boolean; isOwner: boolean }) {
  const { d } = useI18n();
  const o = d.onboarding;
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();

  if (editing) {
    return (
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-7">
        <ChildForm child={child} onDone={() => setEditing(false)} />
      </div>
    );
  }

  const blocks: { label: string; value: string | null; tone: string }[] = [
    { label: o.strengths, value: child.strengths, tone: "bg-ok-soft" },
    { label: o.interests, value: child.interests, tone: "bg-sky-soft" },
    { label: o.whatHelps, value: child.what_helps, tone: "bg-primary-soft" },
    { label: o.hardThings, value: child.hard_things, tone: "bg-clay-soft" },
    { label: o.communication, value: child.communication, tone: "bg-plum-soft" },
    { label: o.languages, value: child.languages, tone: "bg-ochre-soft" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="grid size-16 place-items-center rounded-2xl bg-clay-soft font-display text-3xl font-semibold text-clay">
          {child.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="flex-1">
          <p className="font-display text-2xl font-semibold">{child.name}</p>
          {child.birth_year ? <p className="text-ink-3">{fmt(d.profile.born, { year: child.birth_year })}</p> : null}
        </div>
        {canEdit ? (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-4" aria-hidden /> {d.profile.edit}
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {blocks.map((b) => (
          <section key={b.label} className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-ink-3">
              <span aria-hidden className={cx("size-2.5 rounded-full", b.tone)} />
              {b.label}
            </h2>
            <p className={cx("mt-2 whitespace-pre-line text-[15.5px]", b.value ? "text-ink" : "text-ink-3")}>{b.value || d.profile.empty}</p>
          </section>
        ))}
      </div>

      {isOwner ? (
        <div className="mt-6 border-t border-line pt-6">
          <Button
            variant="ghost"
            className="text-danger hover:bg-danger-soft hover:text-danger"
            loading={pending}
            onClick={() => {
              if (confirm(d.profile.deleteChildConfirm)) start(() => deleteChild(child.id));
            }}
          >
            <Trash2 className="size-4" aria-hidden /> {d.profile.deleteChild}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
