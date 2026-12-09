"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LifeBuoy } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { NavKey } from "./nav";
import { NAV_ICONS } from "./icons";
import { cx } from "../ui";

export function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(href + "/");
}

export function NavList({ items, onNavigate }: { items: { key: NavKey; href: string }[]; onNavigate?: () => void }) {
  const { d } = useI18n();
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((it) => {
        const Icon = NAV_ICONS[it.key];
        const active = isActive(pathname, it.href);
        return (
          <li key={it.key}>
            <Link
              href={it.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors",
                active
                  ? "relative bg-primary-soft font-medium text-primary before:absolute before:inset-y-2.5 before:-left-1 before:w-[3px] before:rounded-full before:bg-clay"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink",
              )}
            >
              <Icon aria-hidden className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} />
              {d.nav[it.key]}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function HelpLink({ className }: { className?: string }) {
  const { d } = useI18n();
  return (
    <Link
      href="/app/help"
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-xl border border-clay/30 bg-clay-soft px-3 text-[15px] font-medium text-clay transition-[filter] hover:brightness-95",
        className,
      )}
    >
      <LifeBuoy aria-hidden className="size-[18px]" />
      {d.nav.help}
    </Link>
  );
}
