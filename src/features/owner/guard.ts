import "server-only";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";

/** Deja pasar solo a propietarios. Estudiantes van a su zona; sin sesión, al login. */
export async function requireOwner(locale: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  const { data: isOwner } = await supabase.rpc("is_owner");
  if (isOwner !== true) redirect({ href: "/app", locale });
  return user!;
}
