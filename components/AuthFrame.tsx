import Link from "next/link";
import { Logo } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export function AuthFrame({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="paper-grain flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" aria-label="Oyla">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <LangSwitcher compact />
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-16 pt-6">
        <h1 className="text-[30px] font-semibold">{title}</h1>
        {sub ? <p className="mt-1.5 text-ink-2">{sub}</p> : null}
        <div className="mt-7 rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-soft)] sm:p-6">{children}</div>
      </main>
    </div>
  );
}
