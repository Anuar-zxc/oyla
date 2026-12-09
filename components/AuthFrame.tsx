import Link from "next/link";
import { Logo } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export function AuthFrame({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10">
        <span className="blob drift -left-24 top-24 size-[380px] bg-[#7cc8f8]" />
        <span className="blob drift-2 -right-24 bottom-10 size-[420px] bg-[#ffd75e]" />
      </div>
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
        <h1 className="text-[32px] font-extrabold">{title}</h1>
        {sub ? <p className="mt-1.5 text-ink-2">{sub}</p> : null}
        <div className="mt-7 rounded-[26px] border border-line bg-surface/90 p-5 shadow-[var(--shadow-lg)] backdrop-blur sm:p-7">{children}</div>
      </main>
    </div>
  );
}
