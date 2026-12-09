import { cx } from "./ui";

/** Shañyraq — the crown of the yurt and the sun on Kazakhstan's flag. */
export function Mark({ className }: { className?: string }) {
  const poles = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r1 = 10.6;
    const r2 = 14.6;
    return `M${(16 + r1 * Math.cos(a)).toFixed(2)} ${(16 + r1 * Math.sin(a)).toFixed(2)}L${(16 + r2 * Math.cos(a)).toFixed(2)} ${(16 + r2 * Math.sin(a)).toFixed(2)}`;
  }).join("");
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cx("size-7", className)}>
      <circle cx="16" cy="16" r="8.6" stroke="currentColor" strokeWidth="2" />
      <path
        d="M13.2 7.9c-1.5 5.3-1.5 10.9 0 16.2M18.8 7.9c1.5 5.3 1.5 10.9 0 16.2M7.9 13.2c5.3-1.5 10.9-1.5 16.2 0M7.9 18.8c5.3 1.5 10.9 1.5 16.2 0"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d={poles} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** App-icon style badge: golden sun shañyraq on a sky gradient. */
export function MarkBadge({ className }: { className?: string }) {
  return (
    <span className={cx("bg-sky-gradient grid size-9 shrink-0 place-items-center rounded-xl text-sun shadow-[0_8px_18px_-8px_rgba(11,111,176,0.7)]", className)}>
      <Mark className="size-[78%]" />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <MarkBadge />
      <span className="font-display text-[22px] font-bold tracking-tight text-ink">Oyla</span>
    </span>
  );
}
