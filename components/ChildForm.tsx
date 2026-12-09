"use client";

import { useActionState, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { createChild, updateChild } from "@/app/app/actions";
import type { Child } from "@/lib/types";
import { Button, Field, Input, Textarea } from "./ui";

export function ChildForm({ child, onDone }: { child?: Child; onDone?: () => void }) {
  const { d } = useI18n();
  const o = d.onboarding;
  const [expanded, setExpanded] = useState(!!child);
  const [state, action, pending] = useActionState(
    async (prev: unknown, f: FormData) => {
      const r = child ? await updateChild(prev, f) : await createChild(prev, f);
      if (r?.ok && onDone) onDone();
      return r;
    },
    null,
  );
  const err = state && !state.ok ? d.common.error : null;

  return (
    <form action={action} className="flex flex-col gap-5">
      {child ? <input type="hidden" name="id" value={child.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <Field label={o.name} htmlFor="name">
          <Input id="name" name="name" required maxLength={80} defaultValue={child?.name} placeholder={o.namePlaceholder} autoFocus={!child} />
        </Field>
        <Field label={o.birthYear} htmlFor="birth_year" optional={d.common.optional}>
          <Input id="birth_year" name="birth_year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} defaultValue={child?.birth_year ?? ""} placeholder="2018" />
        </Field>
      </div>

      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-xl px-1 text-[15px] font-medium text-primary hover:underline"
        >
          <ChevronDown className="size-4" aria-hidden /> {o.more}
        </button>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={o.strengths} htmlFor="strengths" optional={d.common.optional}>
            <Textarea id="strengths" name="strengths" defaultValue={child?.strengths ?? ""} placeholder={o.strengthsPlaceholder} />
          </Field>
          <Field label={o.interests} htmlFor="interests" optional={d.common.optional}>
            <Textarea id="interests" name="interests" defaultValue={child?.interests ?? ""} placeholder={o.interestsPlaceholder} />
          </Field>
          <Field label={o.whatHelps} htmlFor="what_helps" optional={d.common.optional}>
            <Textarea id="what_helps" name="what_helps" defaultValue={child?.what_helps ?? ""} placeholder={o.whatHelpsPlaceholder} />
          </Field>
          <Field label={o.hardThings} htmlFor="hard_things" optional={d.common.optional}>
            <Textarea id="hard_things" name="hard_things" defaultValue={child?.hard_things ?? ""} placeholder={o.hardThingsPlaceholder} />
          </Field>
          <Field label={o.communication} htmlFor="communication" optional={d.common.optional}>
            <Textarea id="communication" name="communication" defaultValue={child?.communication ?? ""} placeholder={o.communicationPlaceholder} />
          </Field>
          <Field label={o.languages} htmlFor="languages" optional={d.common.optional}>
            <Input id="languages" name="languages" defaultValue={child?.languages ?? ""} placeholder={o.languagesPlaceholder} />
          </Field>
        </div>
      )}

      <p className="text-sm text-ink-3">{o.noDiagnosis}</p>
      {err ? (
        <p role="alert" className="text-sm text-danger">
          {err}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" loading={pending} size="lg">
          {child ? d.common.save : o.cta}
        </Button>
        {child && onDone ? (
          <Button type="button" variant="ghost" size="lg" onClick={onDone}>
            {d.common.cancel}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
