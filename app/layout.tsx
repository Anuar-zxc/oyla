import type { Metadata, Viewport } from "next";
import "@fontsource-variable/literata/opsz.css";
import "@fontsource/golos-text/400.css";
import "@fontsource/golos-text/500.css";
import "@fontsource/golos-text/600.css";
import "./globals.css";
import { getDict } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { cookies } from "next/headers";
import { THEME_COOKIE, isTheme } from "@/lib/theme";

export async function generateMetadata(): Promise<Metadata> {
  const { d } = await getDict();
  return {
    title: { default: d.meta.title, template: "%s · Oyla" },
    description: d.meta.description,
    applicationName: "Oyla",
  };
}

export async function generateViewport(): Promise<Viewport> {
  const t = (await cookies()).get(THEME_COOKIE)?.value;
  return { themeColor: t === "dark" ? "#121817" : "#f6f2ea", width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { d, locale } = await getDict();
  const stored = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = isTheme(stored) ? stored : "light";
  return (
    <html lang={locale} data-theme={theme} suppressHydrationWarning>
      <body className="min-h-dvh">
        <I18nProvider d={d} locale={locale}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
