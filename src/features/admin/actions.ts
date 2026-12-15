"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const idSchema = z.uuid();

async function requireAdmin() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  return { supabase, allowed: isAdmin === true };
}

/** Retira la foto de una persona: borra el archivo y deja el perfil sin foto. */
export async function removePhotoAction(reportedId: string): Promise<Result> {
  const parsed = idSchema.safeParse(reportedId);
  if (!parsed.success) return { ok: false, error: "admin_invalid" };

  const { supabase, allowed } = await requireAdmin();
  if (!allowed) return { ok: false, error: "forbidden" };

  const { data: profile, error: readError } = await supabase
    .from("profiles")
    .select("photo_path")
    .eq("id", parsed.data)
    .maybeSingle();
  if (readError) return { ok: false, error: "admin_failed" };

  if (profile?.photo_path) {
    const { error: removeError } = await supabase.storage
      .from("profile-photos")
      .remove([profile.photo_path as string]);
    if (removeError) {
      console.error("[admin:remove-photo]", { message: removeError.message });
      return { ok: false, error: "admin_failed" };
    }
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ photo_path: null, updated_at: new Date().toISOString() })
    .eq("id", parsed.data);
  if (updateError) return { ok: false, error: "admin_failed" };

  // Los reportes de esa persona quedan resueltos con la retirada de la foto.
  await supabase
    .from("reports")
    .update({ status: "actioned" })
    .eq("reported_id", parsed.data)
    .eq("status", "open");

  return { ok: true };
}

/** Descarta los reportes abiertos contra una persona, sin tocar su foto. */
export async function dismissReportsAction(
  reportedId: string,
): Promise<Result> {
  const parsed = idSchema.safeParse(reportedId);
  if (!parsed.success) return { ok: false, error: "admin_invalid" };

  const { supabase, allowed } = await requireAdmin();
  if (!allowed) return { ok: false, error: "forbidden" };

  const { error } = await supabase
    .from("reports")
    .update({ status: "dismissed" })
    .eq("reported_id", parsed.data)
    .eq("status", "open");
  if (error) return { ok: false, error: "admin_failed" };
  return { ok: true };
}
