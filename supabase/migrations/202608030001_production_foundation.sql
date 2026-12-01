create extension if not exists pgcrypto;

create type public.app_role as enum ('student', 'support', 'admin');
create type public.subscription_status as enum ('inactive', 'trialing', 'active', 'past_due', 'canceled', 'unpaid');
create type public.attempt_mode as enum ('practice', 'simulation');
create type public.attempt_status as enum ('active', 'submitted', 'expired');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 100),
  role public.app_role not null default 'student',
  locale text not null default 'pt-BR',
  marketing_consent_at timestamptz,
  terms_accepted_at timestamptz,
  privacy_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  stripe_price_id text,
  status public.subscription_status not null default 'inactive',
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  grace_until timestamptz,
  updated_at timestamptz not null default now()
);

create table public.source_packs (
  id text primary key,
  certification_id text not null,
  name text not null,
  version text not null,
  enabled boolean not null default true,
  license text not null,
  repository_url text,
  commit_sha text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id text primary key,
  certification_id text not null,
  pack_id text not null references public.source_packs(id),
  domain_id integer not null,
  objective text not null,
  question_type text not null,
  public_json jsonb not null,
  answer_json jsonb not null,
  provenance_json jsonb not null,
  verified_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_selection_idx on public.questions(certification_id, domain_id, pack_id);

create table public.content_sections (
  id text primary key,
  certification_id text not null,
  domain_id integer not null,
  title text not null,
  content_json jsonb not null,
  provenance_json jsonb not null,
  visibility text not null default 'public' check (visibility in ('public', 'admin_private')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index content_sections_certification_idx on public.content_sections(certification_id, domain_id);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  certification_id text not null,
  mode public.attempt_mode not null,
  status public.attempt_status not null default 'active',
  question_count integer not null check (question_count between 1 and 100),
  duration_seconds integer,
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);
create index attempts_owner_idx on public.attempts(user_id, created_at desc);

create table public.attempt_questions (
  attempt_id uuid not null references public.attempts(id) on delete cascade,
  question_id text not null,
  position integer not null,
  scored boolean not null,
  snapshot_public_json jsonb not null,
  snapshot_answer_json jsonb not null,
  primary key (attempt_id, question_id),
  unique (attempt_id, position)
);

create table public.responses (
  attempt_id uuid not null,
  question_id text not null,
  response_json jsonb,
  confidence text check (confidence in ('low', 'medium', 'high')),
  flagged boolean not null default false,
  checked boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (attempt_id, question_id),
  foreign key (attempt_id, question_id) references public.attempt_questions(attempt_id, question_id) on delete cascade
);

create table public.progress (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  certification_id text not null,
  domain_id integer not null,
  correct_count integer not null default 0,
  attempted_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, certification_id, domain_id)
);

create table public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid references public.profiles(user_id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_created_idx on public.audit_events(created_at desc);

create or replace function public.current_role() returns public.app_role
language sql stable security definer set search_path = public
as $$ select coalesce((select role from public.profiles where user_id = auth.uid()), 'student'::public.app_role) $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$ begin insert into public.profiles(user_id, display_name) values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100)); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.source_packs enable row level security;
alter table public.questions enable row level security;
alter table public.content_sections enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_questions enable row level security;
alter table public.responses enable row level security;
alter table public.progress enable row level security;
alter table public.stripe_webhook_events enable row level security;
alter table public.audit_events enable row level security;

create policy profiles_self_read on public.profiles for select using (user_id = auth.uid() or public.current_role() in ('support','admin'));
create policy profiles_self_update on public.profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy subscriptions_self_read on public.subscriptions for select using (user_id = auth.uid() or public.current_role() in ('support','admin'));
create policy public_packs_read on public.source_packs for select using (enabled or public.current_role() = 'admin');
create policy public_questions_metadata_read on public.questions for select using (public.current_role() = 'admin');
create policy public_content_read on public.content_sections for select using (visibility = 'public' and published_at is not null or public.current_role() = 'admin');
create policy attempts_owner_all on public.attempts for all using (user_id = auth.uid() or public.current_role() in ('support','admin')) with check (user_id = auth.uid() or public.current_role() = 'admin');
create policy attempt_questions_owner_read on public.attempt_questions for select using (exists (select 1 from public.attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.current_role() in ('support','admin'))));
create policy responses_owner_all on public.responses for all using (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = auth.uid())) with check (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = auth.uid()));
create policy progress_owner_read on public.progress for select using (user_id = auth.uid() or public.current_role() in ('support','admin'));
create policy audit_admin_read on public.audit_events for select using (public.current_role() = 'admin');

revoke all on public.questions from anon, authenticated;
revoke all on public.attempt_questions from anon, authenticated;
grant select on public.profiles, public.subscriptions, public.source_packs, public.content_sections, public.attempts, public.responses, public.progress to authenticated;
grant update(display_name, locale, marketing_consent_at, terms_accepted_at, privacy_accepted_at) on public.profiles to authenticated;
grant insert, update, delete on public.attempts, public.responses to authenticated;
