-- Matches: se crean automáticamente cuando dos personas se dan like mutuo.
-- Ejecutar después de 20261214000200_profile_photo.sql.

create table if not exists public.matches (
  user_low uuid not null references auth.users (id) on delete cascade,
  user_high uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_low, user_high),
  constraint ordered_pair check (user_low < user_high)
);

alter table public.matches enable row level security;

-- Solo las dos personas del match pueden verlo. Nadie lo inserta a mano: lo hace el trigger.
create policy "matches_select_participant" on public.matches
  for select to authenticated
  using ((select auth.uid()) in (user_low, user_high));

grant select on table public.matches to authenticated;

create or replace function public.handle_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.direction = 'like' and exists (
    select 1 from public.swipes s
    where s.from_id = new.to_id
      and s.to_id = new.from_id
      and s.direction = 'like'
  ) then
    insert into public.matches (user_low, user_high)
    values (least(new.from_id, new.to_id), greatest(new.from_id, new.to_id))
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists swipes_handle_like on public.swipes;
create trigger swipes_handle_like
  after insert or update of direction on public.swipes
  for each row execute function public.handle_like();
