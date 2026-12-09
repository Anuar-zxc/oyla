import { Suspense } from "react";
import { AuthFrame } from "@/components/AuthFrame";
import { SignupForm } from "@/components/AuthForms";
import { getDict } from "@/lib/i18n/server";

export default async function SignupPage() {
  const { d } = await getDict();
  return (
    <AuthFrame title={d.auth.signupTitle} sub={d.auth.signupSub}>
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthFrame>
  );
}
