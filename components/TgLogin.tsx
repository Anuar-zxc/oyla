"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Spinner } from "./ui";

export function TgLogin({ tokenHash }: { tokenHash: string | null }) {
  const { d } = useI18n();
  const router = useRouter();
  const [failed, setFailed] = useState(!tokenHash);
  const ran = useRef(false);
  useEffect(() => {
    if (!tokenHash || ran.current) return;
    ran.current = true;
    supabaseBrowser()
      .auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" })
      .then(({ error }) => {
        if (error) setFailed(true);
        else {
          router.replace("/app");
          router.refresh();
        }
      });
  }, [tokenHash, router]);
  return failed ? (
    <p className="text-[15px] text-ink-2">{d.auth.tgLoginFail}</p>
  ) : (
    <p className="flex items-center gap-2 text-[15px] text-ink-2">
      <Spinner /> {d.common.loading}
    </p>
  );
}
