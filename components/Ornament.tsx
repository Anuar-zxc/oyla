import { cx } from "./ui";

/** Detailed shañyraq line drawing used as a quiet background ornament. */
export function Shanyrak({ className, spin }: { className?: string; spin?: boolean }) {
  const poles = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const r1 = 62;
    const r2 = i % 2 ? 92 : 98;
    return `M${(100 + r1 * Math.cos(a)).toFixed(1)} ${(100 + r1 * Math.sin(a)).toFixed(1)}L${(100 + r2 * Math.cos(a)).toFixed(1)} ${(100 + r2 * Math.sin(a)).toFixed(1)}`;
  }).join("");
  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden className={cx(spin && "spin-slow", className)}>
      <circle cx="100" cy="100" r="58" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="100" cy="100" r="52" stroke="currentColor" strokeWidth="0.8" />
      {/* crossed, slightly bowed bars of the crown */}
      <path
        d="M84 49c-8 34-8 68 0 102M100 48c-3 35-3 69 0 104M116 49c8 34 8 68 0 102M49 84c34-8 68-8 102 0M48 100c35-3 69-3 104 0M49 116c34 8 68 8 102 0"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path d={poles} stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** Hand-drawn underline. */
export function Scribble({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 24" fill="none" aria-hidden preserveAspectRatio="none" className={cx("draw", className)}>
      <path pathLength={1} d="M3 15c40-9 92-12 134-8 29 3 53 7 80 3" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
