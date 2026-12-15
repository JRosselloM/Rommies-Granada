import "server-only";
import { createClient } from "@/lib/supabase/server";
import { rowToValues, type ListingValues } from "./schema";

const PHOTO_URL_TTL_SECONDS = 3600;

export type ListingCard = {
  id: string;
  title: string;
  zone: string;
  monthlyPrice: number;
  roomsAvailable: number;
  status: string;
  photoUrl: string | null;
};

export type ListingDetail = {
  id: string;
  status: string;
  values: ListingValues;
  photos: { id: string; url: string | null }[];
  /** Solo para el propietario: dirección exacta. Para estudiantes siempre es null. */
  address: string | null;
};

async function signed(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: string[],
) {
  return Promise.all(
    paths.map(async (path) => {
      const { data } = await supabase.storage
        .from("listing-photos")
        .createSignedUrl(path, PHOTO_URL_TTL_SECONDS);
      return data?.signedUrl ?? null;
    }),
  );
}

/** Pisos del propietario actual (RLS limita la consulta a los suyos). */
export async function getOwnListings(): Promise<ListingCard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select(
      "id, title, zone, monthly_price, rooms_available, status, updated_at",
    )
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("[listings:own]", {
      code: error.code,
      message: error.message,
    });
    return [];
  }
  return (data ?? []).map((r) => ({
    id: r.id as string,
    title: (r.title as string) ?? "",
    zone: (r.zone as string) ?? "",
    monthlyPrice: Number(r.monthly_price ?? 0),
    roomsAvailable: Number(r.rooms_available ?? 0),
    status: r.status as string,
    photoUrl: null,
  }));
}

/** Pisos publicados para estudiantes, con la primera foto de cada uno. */
export async function getPublishedListings(): Promise<ListingCard[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("listings")
    .select("id, title, zone, monthly_price, rooms_available, status")
    .eq("status", "published")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("[listings:published]", {
      code: error.code,
      message: error.message,
    });
    return [];
  }
  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: photos } = await supabase
    .from("listing_photos")
    .select("listing_id, path, position")
    .in(
      "listing_id",
      rows.map((r) => r.id as string),
    )
    .order("position", { ascending: true });
  const firstPhoto = new Map<string, string>();
  for (const p of photos ?? []) {
    if (!firstPhoto.has(p.listing_id as string))
      firstPhoto.set(p.listing_id as string, p.path as string);
  }
  const ids = [...firstPhoto.keys()];
  const urls = await signed(
    supabase,
    ids.map((id) => firstPhoto.get(id)!),
  );
  const urlById = new Map(ids.map((id, i) => [id, urls[i]]));

  return rows.map((r) => ({
    id: r.id as string,
    title: (r.title as string) ?? "",
    zone: (r.zone as string) ?? "",
    monthlyPrice: Number(r.monthly_price ?? 0),
    roomsAvailable: Number(r.rooms_available ?? 0),
    status: r.status as string,
    photoUrl: urlById.get(r.id as string) ?? null,
  }));
}

/** Detalle de un piso. Si el piso no es visible para ti (RLS), devuelve null. */
export async function getListingDetail(
  id: string,
): Promise<ListingDetail | null> {
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!row) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = row.owner_id === user?.id;

  let address: string | null = null;
  if (isOwner) {
    const { data: addr } = await supabase
      .from("listing_addresses")
      .select("address")
      .eq("listing_id", id)
      .maybeSingle();
    address = (addr?.address as string) ?? null;
  }

  const { data: photos } = await supabase
    .from("listing_photos")
    .select("id, path")
    .eq("listing_id", id)
    .order("position", { ascending: true });
  const list = photos ?? [];
  const urls = await signed(
    supabase,
    list.map((p) => p.path as string),
  );

  return {
    id: row.id as string,
    status: row.status as string,
    values: rowToValues(row as Record<string, unknown>, address),
    photos: list.map((p, i) => ({ id: p.id as string, url: urls[i] })),
    address,
  };
}
