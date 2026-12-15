"use server";

import { createClient } from "@/lib/supabase/server";

type ActionResult = { ok: true } | { ok: false; error: string };

/** Cambia la foto de perfil. La ruta debe estar dentro de la carpeta del usuario. */
export async function updatePhotoAction(
  photoPath: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  if (!photoPath.startsWith(`${user.id}/`) || photoPath.length > 200) {
    return { ok: false, error: "photo_invalid" };
  }

  // Leemos la foto anterior para borrarla después y no dejar archivos huérfanos.
  const { data: current } = await supabase
    .from("profiles")
    .select("photo_path")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({ photo_path: photoPath, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) {
    console.error("[profile:photo]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "save_failed" };
  }

  if (current?.photo_path && current.photo_path !== photoPath) {
    await supabase.storage.from("profile-photos").remove([current.photo_path]);
  }
  return { ok: true };
}
