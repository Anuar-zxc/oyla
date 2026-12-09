import ru, { type Dict } from "./ru";
import kk from "./kk";
import en from "./en";

export const LOCALES = ["kk", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";
export const LOCALE_COOKIE = "oyla_locale";

const dicts: Record<Locale, Dict> = { ru, kk, en };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export function getDictFor(locale: Locale): Dict {
  return dicts[locale] ?? ru;
}

export function pickLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const parts = acceptLanguage.toLowerCase().split(",").map((p) => p.trim().slice(0, 2));
  for (const p of parts) if (isLocale(p)) return p;
  return DEFAULT_LOCALE;
}

/** Replace {key} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export const INTL_LOCALE: Record<Locale, string> = { kk: "kk-KZ", ru: "ru-RU", en: "en-GB" };

export type { Dict };
