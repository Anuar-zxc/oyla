import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geologica/wght.css";
import "@fontsource-variable/onest/wght.css";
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
  return { themeColor: t === "dark" ? "#0a1422" : "#f4f8fc", width: "device-width", initialScale: 1 };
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
