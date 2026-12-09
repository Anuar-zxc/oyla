"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, Menu, MessagesSquare, PenLine, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import type { NavKey } from "./nav";
import { HelpLink, NavList, isActive } from "./NavList";
import { cx } from "../ui";
import { LangSwitcher } from "../LangSwitcher";
import { ThemeToggle } from "../ThemeToggle";

export function MobileBar({
  items,
  canCapture,
  canChat,
  header,
}: {
  items: { key: NavKey; href: string }[];
  canCapture: boolean;
  canChat: boolean;
  header: React.ReactNode;
}) {
  const { d } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const tab = (href: string, label: string, Icon: typeof House) => {
    const active = isActive(pathname, href);
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cx("flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px]", active ? "text-primary" : "text-ink-3")}
      >
        <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.2 : 1.8} />
        {label}
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label="Main"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-lg items-stretch px-2">
          {tab("/app", d.nav.home, House)}
          {tab("/app/story", d.nav.story, BookOpen)}
          {canCapture ? (
            <Link
              href="/app/story?new=1"
              aria-label={d.nav.capture}
              className="bg-sky-gradient mx-1 -mt-5 grid size-14 shrink-0 place-items-center self-start rounded-2xl text-white shadow-[var(--shadow-lg)] ring-4 ring-bg"
            >
              <PenLine aria-hidden className="size-6" />
            </Link>
          ) : null}
          {canChat ? tab("/app/chat", d.nav.chat, MessagesSquare) : null}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            className="flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] text-ink-3"
          >
            <Menu aria-hidden className="size-[22px]" strokeWidth={1.8} />
            {d.nav.more}
          </button>
        </div>
      </nav>

      {open ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={d.nav.more}>
          <button aria-label={d.common.close} className="absolute inset-0 cursor-default bg-ink/30" onClick={() => setOpen(false)} />
          <div className="rise absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-bg px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="mx-auto h-1.5 w-10 rounded-full bg-line-strong" aria-hidden />
            </div>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">{header}</div>
              <button onClick={() => setOpen(false)} aria-label={d.common.close} className="grid size-11 cursor-pointer place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
                <X className="size-5" />
              </button>
            </div>
            <HelpLink className="mb-3" />
            <NavList items={items} onNavigate={() => setOpen(false)} />
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <LangSwitcher />
              <ThemeToggle />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
