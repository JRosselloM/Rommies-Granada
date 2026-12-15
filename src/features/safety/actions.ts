"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const REASONS = ["photo", "fake", "harassment", "other"] as const;

const reportSchema = z.object({
  targetId: z.uuid(),
  reason: z.enum(REASONS),
  details: z.string().trim().max(500).optional(),
  alsoBlock: z.boolean(),
});

type Result = { ok: true } | { ok: false; error: string };

async function getUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Reporta a una persona. Si `alsoBlock` es true, además la bloquea. */
export async function reportUserAction(input: unknown): Promise<Result> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "safety_invalid" };

  const { supabase, userId } = await getUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  if (userId === parsed.data.targetId)
    return { ok: false, error: "safety_invalid" };

  // Un reporte por persona: si ya existe, no se duplica.
  const { error: reportError } = await supabase.from("reports").upsert(
    {
      reporter_id: userId,
      reported_id: parsed.data.targetId,
      reason: parsed.data.reason,
      details: parsed.data.details || null,
    },
    { onConflict: "reporter_id,reported_id", ignoreDuplicates: true },
  );
  if (reportError) {
    console.error("[safety:report]", {
      code: reportError.code,
      message: reportError.message,
    });
    return { ok: false, error: "safety_failed" };
  }

  if (parsed.data.alsoBlock) {
    return blockFor(supabase, userId, parsed.data.targetId);
  }
  return { ok: true };
}

/** Bloquea a una persona en ambos sentidos. */
export async function blockUserAction(targetId: string): Promise<Result> {
  const parsed = z.uuid().safeParse(targetId);
  if (!parsed.success) return { ok: false, error: "safety_invalid" };

  const { supabase, userId } = await getUserId();
  if (!userId) return { ok: false, error: "unauthorized" };
  if (userId === parsed.data) return { ok: false, error: "safety_invalid" };

  return blockFor(supabase, userId, parsed.data);
}

/** Quita un bloqueo. La persona vuelve a poder aparecer en el feed. */
export async function unblockUserAction(targetId: string): Promise<Result> {
  const parsed = z.uuid().safeParse(targetId);
  if (!parsed.success) return { ok: false, error: "safety_invalid" };

  const { supabase, userId } = await getUserId();
  if (!userId) return { ok: false, error: "unauthorized" };

  const { error } = await supabase
    .from("blocks")
    .delete()
    .eq("blocker_id", userId)
    .eq("blocked_id", parsed.data);
  if (error) {
    console.error("[safety:unblock]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "safety_failed" };
  }
  return { ok: true };
}

async function blockFor(
  supabase: Awaited<ReturnType<typeof createClient>>,
  blockerId: string,
  blockedId: string,
): Promise<Result> {
  const { error } = await supabase
    .from("blocks")
    .upsert(
      { blocker_id: blockerId, blocked_id: blockedId },
      { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
    );
  if (error) {
    console.error("[safety:block]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "safety_failed" };
  }
  return { ok: true };
}
