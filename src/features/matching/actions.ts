"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const swipeSchema = z.object({
  targetId: z.uuid(),
  direction: z.enum(["like", "pass"]),
});

type SwipeResult = { ok: true; match: boolean } | { ok: false; error: string };

/** Guarda un like o un pass. Devuelve si la acción ha creado un match. */
export async function swipeAction(
  targetId: string,
  direction: "like" | "pass",
): Promise<SwipeResult> {
  const parsed = swipeSchema.safeParse({ targetId, direction });
  if (!parsed.success) return { ok: false, error: "swipe_invalid" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };
  if (user.id === parsed.data.targetId)
    return { ok: false, error: "swipe_invalid" };

  const { error } = await supabase.from("swipes").upsert(
    {
      from_id: user.id,
      to_id: parsed.data.targetId,
      direction: parsed.data.direction,
    },
    { onConflict: "from_id,to_id" },
  );
  if (error) {
    console.error("[matching:swipe]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "swipe_failed" };
  }

  if (parsed.data.direction !== "like") return { ok: true, match: false };

  // El trigger crea el match; aquí solo comprobamos si existe para avisar al usuario.
  const low = [user.id, parsed.data.targetId].sort()[0];
  const high = low === user.id ? parsed.data.targetId : user.id;
  const { data: match } = await supabase
    .from("matches")
    .select("user_low")
    .eq("user_low", low)
    .eq("user_high", high)
    .maybeSingle();

  return { ok: true, match: Boolean(match) };
}
