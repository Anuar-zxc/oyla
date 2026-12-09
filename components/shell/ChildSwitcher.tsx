"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronDown, Plus } from "lucide-react";
import { setActiveChild } from "@/app/app/actions";
import { useI18n } from "@/lib/i18n/client";
import type { ChildLite } from "@/lib/types";
import { cx } from "../ui";

export function ChildSwitcher({ items, activeId }: { items: ChildLite[]; activeId: string | null }) {
  const { d } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const active = items.find((c) => c.id === activeId);

  if (!items.length) {
    return (
      <Link href="/app/onboarding" className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-line-strong px-3 text-sm text-ink-2 hover:text-ink">
        <Plus className="size-4" /> {d.nav.addChild}
      </Link>
    );
  }

  return (
    <div className={cx("relative", pending && "opacity-60")}>
      <label htmlFor="child-switch" className="sr-only">
        {d.nav.child}
      </label>
      <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 py-1.5">
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-clay-soft font-display text-[15px] font-semibold text-clay">
          {active?.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-tight text-ink">{active?.name}</span>
          <span className="block truncate text-xs text-ink-3">{active ? d.roles[active.role] : ""}</span>
        </span>
        <ChevronDown aria-hidden className="size-4 text-ink-3" />
      </div>
      <select
        id="child-switch"
        value={activeId ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__new") {
            router.push("/app/onboarding");
            return;
          }
          start(async () => {
            await setActiveChild(v);
            router.refresh();
          });
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {items.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
        <option value="__new">+ {d.nav.addChild}</option>
      </select>
    </div>
  );
}
