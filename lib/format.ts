import { INTL_LOCALE, type Locale } from "./i18n";

export const TZ = "Asia/Almaty";

export function fmtDate(iso: string | Date, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { day: "numeric", month: "long", timeZone: TZ, ...opts }).format(d);
}

export function fmtDateTime(iso: string | Date, locale: Locale) {
  return fmtDate(iso, locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function fmtTime(iso: string | Date, locale: Locale) {
  return fmtDate(iso, locale, { hour: "2-digit", minute: "2-digit", day: undefined, month: undefined });
}

/** YYYY-MM-DD in Almaty time. */
export function dayKey(iso: string | Date) {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function relativeDay(iso: string, locale: Locale, labels: { today: string; yesterday: string }) {
  const k = dayKey(iso);
  const now = new Date();
  if (k === dayKey(now)) return labels.today;
  if (k === dayKey(new Date(now.getTime() - 86400000))) return labels.yesterday;
  return fmtDate(iso, locale, { day: "numeric", month: "long", weekday: "short" });
}

/** Value for <input type="datetime-local"> in Almaty time. */
export function toLocalInput(iso?: string | Date) {
  const d = iso ? (typeof iso === "string" ? new Date(iso) : iso) : new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = g("hour") === "24" ? "00" : g("hour");
  return `${g("year")}-${g("month")}-${g("day")}T${hour}:${g("minute")}`;
}

/** Parse a datetime-local value as Almaty time (UTC+5, no DST). */
export function fromLocalInput(v: string) {
  if (!v) return null;
  return new Date(`${v}:00+05:00`).toISOString();
}

export function greetingKey(): "morning" | "day" | "evening" {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hour12: false }).format(new Date()));
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "day";
  return "evening";
}
