"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { setLocale } from "@/app/actions";
import { useI18n } from "@/lib/i18n/client";
import { LOCALES } from "@/lib/i18n";
import { cx } from "./ui";

export function LangSwitcher({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className={cx("inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1", pending && "opacity-60", className)}>
      {!compact ? <Languages aria-hidden className="ml-1.5 mr-0.5 size-4 text-ink-3" /> : null}
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={l === locale}
          aria-label={d.lang[l]}
          onClick={() =>
            start(async () => {
              await setLocale(l);
              router.refresh();
            })
          }
          className={cx(
            "min-h-8 cursor-pointer rounded-lg px-2.5 text-sm font-medium transition-colors",
            l === locale ? "bg-primary text-primary-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
          )}
        >
          {l === "kk" ? "Қаз" : l === "ru" ? "Рус" : "Eng"}
        </button>
      ))}
    </div>
  );
}
