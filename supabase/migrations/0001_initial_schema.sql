-- ZeroSugarAI Initial Schema (Phase 2)
-- Run this in Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  default_model text default 'auto',
  custom_instructions text default '',
  local_only_mode boolean default false,
  created_at timestamptz default now()
);

-- 2. Conversations (30-day retention)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text default 'New Chat',
  is_pinned boolean default false,
  folder_name text,
  rolling_summary text default '',
  active_skill_ids uuid[] default '{}',
  model_id text default 'auto',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Messages (with parent_message_id for branching)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  parent_message_id uuid references public.messages(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  model_used text,
  citations jsonb default '[]'::jsonb,
  critique_notes text,
  feedback smallint check (feedback in (-1, 1)),
  tokens_used integer default 0,
  created_at timestamptz default now()
);

-- 4. Pre-Built & Custom Skills
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  slug text unique,
  name text not null,
  icon text default 'sparkles',
  description text not null,
  system_prompt text not null,
  is_system boolean default false,
  requires_web_search boolean default false,
  created_at timestamptz default now()
);

-- 5. File Attachments Metadata (raw binaries live in private Cloudflare R2 for 7 days)
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  file_name text not null,
  r2_object_key text not null unique,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  extracted_text text,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz default now()
);

-- 6. Encrypted BYOK API Keys (never readable directly from client)
create table if not exists public.user_api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  encrypted_key text not null,
  iv text not null,
  auth_tag text not null,
  key_hint text not null,
  created_at timestamptz default now(),
  unique(user_id, provider)
);

-- 7. Daily Rate Limiting
create table if not exists public.usage_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  request_count integer default 0,
  tokens_used integer default 0,
  primary key (user_id, usage_date)
);

-- 8. Semantic Cache (0-token repeated public questions)
create table if not exists public.semantic_cache (
  id uuid primary key default gen_random_uuid(),
  query_text text not null,
  query_embedding vector(768),
  response_text text not null,
  skill_slug text default 'default',
  model_used text,
  hits integer default 1,
  expires_at timestamptz default (now() + interval '14 days'),
  created_at timestamptz default now()
);

-- Performance Indexes
create index if not exists idx_conversations_user_updated
  on public.conversations (user_id, updated_at desc);
create index if not exists idx_messages_convo_created
  on public.messages (conversation_id, created_at asc);
create index if not exists idx_attachments_expires
  on public.attachments (expires_at);
create index if not exists idx_semantic_cache_embedding
  on public.semantic_cache using hnsw (query_embedding vector_cosine_ops);

-- Atomic Usage Increment RPC (prevents race-condition quota bypass)
create or replace function public.consume_quota(p_user_id uuid, p_daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into public.usage_logs (user_id, usage_date, request_count)
  values (p_user_id, current_date, 1)
  on conflict (user_id, usage_date)
  do update set request_count = usage_logs.request_count + 1
  where usage_logs.request_count < p_daily_limit
  returning request_count into v_count;

  return v_count is not null;
end;
$$;

-- Complete Row-Level Security (RLS)
alter table public.profiles enable row level security;
drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

alter table public.conversations enable row level security;
drop policy if exists "Own conversations" on public.conversations;
create policy "Own conversations" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.messages enable row level security;
drop policy if exists "Own messages" on public.messages;
create policy "Own messages" on public.messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.skills enable row level security;
drop policy if exists "Read system or own skills" on public.skills;
create policy "Read system or own skills" on public.skills
  for select using (is_system = true or auth.uid() = user_id);
drop policy if exists "Manage own skills" on public.skills;
create policy "Manage own skills" on public.skills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.attachments enable row level security;
drop policy if exists "Own attachments" on public.attachments;
create policy "Own attachments" on public.attachments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.user_api_keys enable row level security;
drop policy if exists "Delete own api keys" on public.user_api_keys;
create policy "Delete own api keys" on public.user_api_keys
  for delete using (auth.uid() = user_id);

alter table public.usage_logs enable row level security;
drop policy if exists "Read own usage" on public.usage_logs;
create policy "Read own usage" on public.usage_logs
  for select using (auth.uid() = user_id);

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Seed 5 pre-built system skills
insert into public.skills (slug, name, icon, description, system_prompt, is_system, requires_web_search)
values
  (
    'brutal-critic',
    'Brutal Critic',
    'flame',
    'Stress-tests ideas, startups, resumes, or arguments. Leads with the top 3 failure points and concrete fixes.',
    'Lead with the top 3 failure points, weak assumptions, or blind spots. Follow each with a concrete fix.',
    true,
    false
  ),
  (
    'fact-checker',
    'Fact-Checker',
    'search-check',
    'Triggers web search, cross-checks key claims against sources, and appends inline clickable citations.',
    'Verify factual claims against web sources. Flag unsupported claims, distinguish fact from estimate, and cite sources.',
    true,
    true
  ),
  (
    'code-auditor',
    'Code Auditor',
    'shield-alert',
    'Hunts for security flaws, race conditions, N+1 queries, memory leaks, and edge cases before refactoring.',
    'Audit code for security vulnerabilities, race conditions, N+1 queries, leaks, and edge cases before proposing clean refactors.',
    true,
    false
  ),
  (
    'first-principles',
    'First-Principles Explainer',
    'layers',
    'Removes jargon and filler; breaks complex topics down to fundamental truths with crisp examples.',
    'Strip jargon and analogies that hide mechanics. Break down from core axioms with concise concrete examples.',
    true,
    false
  ),
  (
    'devils-advocate',
    'Devil''s Advocate',
    'scale',
    'Constructs the strongest possible counter-argument to your belief before giving a balanced conclusion.',
    'Steelman the strongest counter-argument first before synthesizing a balanced, evidence-backed conclusion.',
    true,
    false
  )
on conflict (slug) do nothing;
