"use server";

import { createClient } from "@/lib/supabase/server";
import {
  fromColumns,
  STEP_KEYS,
  stepSchemas,
  toColumns,
  type StepKey,
} from "./schema";

type ActionResult = { ok: true } | { ok: false; error: string };

/** Guarda las respuestas de un paso al avanzar, para no perderlas si se cierra la app. */
export async function saveStepAction(
  step: StepKey,
  values: unknown,
): Promise<ActionResult> {
  const schema = stepSchemas[step];
  if (!schema) return { ok: false, error: "invalid_step" };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "invalid_input",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  // La foto debe estar dentro de la carpeta del propio usuario.
  if (
    step === "photo" &&
    !String((parsed.data as { photoPath: string }).photoPath).startsWith(
      `${user.id}/`,
    )
  ) {
    return { ok: false, error: "photo_invalid" };
  }

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      ...toColumns(parsed.data),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    console.error("[onboarding:save]", {
      step,
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "save_failed" };
  }
  return { ok: true };
}

/** Marca el onboarding como completado si todas las respuestas son válidas. */
export async function completeOnboardingAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const { data: row, error: readError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !row) return { ok: false, error: "save_failed" };

  const values = fromColumns(row as Record<string, unknown>);
  const missing = STEP_KEYS.find(
    (step) => !stepSchemas[step].safeParse(values).success,
  );
  if (missing) return { ok: false, error: "incomplete" };

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) {
    console.error("[onboarding:complete]", {
      code: error.code,
      message: error.message,
    });
    return { ok: false, error: "save_failed" };
  }

  return { ok: true };
}
