-- Oyla core schema
-- Every table has RLS. Family = owner/parent members of a child. Village members get scoped rights.

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.app_config (
  key text primary key,
  value text not null
);
insert into private.app_config (key, value) values
  ('cron_secret', encode(extensions.gen_random_bytes(24), 'hex')),
  ('tg_webhook_secret', encode(extensions.gen_random_bytes(24), 'hex')),
  ('ai_monthly_budget_usd', '80'),
  ('ai_daily_limit', '40')
on conflict (key) do nothing;

create or replace function public.app_config_get(p_key text)
returns text language sql stable security definer set search_path = '' as $$
  select value from private.app_config where key = p_key
$$;
revoke execute on function public.app_config_get(text) from public, anon, authenticated;
grant execute on function public.app_config_get(text) to service_role;

create or replace function public.try_uuid(p text)
returns uuid language plpgsql immutable as $$
begin
  return p::uuid;
exception when others then
  return null;
end $$;

-- Profiles ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  locale text not null default 'ru' check (locale in ('kk', 'ru', 'en')),
  plan text not null default 'pilot',
  telegram_chat_id bigint unique,
  telegram_username text,
  tg_link_code text unique,
  tg_link_expires timestamptz,
  tg_active_child uuid,
  tg_state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, locale)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)), 80),
    case when new.raw_user_meta_data ->> 'locale' in ('kk', 'ru', 'en') then new.raw_user_meta_data ->> 'locale' else 'ru' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Children and membership ---------------------------------------------------
