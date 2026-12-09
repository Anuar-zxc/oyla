import Link from "next/link";
import { Logo } from "../Logo";
import { LangSwitcher } from "../LangSwitcher";
import { ThemeToggle } from "../ThemeToggle";
import { ChildSwitcher } from "./ChildSwitcher";
import { HelpLink, NavList } from "./NavList";
import { MobileBar } from "./MobileBar";
import { navFor } from "./nav";
import type { Access, ChildLite } from "@/lib/types";

export function AppShell({
  children,
  items,
  active,
  access,
}: {
  children: React.ReactNode;
  items: ChildLite[];
  active: ChildLite | null;
  access: Access;
}) {
  const nav = navFor(access, !!active);
  const switcher = <ChildSwitcher items={items} activeId={active?.id ?? null} />;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <aside className="no-print sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto border-r border-line bg-surface/60 px-4 py-5 lg:flex">
        <Link href="/app" className="px-1">
          <Logo />
        </Link>
        {switcher}
        {active ? <HelpLink /> : null}
        <nav aria-label="Main" className="flex-1">
          <NavList items={nav} />
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <LangSwitcher compact />
          <ThemeToggle />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Link href="/app" aria-label="Oyla">
            <Logo />
          </Link>
          <div className="w-44">{switcher}</div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>

      <MobileBar items={nav} canCapture={access.add} canChat={access.family} header={switcher} />
    </div>
  );
}
