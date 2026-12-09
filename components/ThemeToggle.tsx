"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { THEME_COOKIE, isTheme, type Theme } from "@/lib/theme";
import { cx } from "./ui";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

export function ThemeToggle({ className }: { className?: string }) {
  const { d } = useI18n();
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    if (isTheme(t)) setTheme(t);
  }, []);

  function pick(t: Theme) {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    document.cookie = `${THEME_COOKIE}=${t}; path=/; max-age=31536000; samesite=lax`;
    const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121817" : "#f6f2ea");
  }

  return (
    <div role="radiogroup" aria-label={d.theme.label} className={cx("inline-flex items-center gap-0.5 rounded-xl border border-line bg-surface p-1", className)}>
      {(["light", "dark", "system"] as const).map((t) => {
        const Icon = ICONS[t];
        const on = theme === t;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={d.theme[t]}
            title={d.theme[t]}
            onClick={() => pick(t)}
            className={cx(
              "grid size-8 cursor-pointer place-items-center rounded-lg transition-colors",
              on ? "bg-primary text-primary-ink" : "text-ink-3 hover:bg-surface-2 hover:text-ink",
            )}
          >
            <Icon className="size-4" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