create table public.children (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  birth_year int check (birth_year between 1990 and 2100),
  languages text,
  strengths text,
  interests text,
  what_helps text,
  hard_things text,
  communication text,
  about text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.children enable row level security;
create index on public.children (owner_id);

alter table public.profiles
  add constraint profiles_tg_active_child_fkey
  foreign key (tg_active_child) references public.children (id) on delete set null;

create table public.child_members (
  child_id uuid not null references public.children (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('owner', 'parent', 'teacher', 'tutor', 'special_educator', 'psychologist', 'resource_specialist', 'relative', 'nanny', 'other')),
  can_view_story boolean not null default true,
  can_add boolean not null default false,
  can_view_docs boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (child_id, user_id)
);
alter table public.child_members enable row level security;
create index on public.child_members (user_id);

create or replace function public.handle_new_child()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.child_members (child_id, user_id, role, can_view_story, can_add, can_view_docs)
  values (new.id, new.owner_id, 'owner', true, true, true)
  on conflict do nothing;
  return new;
end $$;
create trigger on_child_created after insert on public.children
  for each row execute function public.handle_new_child();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;
create trigger children_touch before update on public.children
  for each row execute function public.touch_updated_at();

-- Access helpers (security definer so policies don't recurse) -------------
create or replace function public.is_member(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.child_members m where m.child_id = c and m.user_id = auth.uid())
$$;

create or replace function public.is_family(c uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.child_members m
    where m.child_id = c and m.user_id = auth.uid() and m.role in ('owner', 'parent')
  )
$$;

create or replace function public.member_perm(c uuid, perm text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.child_members m
    where m.child_id = c and m.user_id = auth.uid()
      and (
        m.role in ('owner', 'parent')
        or (perm = 'story' and m.can_view_story)
        or (perm = 'add' and m.can_add)
        or (perm = 'docs' and m.can_view_docs)
      )
  )
$$;

grant execute on function public.is_member(uuid), public.is_family(uuid), public.member_perm(uuid, text) to authenticated;

-- Profiles policies: own row only; names of co-members via function
create policy "profiles: read own" on public.profiles for select using (id = auth.uid());
create policy "profiles: update own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (display_name, locale, tg_active_child) on public.profiles to authenticated;

create or replace function public.co_member_names()
returns table (user_id uuid, display_name text)
language sql stable security definer set search_path = '' as $$
  select distinct p.id, p.display_name
  from public.child_members mine
  join public.child_members other on other.child_id = mine.child_id
  join public.profiles p on p.id = other.user_id
  where mine.user_id = auth.uid()
$$;
grant execute on function public.co_member_names() to authenticated;

create or replace function public.my_children()
returns table (
  id uuid, name text, birth_year int, owner_id uuid, role text,
  can_view_story boolean, can_add boolean, can_view_docs boolean, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.birth_year, c.owner_id, m.role, m.can_view_story, m.can_add, m.can_view_docs, c.created_at
  from public.children c
  join public.child_members m on m.child_id = c.id and m.user_id = auth.uid()
  order by (m.role in ('owner', 'parent')) desc, c.created_at
$$;
grant execute on function public.my_children() to authenticated;

-- Children policies
create policy "children: members read" on public.children for select using (public.is_member(id));
create policy "children: create own" on public.children for insert with check (owner_id = auth.uid());
create policy "children: family update" on public.children for update using (public.is_family(id)) with check (public.is_family(id));
create policy "children: owner delete" on public.children for delete using (owner_id = auth.uid());

-- Membership policies
create policy "members: members read" on public.child_members for select using (public.is_member(child_id));
create policy "members: family update" on public.child_members for update
  using (public.is_family(child_id) and role <> 'owner') with check (role <> 'owner');
create policy "members: family remove or leave" on public.child_members for delete
  using (role <> 'owner' and (public.is_family(child_id) or user_id = auth.uid()));

-- Entries (the Story) -------------------------------------------------------
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 8000),
  summary text,
  category text not null default 'other'
    check (category in ('school', 'home', 'regulation', 'communication', 'social', 'sensory', 'sleep', 'food', 'win', 'other')),
  tags text[] not null default '{}',
  helped text,
  occurred_at timestamptz not null default now(),
  is_private boolean not null default false,
  source text not null default 'web' check (source in ('web', 'telegram', 'voice')),
  ai_processed boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.entries enable row level security;
create index on public.entries (child_id, occurred_at desc);

create policy "entries: read" on public.entries for select using (
  public.is_member(child_id)
  and (public.member_perm(child_id, 'story') or author_id = auth.uid())
  and (not is_private or public.is_family(child_id) or author_id = auth.uid())
);
create policy "entries: add" on public.entries for insert
  with check (author_id = auth.uid() and public.member_perm(child_id, 'add'));
create policy "entries: edit" on public.entries for update
  using (author_id = auth.uid() or public.is_family(child_id))
  with check (public.is_member(child_id));
create policy "entries: delete" on public.entries for delete
  using (author_id = auth.uid() or public.is_family(child_id));

create table public.entry_comments (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.entry_comments enable row level security;
create index on public.entry_comments (entry_id, created_at);

create policy "comments: read" on public.entry_comments for select
  using (exists (select 1 from public.entries e where e.id = entry_id));
create policy "comments: add" on public.entry_comments for insert
  with check (author_id = auth.uid() and exists (select 1 from public.entries e where e.id = entry_id));
create policy "comments: delete own" on public.entry_comments for delete using (author_id = auth.uid());

-- Reminders ----------------------------------------------------------------
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  due_at timestamptz not null,
  done boolean not null default false,
  sent_at timestamptz,
  entry_id uuid references public.entries (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.reminders enable row level security;
create index on public.reminders (user_id, due_at);
create index on public.reminders (due_at) where sent_at is null and not done;

create policy "reminders: own" on public.reminders for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_member(child_id));

-- Documents ------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 300),
  doc_type text not null default 'other'
    check (doc_type in ('pmpk', 'iup', 'characteristic', 'school_letter', 'tutor_plan', 'certificate', 'other')),
  file_path text not null,
  mime text,
  size_bytes int,
  issued_on date,
  issuer text,
  summary text,
  key_points jsonb not null default '[]'::jsonb,
  action_items jsonb not null default '[]'::jsonb,
  next_review date,
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'ready', 'failed')),
  created_at timestamptz not null default now()
);
alter table public.documents enable row level security;
create index on public.documents (child_id, created_at desc);

