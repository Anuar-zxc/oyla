import { Suspense } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { LoginForm } from "@/components/AuthForms";
import { getDict } from "@/lib/i18n/server";

export default async function LoginPage() {
  const { d } = await getDict();
  return (
    <AuthFrame title={d.auth.loginTitle} sub={d.auth.loginSub}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthFrame>
  );
}
