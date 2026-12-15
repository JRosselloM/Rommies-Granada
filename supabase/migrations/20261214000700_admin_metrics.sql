-- Métricas para el piloto. Solo administradores. Ejecutar después de 20261214000600_admin.sql.
create or replace function public.admin_metrics()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return json_build_object(
    'users', (select count(*) from public.profiles),
    'onboarded', (select count(*) from public.profiles where onboarding_completed_at is not null),
    'with_photo', (select count(*) from public.profiles where photo_path is not null),
    'likes', (select count(*) from public.swipes where direction = 'like'),
    'swipes', (select count(*) from public.swipes),
    'matches', (select count(*) from public.matches),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'blocks', (select count(*) from public.blocks)
  );
end;
$$;

revoke execute on function public.admin_metrics() from public, anon;
grant execute on function public.admin_metrics() to authenticated;