create policy "documents: read" on public.documents for select using (public.member_perm(child_id, 'docs'));
create policy "documents: add" on public.documents for insert
  with check (public.is_family(child_id) and uploaded_by = auth.uid());
create policy "documents: edit" on public.documents for update
  using (public.is_family(child_id)) with check (public.is_family(child_id));
create policy "documents: delete" on public.documents for delete using (public.is_family(child_id));

-- Goals ----------------------------------------------------------------------
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  area text not null default 'other'
    check (area in ('communication', 'independence', 'learning', 'social', 'regulation', 'motor', 'other')),
  description text,
  status text not null default 'active' check (status in ('active', 'achieved', 'paused')),
  target_date date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.goals enable row level security;
create index on public.goals (child_id, status);
create trigger goals_touch before update on public.goals for each row execute function public.touch_updated_at();

create policy "goals: read" on public.goals for select using (public.is_member(child_id));
create policy "goals: add" on public.goals for insert
  with check (created_by = auth.uid() and public.member_perm(child_id, 'add'));
create policy "goals: edit" on public.goals for update
  using (public.member_perm(child_id, 'add')) with check (public.member_perm(child_id, 'add'));
create policy "goals: delete" on public.goals for delete
  using (public.is_family(child_id) or created_by = auth.uid());

