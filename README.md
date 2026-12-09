# Oyla

A calm home for families raising a neurodivergent child in Kazakhstan. A web app and a Telegram bot in Kazakh, Russian and English. Inspired by Understanding Zoe, rebuilt for the local context: ПМПК, ИУП, tutors, Kaspi.

**Not a medical device.** Oyla never diagnoses, assesses symptoms, interprets medical findings or recommends treatment. It organises information, prepares families for conversations, and suggests everyday and learning strategies.

## What's inside

| Area | What it does |
| --- | --- |
| Quick note | One sentence, typed or dictated. AI files it into a category, writes a neutral summary, pulls out what helped and sets reminders from dates in the text. If AI is unavailable the note is saved as is. |
| Story | Timeline grouped by day, filters by category, comment threads per note, family-only notes, "find patterns" over the last 60 days. |
| Child profile | Strengths, interests, what helps, what is hard, communication, languages. No diagnosis field on purpose. |
| What helps | The child's strategies rated works / sometimes / not yet, plus a starter library of 12 everyday approaches. |
| Goals | Goals with steps and progress, editable by the family and anyone with "add" rights. |
| Documents | PDF or photo upload (images shrink to 1600px in the browser). AI extracts type, date, issuer, key points, actions and the next review date, and never interprets diagnoses. |
| Meetings | Meetings with school or specialists, a reminder 1–3 hours before, and a one-page AI brief: what's new, what helps, what to share, ask and request. |
| Home tasks | Teacher or tutor sets a playful task, the family marks how it went. |
| Circle (Village) | Invite links with roles and permissions (see story / add notes and tasks / see documents). Free for invited members. RLS enforces every permission. |
| Reports | Summary for a teacher, tutor, psychologist, ПМПК or the family, over a period and in any of the three languages. Editable, printable. |
| Assistant | Streaming chat that knows the child's context, with hard safety rules and Kazakhstan emergency numbers. |
| Hard moment | Five calm steps, the child's own strategies, and 112 / 103 / 102 / 150 / 111. |
| Weekly summary | Two paragraphs a week, on demand or every Monday via Telegram. |
| Settings | Name, language, Telegram link, AI usage today, JSON export, one-click account deletion. |

### Telegram bot (`@oyla_ass_bot`)

- Telegram-first onboarding: pick a language, create a profile and add a child without an email. `/web` sends a one-time sign-in link to the website.
- Web-first users link the bot from Settings (a 30-minute deep link).
- Plain messages are classified: a note is filed (with Undo / "That was a question" buttons), a question goes to the assistant, a crisis gets the safety message.
- Photos and PDFs go to Documents and are read automatically.
- `/today`, `/week`, `/child`, `/new`, `/sos`, `/web`, `/lang`, `/help`. Commands and descriptions are set in all three languages.
- Voice messages are transcribed when `GEMINI_API_KEY` is set; otherwise the bot suggests the phone keyboard's dictation.
- An hourly job sends due reminders and meeting nudges, a morning digest at 08:00 and weekly summaries on Monday at 09:00 (Almaty).

## Architecture

```
Next.js 15 (Vercel) ──supabase-js + RLS──▶ Supabase Postgres / Auth / Storage
        │                                         ▲
        └──fetch (user JWT)──▶ Edge Function `ai` ─┤──▶ Anthropic Claude
Telegram ──webhook──▶ Edge Function `telegram` ────┘    (Haiku: filing, documents;
pg_cron (hourly) ──x-cron-secret──▶ `telegram`           Sonnet: chat, briefs, reports)
```

- **No secrets on Vercel.** The Supabase URL and publishable key are public by design and ship as defaults in `lib/env.ts`. Row Level Security protects the data.
- **Secrets live in Supabase:** `ANTHROPIC_API_KEY`, `TELEGRAM_BOT_TOKEN`, optional `GEMINI_API_KEY`. The webhook and cron secrets are generated in the database (`private.app_config`).
- **AI budget guard:** at most 40 AI requests per user per day and a global cap of $80 a month (estimated from token usage in `ai_usage`). Both are in `private.app_config`, along with model names and per-token prices. Extended thinking is disabled: it multiplied cost and sometimes answered in the wrong language.
- **Edge functions are deployed pinned to a commit.** Each deployed `index.ts` is one line importing `supabase/functions/<name>/index.ts` from this public repo at a specific SHA. To ship a change, push, then redeploy with the new SHA (Supabase CLI or MCP).

### Repository map

```
app/                 Next.js routes (landing, auth, /app/*)
components/          UI (hand-built, semantic tokens, no UI kit)
lib/i18n/            kk / ru / en dictionaries
supabase/migrations/ schema, RLS, storage, cron
supabase/functions/
  ai/                capture, chat (stream), documents, briefs, reports, patterns, weekly, signup, delete
  telegram/          bot + hourly job
  _shared/           Claude client and budget guard, prompts, child context, bot texts
```

## Design

Warm paper, steppe-green ink, a clay accent; Literata for headings and Golos Text for text (both cover every Kazakh letter); the shañyraq — the crown of the yurt — as the mark. Light and dark themes, 44px touch targets, visible focus, reduced motion respected, Kazakh dates formatted by hand because browsers lack the data.

## Running locally

```bash
npm install
npm run dev        # http://localhost:3000, talks to the hosted Supabase project
npm run build
```

Edge functions type-check with `deno check supabase/functions/ai/index.ts`.

## Before a commercial launch

1. **Data localisation.** The pilot stores data in Frankfurt. Kazakhstan's personal data law requires storage on servers in Kazakhstan: move the database and files to a local provider.
2. **Payments.** Kaspi Pay needs a merchant agreement; the plan and limits are already modelled (`profiles.plan`).
3. **Knowledge base.** Replace the starter library and general guidance with licensed, verified Kazakh and Russian materials (NGOs, resource centres, universities).
4. **Email.** Accounts are created already confirmed and there is no password reset by email yet; connect SMTP (e.g. Resend) to Supabase Auth.
5. **Specialist review** of the assistant prompt and crisis flow by a clinical psychologist and an inclusive-education specialist.
