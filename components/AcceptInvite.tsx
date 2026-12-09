"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { acceptInvite } from "@/app/app/actions";
import { Button } from "./ui";

export function AcceptInvite({ token }: { token: string }) {
  const { d } = useI18n();
  const router = useRouter();
  const [err, setErr] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <Button
        size="lg"
        loading={pending}
        onClick={() =>
          start(async () => {
            const r = await acceptInvite(token);
            if (r.ok) {
              router.replace("/app");
              router.refresh();
            } else setErr(true);
          })
        }
      >
        {d.village.accept}
      </Button>
      {err ? <p className="text-sm text-danger">{d.village.invalid}</p> : null}
    </div>
  );
}
