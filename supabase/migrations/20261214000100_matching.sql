-- Swipes (like / pass) y feed de candidatos.
-- Ejecutar en Supabase → SQL Editor, después de 20261214000000_profiles.sql.

create table if not exists public.swipes (
  from_id uuid not null references auth.users (id) on delete cascade,
  to_id uuid not null references auth.users (id) on delete cascade,
  direction text not null check (direction in ('like', 'pass')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  constraint no_self_swipe check (from_id <> to_id)
);

alter table public.swipes enable row level security;

-- Cada usuario solo gestiona sus propios swipes.
create policy "swipes_select_own" on public.swipes
  for select to authenticated using ((select auth.uid()) = from_id);

create policy "swipes_insert_own" on public.swipes
  for insert to authenticated with check ((select auth.uid()) = from_id);

create policy "swipes_update_own" on public.swipes
  for update to authenticated
  using ((select auth.uid()) = from_id)
  with check ((select auth.uid()) = from_id);

grant select, insert, update on table public.swipes to authenticated;

-- Candidatos para el feed: perfiles con onboarding completado, sin uno mismo
-- y sin los que ya has valorado. Usa SECURITY DEFINER porque la RLS de profiles
-- solo permite leer el propio perfil; la función expone únicamente candidatos válidos.
create or replace function public.feed_candidates(max_rows integer default 200)
returns setof public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select p.*
  from public.profiles p
  where p.onboarding_completed_at is not null
    and p.id <> auth.uid()
    and not exists (
      select 1 from public.swipes s
      where s.from_id = auth.uid() and s.to_id = p.id
    )
  order by p.updated_at desc
  limit greatest(max_rows, 0);
$$;

revoke execute on function public.feed_candidates(integer) from public, anon;
grant execute on function public.feed_candidates(integer) to authenticated;
