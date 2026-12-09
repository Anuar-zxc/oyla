import { admin, config } from "./supa.ts";
import { guard } from "./claude.ts";
import { weeklyInsight } from "./core.ts";
import type { Lang } from "./prompts.ts";
import { BOT, f } from "./bot-i18n.ts";
import { esc, fmtWhen, mdToTg, send } from "./tg.ts";

type P = { id: string; locale: Lang; telegram_chat_id: number | null };

/** Hourly job: reminders, meeting nudges, morning digest, Monday summaries. */
export async function runCron(req: Request): Promise<Response> {
  const sa = admin();
  const secret = await config(sa, "cron_secret", "");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return new Response("forbidden", { status: 403 });

  const now = Date.now();
  const almaty = new Date(now + 5 * 3600_000);
  const hour = almaty.getUTCHours();
  const stats = { reminders: 0, meetings: 0, digests: 0, insights: 0 };
  const profiles = new Map<string, P>();
  const getProfile = async (id: string) => {
    if (profiles.has(id)) return profiles.get(id)!;
    const { data } = await sa.from("profiles").select("id, locale, telegram_chat_id").eq("id", id).maybeSingle();
    profiles.set(id, data as P);
    return data as P;
  };
  const familyOf = async (childId: string) => {
    const { data } = await sa.from("child_members").select("user_id").eq("child_id", childId).in("role", ["owner", "parent"]);
    return ((data as { user_id: string }[]) ?? []).map((r) => r.user_id);
  };

  // 1. Reminders due within the next ~70 minutes
  const { data: due } = await sa
    .from("reminders")
    .select("id, user_id, title, due_at")
    .is("sent_at", null)
    .eq("done", false)
    .gte("due_at", new Date(now - 6 * 3600_000).toISOString())
    .lte("due_at", new Date(now + 70 * 60_000).toISOString())
    .limit(200);
  for (const r of (due as { id: string; user_id: string; title: string; due_at: string }[]) ?? []) {
    const p = await getProfile(r.user_id);
    if (p?.telegram_chat_id) {
      await send(p.telegram_chat_id, f(BOT[p.locale].remind, { title: esc(r.title), when: fmtWhen(r.due_at, p.locale) }));
      stats.reminders++;
    }
    await sa.from("reminders").update({ sent_at: new Date().toISOString() }).eq("id", r.id);
  }

  // 2. Meetings starting in 1–3 hours
  const { data: meetings } = await sa
    .from("meetings")
    .select("id, child_id, title, starts_at")
    .is("reminded_at", null)
    .gte("starts_at", new Date(now + 60 * 60_000).toISOString())
    .lte("starts_at", new Date(now + 180 * 60_000).toISOString())
    .limit(100);
  for (const m of (meetings as { id: string; child_id: string; title: string; starts_at: string }[]) ?? []) {
    for (const uid of await familyOf(m.child_id)) {
      const p = await getProfile(uid);
      if (p?.telegram_chat_id) {
        await send(p.telegram_chat_id, f(BOT[p.locale].meetingSoon, { title: esc(m.title), when: fmtWhen(m.starts_at, p.locale) }));
        stats.meetings++;
      }
    }
    await sa.from("meetings").update({ reminded_at: new Date().toISOString() }).eq("id", m.id);
  }

  // 3. Morning digest at 08:00 Almaty: today's meetings and open home tasks
  if (hour === 8) {
    const { data: linked } = await sa.from("profiles").select("id, locale, telegram_chat_id").not("telegram_chat_id", "is", null).limit(1000);
    const dayEnd = new Date(almaty);
    dayEnd.setUTCHours(23, 59, 59, 0);
    const endIso = new Date(dayEnd.getTime() - 5 * 3600_000).toISOString();
    for (const p of (linked as P[]) ?? []) {
      const { data: kids } = await sa.from("child_members").select("child_id, children(name)").eq("user_id", p.id).in("role", ["owner", "parent"]);
      const lines: string[] = [];
      for (const k of (kids as unknown as { child_id: string; children: { name: string } | null }[]) ?? []) {
        const [m, t] = await Promise.all([
          sa.from("meetings").select("title, starts_at").eq("child_id", k.child_id).gte("starts_at", new Date(now).toISOString()).lte("starts_at", endIso).order("starts_at"),
          sa.from("tasks").select("title").eq("child_id", k.child_id).eq("status", "open").lte("due_on", dayEnd.toISOString().slice(0, 10)).limit(5),
        ]);
        const items = [
          ...((m.data as { title: string; starts_at: string }[]) ?? []).map((x) => `• ${fmtWhen(x.starts_at, p.locale)} — ${esc(x.title)}`),
          ...((t.data as { title: string }[]) ?? []).map((x) => `□ ${esc(x.title)}`),
        ];
        if (items.length) lines.push(`<b>${esc(k.children?.name ?? "")}</b>`, ...items);
      }
      if (lines.length && p.telegram_chat_id) {
        await send(p.telegram_chat_id, `${BOT[p.locale].digest}\n${lines.join("\n")}`);
        stats.digests++;
      }
    }
  }

  // 4. Monday 09:00 Almaty: weekly summaries for active children with a linked family member
  if (almaty.getUTCDay() === 1 && hour === 9 && (await guard(sa, null)) === "ok") {
    const since = new Date(now - 7 * 86400_000).toISOString();
    const { data: recent } = await sa.from("entries").select("child_id").gte("occurred_at", since).limit(5000);
    const counts = new Map<string, number>();
    for (const r of (recent as { child_id: string }[]) ?? []) counts.set(r.child_id, (counts.get(r.child_id) ?? 0) + 1);
    const maxRuns = Number(await config(sa, "weekly_max_children", "30"));
    for (const [childId, n] of counts) {
      if (n < 3 || stats.insights >= maxRuns) continue;
      const fam = await familyOf(childId);
      const ps = (await Promise.all(fam.map(getProfile))).filter((p) => p?.telegram_chat_id);
      if (!ps.length) continue;
      const lang = ps[0].locale;
      try {
        const content = await weeklyInsight({ db: sa, sa, userId: null, childId, lang });
        if (!content) continue;
        const { data: c } = await sa.from("children").select("name").eq("id", childId).maybeSingle();
        for (const p of ps) await send(p.telegram_chat_id!, `${f(BOT[p.locale].weekTitle, { name: esc(c?.name ?? "") })}\n\n${mdToTg(content)}`);
        stats.insights++;
      } catch (e) {
        console.error("weekly", childId, e);
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, ...stats }), { headers: { "Content-Type": "application/json" } });
}
