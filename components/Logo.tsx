import { cx } from "./ui";

/** Shañyraq — the crown of the yurt, the symbol of a family home. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cx("size-7", className)}>
      <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M12 3.6C9.6 12 9.6 20 12 28.4M20 3.6c2.4 8.4 2.4 16.4 0 24.8M3.6 12c8.4-2.4 16.4-2.4 24.8 0M3.6 20c8.4 2.4 16.4 2.4 24.8 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2 text-primary", className)}>
      <Mark />
      <span className="font-display text-[22px] font-semibold tracking-tight text-ink">Oyla</span>
    </span>
  );
}
