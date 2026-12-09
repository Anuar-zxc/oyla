"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Send } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { BOT_USERNAME, FUNCTIONS_URL, SUPABASE_ANON_KEY } from "@/lib/env";
import { Button, Field, Input } from "./ui";

function safeNext(v: string | null, fallback: string) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : fallback;
}

function TelegramHint() {
  const { d } = useI18n();
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="text-center text-sm text-ink-3">{d.auth.orTelegram}</p>
      <a
        href={`https://t.me/${BOT_USERNAME}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong text-[15px] font-medium text-ink hover:bg-surface-2"
      >
        <Send className="size-4" aria-hidden /> @{BOT_USERNAME}
      </a>
      <p className="mt-2 text-center text-xs text-ink-3">{d.auth.tgHint}</p>
    </div>
  );
}

export function LoginForm() {
  const { d } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const next = sp.get("next");

  return (
    <>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          setErr(null);
          const { error } = await supabaseBrowser().auth.signInWithPassword({
            email: String(f.get("email") ?? "").trim(),
            password: String(f.get("password") ?? ""),
          });
          if (error) {
            setErr(d.auth.errInvalid);
            setBusy(false);
            return;
          }
          router.replace(safeNext(next, "/app"));
          router.refresh();
        }}
      >
        <Field label={d.auth.email} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required inputMode="email" />
        </Field>
        <Field label={d.auth.password} htmlFor="password" error={err}>
          <Input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Field>
        <Button type="submit" size="lg" loading={busy}>
          {d.common.signIn}
        </Button>
        <p className="text-center text-[15px] text-ink-2">
          {d.auth.noAccount}{" "}
          <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-medium text-primary hover:underline">
            {d.common.signUp}
          </Link>
        </p>
      </form>
      <TelegramHint />
    </>
  );
}

export function SignupForm() {
  const { d, locale } = useI18n();
  const router = useRouter();
  const sp = useSearchParams();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const next = sp.get("next");

  return (
    <>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const email = String(f.get("email") ?? "").trim();
          const password = String(f.get("password") ?? "");
          const name = String(f.get("name") ?? "").trim();
          if (password.length < 8) return setErr(d.auth.errWeak);
          setBusy(true);
          setErr(null);
          const res = await fetch(`${FUNCTIONS_URL}/account`, {
            method: "POST",
            headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
            body: JSON.stringify({ action: "signup", email, password, name, locale }),
          }).catch(() => null);
          const body = await res?.json().catch(() => null);
          if (!res?.ok || !body?.ok) {
            const code = body?.error;
            setErr(code === "exists" ? d.auth.errExists : code === "weak" ? d.auth.errWeak : code === "rate" ? d.auth.errRate : d.common.error);
            setBusy(false);
            return;
          }
          const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
          if (error) {
            setErr(d.common.error);
            setBusy(false);
            return;
          }
          router.replace(safeNext(next, "/app/onboarding"));
          router.refresh();
        }}
      >
        <Field label={d.auth.name} htmlFor="name">
          <Input id="name" name="name" autoComplete="given-name" required maxLength={80} />
        </Field>
        <Field label={d.auth.email} htmlFor="email">
          <Input id="email" name="email" type="email" autoComplete="email" required inputMode="email" />
        </Field>
        <Field label={d.auth.password} htmlFor="password" hint={d.auth.passwordHint} error={err}>
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Button type="submit" size="lg" loading={busy}>
          {d.common.signUp}
        </Button>
        <p className="text-xs text-ink-3">
          {d.auth.consent}{" "}
          <Link href="/trust" className="underline">
            {d.landing.footerTrust}
          </Link>
        </p>
        <p className="text-center text-[15px] text-ink-2">
          {d.auth.haveAccount}{" "}
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-primary hover:underline">
            {d.common.signIn}
          </Link>
        </p>
      </form>
      <TelegramHint />
    </>
  );
}
