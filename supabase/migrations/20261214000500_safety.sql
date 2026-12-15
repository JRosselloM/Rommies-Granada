-- Reportes y bloqueos. Ejecutar después de 20261214000400_my_matches.sql.

-- Reportes: una fila por par (quien reporta, a quien). Los revisas desde el panel de Supabase.
create table if not exists public.reports (
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reported_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('photo', 'fake', 'harassment', 'other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default now(),
  primary key (reporter_id, reported_id),
  constraint no_self_report check (reporter_id <> reported_id)
);

alter table public.reports enable row level security;

create policy "reports_insert_own" on public.reports
  for insert to authenticated with check ((select auth.uid()) = reporter_id);

create policy "reports_select_own" on public.reports
  for select to authenticated using ((select auth.uid()) = reporter_id);

grant select, insert on table public.reports to authenticated;

-- Bloqueos: quien bloquea deja de ver a la otra persona, y viceversa.
create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

alter table public.blocks enable row level security;

create policy "blocks_select_own" on public.blocks
  for select to authenticated using ((select auth.uid()) = blocker_id);

create policy "blocks_insert_own" on public.blocks
  for insert to authenticated with check ((select auth.uid()) = blocker_id);

create policy "blocks_delete_own" on public.blocks
  for delete to authenticated using ((select auth.uid()) = blocker_id);

grant select, insert, delete on table public.blocks to authenticated;

-- Feed: ya no incluye a nadie bloqueado en ningún sentido.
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
    and p.photo_path is not null
    and p.id <> auth.uid()
    and not exists (
      select 1 from public.swipes s
      where s.from_id = auth.uid() and s.to_id = p.id
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by p.updated_at desc
  limit greatest(max_rows, 0);
$$;

-- Matches: sin las personas bloqueadas en ningún sentido.
create or replace function public.my_matches()
returns table (
  id uuid,
  full_name text,
  zone text,
  photo_path text,
  matched_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.full_name,
    p.zone,
    p.photo_path,
    m.created_at as matched_at
  from public.matches m
  join public.profiles p
    on p.id = case when m.user_low = auth.uid() then m.user_high else m.user_low end
  where auth.uid() in (m.user_low, m.user_high)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by m.created_at desc;
$$;

-- Lista de personas que has bloqueado, para poder desbloquearlas.
create or replace function public.my_blocked_users()
returns table (id uuid, full_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

revoke execute on function public.feed_candidates(integer) from public, anon;
grant execute on function public.feed_candidates(integer) to authenticated;
revoke execute on function public.my_matches() from public, anon;
grant execute on function public.my_matches() to authenticated;
revoke execute on function public.my_blocked_users() from public, anon;
grant execute on function public.my_blocked_users() to authenticated;
