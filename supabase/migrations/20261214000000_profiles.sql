-- Perfil de cada usuario y respuestas del cuestionario de onboarding.
-- Ejecutar en Supabase → SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  budget_min integer check (budget_min between 100 and 1500),
  budget_max integer check (budget_max between 100 and 1500),
  zone text check (zone in ('centro','albaicin','realejo','zaidin','chana','ronda','cartuja','otra')),
  move_in_date date,
  schedule text check (schedule in ('early','night','flexible')),
  tidiness smallint check (tidiness between 1 and 5),
  smoking text check (smoking in ('no','outside','yes')),
  social_style text check (social_style in ('quiet','mixed','social')),
  pets text check (pets in ('no','ok','have')),
  interests text[] not null default '{}',
  dealbreakers text[] not null default '{}',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budget_order check (
    budget_min is null or budget_max is null or budget_min <= budget_max
  )
);

alter table public.profiles enable row level security;

-- Cada usuario solo puede leer y modificar su propio perfil.
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Permisos de tabla para usuarios autenticados. Sin esto, PostgREST devuelve
-- "permission denied" aunque las políticas RLS sean correctas.
grant select, insert, update on table public.profiles to authenticated;
