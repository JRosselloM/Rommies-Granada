"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  MAX_LISTING_PHOTOS,
  rowToValues,
  stepSchemas,
  stepToColumns,
  STEP_KEYS,
  type StepKey,
} from "./schema";

export type ListingResult =
  { ok: true; id?: string } | { ok: false; error: string; missing?: StepKey };

const idSchema = z.uuid();
const stepSchema = z.enum(STEP_KEYS);

/** Solo propietarios (el rol viene del token de sesión). */
async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, userId: null, allowed: false };
  const { data: isOwner } = await supabase.rpc("is_owner");
  return { supabase, userId: user.id, allowed: isOwner === true };
}

/** Guarda un paso del formulario. Crea el borrador en el primer paso. */
export async function saveListingStepAction(
  listingId: string | null,
  step: StepKey,
  values: unknown,
): Promise<ListingResult> {
  const parsedStep = stepSchema.safeParse(step);
  if (!parsedStep.success || step === "photos")
    return { ok: false, error: "listing_invalid" };
  if (listingId !== null && !idSchema.safeParse(listingId).success) {
    return { ok: false, error: "listing_invalid" };
  }

  const parsed = stepSchemas[step].safeParse(values);
  if (!parsed.success)
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "listing_invalid",
    };

  const { supabase, userId, allowed } = await requireOwner();
  if (!userId || !allowed) return { ok: false, error: "forbidden" };

  const data = parsed.data as Record<string, unknown>;
  let id = listingId;

  if (!id) {
    const { data: created, error } = await supabase
      .from("listings")
      .insert({ owner_id: userId, ...stepToColumns(step, data) })
      .select("id")
      .single();
    if (error || !created) {
      console.error("[listings:create]", {
        code: error?.code,
        message: error?.message,
      });
      return { ok: false, error: "listing_failed" };
    }
    id = created.id as string;
  } else {
    const { error } = await supabase
      .from("listings")
      .update({
        ...stepToColumns(step, data),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("owner_id", userId);
    if (error) {
      console.error("[listings:update]", {
        code: error.code,
        message: error.message,
      });
      return { ok: false, error: "listing_failed" };
    }
  }

  if (step === "location") {
    const { error } = await supabase
      .from("listing_addresses")
      .upsert(
        { listing_id: id, address: data.address as string },
        { onConflict: "listing_id" },
      );
    if (error) {
      console.error("[listings:address]", {
        code: error.code,
        message: error.message,
      });
      return { ok: false, error: "listing_failed" };
    }
  }

  return { ok: true, id: id! };
}

/** Publica o pausa un piso. Publicar exige todos los pasos completos y al menos una foto. */
export async function setListingStatusAction(
  listingId: string,
  status: "published" | "paused",
): Promise<ListingResult> {
  if (!idSchema.safeParse(listingId).success)
    return { ok: false, error: "listing_invalid" };

  const { supabase, userId, allowed } = await requireOwner();
  if (!userId || !allowed) return { ok: false, error: "forbidden" };

  const { data: row } = await supabase
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .eq("owner_id", userId)
    .maybeSingle();
  if (!row) return { ok: false, error: "listing_invalid" };

  if (status === "published") {
    const { data: address } = await supabase
      .from("listing_addresses")
      .select("address")
      .eq("listing_id", listingId)
      .maybeSingle();
    const values = rowToValues(
      row as Record<string, unknown>,
      (address?.address as string) ?? null,
    );

    for (const step of STEP_KEYS) {
      if (step === "photos") continue;
      if (!stepSchemas[step].safeParse(values).success) {
        return { ok: false, error: "listing_incomplete", missing: step };
      }
    }

    const { count } = await supabase
      .from("listing_photos")
      .select("id", { count: "exact", head: true })
      .eq("listing_id", listingId);
    if (!count)
      return { ok: false, error: "listing_incomplete", missing: "photos" };
  }

  const { error } = await supabase
    .from("listings")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", listingId)
    .eq("owner_id", userId);
  if (error) {
    console.error("[listings:status]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "listing_failed" };
  }
  return { ok: true, id: listingId };
}

/** Registra una foto ya subida al bucket. La ruta debe estar en la carpeta del propietario y piso. */
export async function addListingPhotoAction(
  listingId: string,
  path: string,
): Promise<ListingResult> {
  if (!idSchema.safeParse(listingId).success)
    return { ok: false, error: "listing_invalid" };

  const { supabase, userId, allowed } = await requireOwner();
  if (!userId || !allowed) return { ok: false, error: "forbidden" };
  if (!path.startsWith(`${userId}/${listingId}/`))
    return { ok: false, error: "photo_invalid" };

  const { count } = await supabase
    .from("listing_photos")
    .select("id", { count: "exact", head: true })
    .eq("listing_id", listingId);
  if ((count ?? 0) >= MAX_LISTING_PHOTOS)
    return { ok: false, error: "photo_limit" };

  const { data: created, error } = await supabase
    .from("listing_photos")
    .insert({ listing_id: listingId, path, position: count ?? 0 })
    .select("id")
    .single();
  if (error || !created) {
    console.error("[listings:photo]", {
      code: error?.code,
      message: error?.message,
    });
    return { ok: false, error: "listing_failed" };
  }
  return { ok: true, id: created.id as string };
}

/** Quita una foto: borra el archivo y la fila. */
export async function removeListingPhotoAction(
  photoId: string,
): Promise<ListingResult> {
  if (!idSchema.safeParse(photoId).success)
    return { ok: false, error: "listing_invalid" };

  const { supabase, userId, allowed } = await requireOwner();
  if (!userId || !allowed) return { ok: false, error: "forbidden" };

  const { data: photo } = await supabase
    .from("listing_photos")
    .select("id, path, listing_id")
    .eq("id", photoId)
    .maybeSingle();
  if (!photo) return { ok: false, error: "listing_invalid" };

  const { error: storageError } = await supabase.storage
    .from("listing-photos")
    .remove([photo.path as string]);
  if (storageError) {
    console.error("[listings:photo-remove]", { message: storageError.message });
    return { ok: false, error: "listing_failed" };
  }
  const { error } = await supabase
    .from("listing_photos")
    .delete()
    .eq("id", photoId);
  if (error) return { ok: false, error: "listing_failed" };
  return { ok: true, id: photo.listing_id as string };
}

/** Borra un piso con sus fotos. */
export async function deleteListingAction(
  listingId: string,
): Promise<ListingResult> {
  if (!idSchema.safeParse(listingId).success)
    return { ok: false, error: "listing_invalid" };

  const { supabase, userId, allowed } = await requireOwner();
  if (!userId || !allowed) return { ok: false, error: "forbidden" };

  const { data: photos } = await supabase
    .from("listing_photos")
    .select("path")
    .eq("listing_id", listingId);
  const paths = (photos ?? []).map((p) => p.path as string);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("listing-photos")
      .remove(paths);
    if (storageError) {
      console.error("[listings:delete-files]", {
        message: storageError.message,
      });
      return { ok: false, error: "listing_failed" };
    }
  }

  const { error } = await supabase
    .from("listings")
    .delete()
    .eq("id", listingId)
    .eq("owner_id", userId);
  if (error) return { ok: false, error: "listing_failed" };
  return { ok: true };
}