create table public.goal_steps (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  done boolean not null default false,
  done_at timestamptz,
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.goal_steps enable row level security;
create index on public.goal_steps (goal_id, position);

create policy "steps: read" on public.goal_steps for select
  using (exists (select 1 from public.goals g where g.id = goal_id));
create policy "steps: write" on public.goal_steps for all
  using (exists (select 1 from public.goals g where g.id = goal_id and public.member_perm(g.child_id, 'add')))
  with check (exists (select 1 from public.goals g where g.id = goal_id and public.member_perm(g.child_id, 'add')));

-- Strategies -------------------------------------------------------------------
create table public.strategies (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  when_to_use text,
  how text,
  rating int not null default 2 check (rating between 1 and 3),
  source text not null default 'family',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.strategies enable row level security;
create index on public.strategies (child_id, rating desc);

create policy "strategies: read" on public.strategies for select using (public.is_member(child_id));
create policy "strategies: add" on public.strategies for insert
  with check (created_by = auth.uid() and public.member_perm(child_id, 'add'));
create policy "strategies: edit" on public.strategies for update
  using (public.member_perm(child_id, 'add')) with check (public.member_perm(child_id, 'add'));
create policy "strategies: delete" on public.strategies for delete
  using (public.is_family(child_id) or created_by = auth.uid());

-- Meetings -----------------------------------------------------------------------
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  with_whom text,
  role text,
  starts_at timestamptz not null,
  place text,
  notes text,
  brief text,
  brief_at timestamptz,
  reminded_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.meetings enable row level security;
create index on public.meetings (child_id, starts_at);

create policy "meetings: family" on public.meetings for all
  using (public.is_family(child_id))
  with check (public.is_family(child_id));

-- Home tasks (school -> home) ---------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  description text,
  due_on date,
  status text not null default 'open' check (status in ('open', 'done')),
  done_note text,
  done_at timestamptz,
  done_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.tasks enable row level security;
create index on public.tasks (child_id, status, due_on);

create policy "tasks: read" on public.tasks for select using (public.is_member(child_id));
create policy "tasks: add" on public.tasks for insert
  with check (created_by = auth.uid() and public.member_perm(child_id, 'add'));
create policy "tasks: edit" on public.tasks for update
  using (public.is_family(child_id) or created_by = auth.uid())
  with check (public.is_member(child_id));
create policy "tasks: delete" on public.tasks for delete
  using (public.is_family(child_id) or created_by = auth.uid());

-- Reports, insights, chat ---------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  audience text not null,
  period_from date,
  period_to date,
  lang text not null default 'ru',
  content text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create index on public.reports (child_id, created_at desc);
create policy "reports: family read" on public.reports for select using (public.is_family(child_id));
create policy "reports: family edit" on public.reports for update
  using (public.is_family(child_id)) with check (public.is_family(child_id));
create policy "reports: family delete" on public.reports for delete using (public.is_family(child_id));

create table public.insights (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  week_start date not null,
  content text not null,
  created_at timestamptz not null default now(),
  unique (child_id, week_start)
);
alter table public.insights enable row level security;
create policy "insights: family read" on public.insights for select using (public.is_family(child_id));

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  child_id uuid references public.children (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  channel text not null default 'web' check (channel in ('web', 'telegram')),
  created_at timestamptz not null default now()
);
alter table public.chat_messages enable row level security;
create index on public.chat_messages (user_id, child_id, created_at desc);
create policy "chat: own read" on public.chat_messages for select using (user_id = auth.uid());
create policy "chat: own delete" on public.chat_messages for delete using (user_id = auth.uid());

-- Invites (the Village) ------------------------------------------------------------
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  role text not null check (role in ('parent', 'teacher', 'tutor', 'special_educator', 'psychologist', 'resource_specialist', 'relative', 'nanny', 'other')),
  can_view_story boolean not null default true,
  can_add boolean not null default false,
  can_view_docs boolean not null default false,
  created_by uuid references public.profiles (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.invites enable row level security;
create policy "invites: family read" on public.invites for select using (public.is_family(child_id));
create policy "invites: family create" on public.invites for insert
  with check (public.is_family(child_id) and created_by = auth.uid());
create policy "invites: family delete" on public.invites for delete using (public.is_family(child_id));

create or replace function public.get_invite(p_token text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'child_name', c.name,
    'role', i.role,
    'inviter', p.display_name,
    'valid', (i.accepted_at is null and i.expires_at > now())
  )
  from public.invites i
  join public.children c on c.id = i.child_id
  left join public.profiles p on p.id = i.created_by
  where i.token = p_token
$$;
grant execute on function public.get_invite(text) to anon, authenticated;

create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  inv public.invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  select * into inv from public.invites where token = p_token for update;
  if not found or inv.accepted_at is not null or inv.expires_at <= now() then
    raise exception 'invalid_invite';
  end if;
  insert into public.child_members (child_id, user_id, role, can_view_story, can_add, can_view_docs)
  values (
    inv.child_id, auth.uid(), inv.role,
    inv.can_view_story or inv.role = 'parent',
    inv.can_add or inv.role = 'parent',
    inv.can_view_docs or inv.role = 'parent'
  )
  on conflict (child_id, user_id) do nothing;
  update public.invites set accepted_by = auth.uid(), accepted_at = now() where id = inv.id;
  return inv.child_id;
end $$;
grant execute on function public.accept_invite(text) to authenticated;

-- Telegram linking ----------------------------------------------------------------
create or replace function public.create_tg_link_code()
returns text language plpgsql security definer set search_path = '' as $$
declare
  code text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  code := 'L' || upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 12));
  update public.profiles
    set tg_link_code = code, tg_link_expires = now() + interval '30 minutes'
    where id = auth.uid();
  return code;
end $$;
grant execute on function public.create_tg_link_code() to authenticated;

create or replace function public.unlink_telegram()
returns void language sql security definer set search_path = '' as $$
  update public.profiles
    set telegram_chat_id = null, telegram_username = null, tg_state = '{}'::jsonb
    where id = auth.uid()
$$;
grant execute on function public.unlink_telegram() to authenticated;

-- Service-only tables ------------------------------------------------------------
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  kind text not null,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_usd numeric(10, 5) not null default 0,
  created_at timestamptz not null default now()
);
alter table public.ai_usage enable row level security;
create index on public.ai_usage (user_id, created_at);
create index on public.ai_usage (created_at);
create policy "ai_usage: own read" on public.ai_usage for select using (user_id = auth.uid());

create table public.signup_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  created_at timestamptz not null default now()
);
alter table public.signup_attempts enable row level security;
create index on public.signup_attempts (ip, created_at);

create table public.tg_updates (
  update_id bigint primary key,
  created_at timestamptz not null default now()
);
alter table public.tg_updates enable row level security;
