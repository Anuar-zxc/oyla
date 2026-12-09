import Link from "next/link";
import { Mark } from "@/components/Logo";
import { buttonClass } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";

export default async function NotFound() {
  const { d } = await getDict();
  return (
    <main className="paper-grain grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <Mark className="mx-auto size-12 text-primary" />
        <h1 className="mt-5 text-[30px] font-semibold">{d.notFound.title}</h1>
        <p className="mt-2 text-ink-2">{d.notFound.text}</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
          {d.notFound.home}
        </Link>
      </div>
    </main>
  );
}
