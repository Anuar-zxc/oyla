import { INTL_LOCALE, type Locale } from "./i18n";

export const TZ = "Asia/Almaty";

// Browsers ship incomplete Kazakh date data ("M12 9"), so Kazakh dates are composed by hand.
const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
const KK_MONTHS_SHORT = ["қаң.", "ақп.", "нау.", "сәу.", "мам.", "мау.", "шіл.", "там.", "қыр.", "қаз.", "қар.", "жел."];
const KK_DAYS = ["жексенбі", "дүйсенбі", "сейсенбі", "сәрсенбі", "бейсенбі", "жұма", "сенбі"];
const KK_DAYS_SHORT = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"];

function kkFormat(d: Date, o: Intl.DateTimeFormatOptions) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const month = Number(g("month")) - 1;
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday"));
  const hour = g("hour") === "24" ? "00" : g("hour");
  const out: string[] = [];
  if (o.day || o.month) {
    let date = o.day ? `${Number(g("day"))}` : "";
    if (o.month) date += `${date ? " " : ""}${o.month === "long" ? KK_MONTHS[month] : KK_MONTHS_SHORT[month]}`;
    if (o.year) date = `${g("year")} ж. ${date}`;
    out.push(date);
  }
  if (o.weekday) out.push(o.weekday === "long" ? KK_DAYS[dow] : KK_DAYS_SHORT[dow]);
  if (o.hour) out.push(`${hour}:${g("minute")}`);
  return out.join(", ");
}

export function fmtDate(iso: string | Date, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  const d = typeof iso === "string" ? new Date(iso.length === 10 ? `${iso}T12:00:00+05:00` : iso) : iso;
  const o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", timeZone: TZ, ...opts };
  if (locale === "kk") return kkFormat(d, o);
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], o).format(d);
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
