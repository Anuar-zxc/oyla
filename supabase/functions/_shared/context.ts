import type { DB } from "./supa.ts";

type Opts = { notes?: number; since?: string; until?: string; includePrivate?: boolean };

const RATING = { 3: "works", 2: "sometimes", 1: "not yet" } as Record<number, string>;
const cut = (s: string | null | undefined, n = 280) => (s ? (s.length > n ? s.slice(0, n) + "…" : s) : "");

/** Builds the CHILD CONTEXT block. Pass a user-scoped client so RLS decides what is visible. */
export async function childContext(db: DB, childId: string, o: Opts = {}) {
  const notesLimit = o.notes ?? 30;
  let notesQ = db
    .from("entries")
    .select("occurred_at, category, summary, body, helped, is_private")
    .eq("child_id", childId)
    .order("occurred_at", { ascending: false })
    .limit(notesLimit);
  if (o.since) notesQ = notesQ.gte("occurred_at", o.since);
  if (o.until) notesQ = notesQ.lte("occurred_at", o.until);
  if (o.includePrivate === false) notesQ = notesQ.eq("is_private", false);

  const [c, s, g, m, n] = await Promise.all([
    db.from("children").select("name, birth_year, languages, strengths, interests, what_helps, hard_things, communication, about").eq("id", childId).maybeSingle(),
    db.from("strategies").select("title, how, when_to_use, rating").eq("child_id", childId).order("rating", { ascending: false }).limit(15),
    db.from("goals").select("title, status, goal_steps(done)").eq("child_id", childId).neq("status", "paused").limit(10),
    db.from("meetings").select("title, with_whom, role, starts_at").eq("child_id", childId).gte("starts_at", new Date().toISOString()).order("starts_at").limit(3),
    notesQ,
  ]);
  const child = c.data as Record<string, string | number | null> | null;
  if (!child) return null;

  const lines: string[] = ["CHILD CONTEXT"];
  const year = child.birth_year ? ` (born ${child.birth_year}, about ${new Date().getFullYear() - Number(child.birth_year)} years old)` : "";
  lines.push(`Name: ${child.name}${year}`);
  const field = (label: string, v: unknown) => v && lines.push(`${label}: ${cut(String(v), 500)}`);
  field("Languages at home", child.languages);
  field("Strengths", child.strengths);
  field("Interests", child.interests);
  field("What helps", child.what_helps);
  field("What is hard", child.hard_things);
  field("Communication", child.communication);
  field("About", child.about);

  const strategies = (s.data as { title: string; how: string | null; when_to_use: string | null; rating: number }[]) ?? [];
  if (strategies.length) {
    lines.push("", "Strategies (family rating):");
    for (const x of strategies) lines.push(`- ${x.title} [${RATING[x.rating] ?? "?"}]${x.when_to_use ? ` — when: ${cut(x.when_to_use, 120)}` : ""}${x.how ? ` — how: ${cut(x.how, 160)}` : ""}`);
  }
  const goals = (g.data as { title: string; status: string; goal_steps: { done: boolean }[] }[]) ?? [];
  if (goals.length) {
    lines.push("", "Goals:");
    for (const x of goals) {
      const done = x.goal_steps.filter((z) => z.done).length;
      lines.push(`- ${x.title} (${x.status}${x.goal_steps.length ? `, steps ${done}/${x.goal_steps.length}` : ""})`);
    }
  }
  const meetings = (m.data as { title: string; with_whom: string | null; role: string | null; starts_at: string }[]) ?? [];
  if (meetings.length) {
    lines.push("", "Upcoming meetings:");
    for (const x of meetings) lines.push(`- ${x.starts_at.slice(0, 16)} ${x.title}${x.with_whom ? ` with ${x.with_whom}` : ""}${x.role ? ` (${x.role})` : ""}`);
  }
  const notes = (n.data as { occurred_at: string; category: string; summary: string | null; body: string; helped: string | null }[]) ?? [];
  lines.push("", notes.length ? "Notes (newest first):" : "Notes: none yet.");
  for (const x of notes) {
    const d = new Date(new Date(x.occurred_at).getTime() + 5 * 3600_000).toISOString().slice(0, 10);
    lines.push(`- ${d} [${x.category}] ${cut(x.summary || x.body)}${x.helped ? ` (helped: ${cut(x.helped, 100)})` : ""}`);
  }
  return { text: lines.join("\n"), name: String(child.name), notesCount: notes.length };
}
