import "server-only";
import { cookies, headers } from "next/headers";
import { getDictFor, isLocale, pickLocale, LOCALE_COOKIE, type Locale } from "./index";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const h = await headers();
  return pickLocale(h.get("accept-language"));
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, d: getDictFor(locale) };
}
