-- Foto de perfil obligatoria. Ejecutar después de 20261214000100_matching.sql.

alter table public.profiles add column if not exists photo_path text;

-- Bucket privado: las fotos no tienen URL pública; el feed usa enlaces temporales.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos',
  'profile-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Cualquier usuario autenticado puede ver fotos (necesario para el feed).
drop policy if exists "profile_photos_read_authenticated" on storage.objects;
create policy "profile_photos_read_authenticated" on storage.objects
  for select to authenticated
  using (bucket_id = 'profile-photos');

-- Solo puedes subir, cambiar o borrar archivos dentro de tu propia carpeta (tu user id).
drop policy if exists "profile_photos_insert_own" on storage.objects;
create policy "profile_photos_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "profile_photos_update_own" on storage.objects;
create policy "profile_photos_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "profile_photos_delete_own" on storage.objects;
create policy "profile_photos_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- El feed solo muestra perfiles con foto.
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
  order by p.updated_at desc
  limit greatest(max_rows, 0);
$$;

revoke execute on function public.feed_candidates(integer) from public, anon;
grant execute on function public.feed_candidates(integer) to authenticated;
