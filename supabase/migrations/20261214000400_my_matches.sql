-- Lista de matches del usuario actual con los datos públicos de la otra persona.
-- Ejecutar después de 20261214000300_matches.sql.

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
  order by m.created_at desc;
$$;

revoke execute on function public.my_matches() from public, anon;
grant execute on function public.my_matches() to authenticated;
