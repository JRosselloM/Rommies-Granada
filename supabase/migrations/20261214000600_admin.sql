-- Panel de administración: revisión de reportes y retirada de fotos.
-- Ejecutar después de 20261214000500_safety.sql.

-- Administradores. Se gestiona a mano desde el SQL Editor; ningún usuario puede leer esta tabla.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Reportes: el admin los lee y puede cambiar su estado.
create policy "reports_select_admin" on public.reports
  for select to authenticated using (public.is_admin());

create policy "reports_update_admin" on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant update on table public.reports to authenticated;

-- Perfiles: el admin lee todos (para ver nombre y foto) y puede retirar la foto.
create policy "profiles_select_admin" on public.profiles
  for select to authenticated using (public.is_admin());

create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Fotos: el admin puede borrar cualquier foto del bucket.
create policy "profile_photos_delete_admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photos' and public.is_admin());
