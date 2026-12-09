"use client";

import { createContext, useContext } from "react";
import type { Dict } from "./ru";
import type { Locale } from "./index";

const Ctx = createContext<{ d: Dict; locale: Locale } | null>(null);

export function I18nProvider({ d, locale, children }: { d: Dict; locale: Locale; children: React.ReactNode }) {
  return <Ctx.Provider value={{ d, locale }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const v = useContext(Ctx);
  if (!v) throw new Error("I18nProvider missing");
  return v;
}
