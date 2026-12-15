-- Pisos publicados por propietarios. Ejecutar después de 20261214000700_admin_metrics.sql.
--
-- El rol se guarda en user_metadata al registrarse ("student" | "owner"). Sin rol, se trata como estudiante.

-- ¿Es el usuario de la sesión propietario? Lee el rol del token (no se puede falsificar desde la base de datos).
create or replace function public.is_owner()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'owner', false);
$$;

revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Pisos. Los campos de publicación son opcionales en borrador y obligatorios al publicar (se valida en el servidor).
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  title text check (char_length(title) between 5 and 80),
  zone text check (zone in ('centro', 'albaicin', 'realejo', 'zaidin', 'chana', 'ronda', 'cartuja', 'otra')),
  monthly_price integer check (monthly_price between 50 and 3000),
  deposit_months smallint check (deposit_months between 0 and 3),
  bills_included boolean,
  rooms_total smallint check (rooms_total between 1 and 12),
  rooms_available smallint check (rooms_available between 1 and 12),
  bathrooms smallint check (bathrooms between 1 and 6),
  common_areas text[] not null default '{}',
  furnished boolean,
  available_from date,
  min_stay_months smallint check (min_stay_months between 1 and 24),
  smoking_allowed boolean,
  pets_allowed boolean,
  description text check (char_length(description) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint common_areas_valid check (
    common_areas <@ array[
      'cocina', 'salon', 'terraza', 'balcon', 'lavadora',
      'aire_acondicionado', 'calefaccion', 'trastero', 'ascensor', 'bici'
    ]::text[]
  ),
  constraint available_le_total check (
    rooms_available is null or rooms_total is null or rooms_available <= rooms_total
  )
);

-- Dirección exacta: tabla aparte para que nunca se exponga a estudiantes.
create table if not exists public.listing_addresses (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  address text not null check (char_length(address) between 5 and 200)
);

create table if not exists public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null unique,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.listings enable row level security;
alter table public.listing_addresses enable row level security;
alter table public.listing_photos enable row level security;

-- Pisos: el propietario gestiona los suyos; cualquier estudiante ve los publicados.
create policy "listings_select_own_or_published" on public.listings
  for select to authenticated
  using (owner_id = (select auth.uid()) or status = 'published');

create policy "listings_insert_owner" on public.listings
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.is_owner());

create policy "listings_update_owner" on public.listings
  for update to authenticated
  using (owner_id = (select auth.uid()) and public.is_owner())
  with check (owner_id = (select auth.uid()) and public.is_owner());

create policy "listings_delete_owner" on public.listings
  for delete to authenticated
  using (owner_id = (select auth.uid()) and public.is_owner());

-- Dirección: solo el propietario.
create policy "listing_addresses_owner" on public.listing_addresses
  for all to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid()) and public.is_owner()
  ));

-- Fotos: visibles si el piso está publicado o si eres su propietario.
create policy "listing_photos_select" on public.listing_photos
  for select to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id
      and (l.owner_id = (select auth.uid()) or l.status = 'published')
  ));

create policy "listing_photos_owner_write" on public.listing_photos
  for all to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.listings l
    where l.id = listing_id and l.owner_id = (select auth.uid()) and public.is_owner()
  ));

grant select, insert, update, delete on table public.listings to authenticated;
grant select, insert, update, delete on table public.listing_addresses to authenticated;
grant select, insert, update, delete on table public.listing_photos to authenticated;

-- Bucket privado para fotos de pisos, con una carpeta por propietario: {userId}/{listingId}/archivo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos',
  'listing-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "listing_photos_storage_read" on storage.objects;
create policy "listing_photos_storage_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'listing-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.listing_photos lp
        join public.listings l on l.id = lp.listing_id
        where lp.path = name and l.status = 'published'
      )
    )
  );

drop policy if exists "listing_photos_storage_insert_owner" on storage.objects;
create policy "listing_photos_storage_insert_owner" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_owner()
  );

drop policy if exists "listing_photos_storage_delete_owner" on storage.objects;
create policy "listing_photos_storage_delete_owner" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
