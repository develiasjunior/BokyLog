-- Execute este script no SQL Editor do seu projeto Supabase:
-- https://supabase.com/dashboard/project/hefbcnlwfxmhzjcimbtm/sql/new

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  weight numeric not null,
  height numeric not null,
  avatar text,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage own profile" on public.profiles;
create policy "Users can manage own profile"
  on public.profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Tabelas de coleções (treinos, modelos, cardio, desafios)
create table if not exists public.workouts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.templates (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cardio (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.challenges (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.workouts enable row level security;
alter table public.templates enable row level security;
alter table public.cardio enable row level security;
alter table public.challenges enable row level security;

drop policy if exists "Users can manage own workouts" on public.workouts;
create policy "Users can manage own workouts"
  on public.workouts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own templates" on public.templates;
create policy "Users can manage own templates"
  on public.templates for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own cardio" on public.cardio;
create policy "Users can manage own cardio"
  on public.cardio for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage own challenges" on public.challenges;
create policy "Users can manage own challenges"
  on public.challenges for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Limites de tamanho para evitar abuso de armazenamento via API
alter table public.profiles
  drop constraint if exists profiles_avatar_size,
  add constraint profiles_avatar_size check (avatar is null or length(avatar) <= 300000);

alter table public.challenges
  drop constraint if exists challenges_data_size,
  add constraint challenges_data_size check (octet_length(data::text) <= 2000000);
