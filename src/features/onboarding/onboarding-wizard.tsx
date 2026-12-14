"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { completeOnboardingAction, saveStepAction } from "./actions";
import {
  DEALBREAKERS,
  INTERESTS,
  PETS,
  SCHEDULES,
  SMOKING,
  SOCIAL_STYLES,
  STEP_KEYS,
  stepSchemas,
  ZONES,
  type StepKey,
} from "./schema";

type Values = Record<string, unknown>;

// Errores con mensaje traducido. Cualquier otro (p. ej. de Zod) se muestra como entrada inválida.
const KNOWN_ERRORS = [
  "budget_order",
  "date_invalid",
  "date_past",
  "interests_min",
  "invalid_input",
  "save_failed",
  "unauthorized",
  "invalid_step",
  "incomplete",
  "photo_invalid",
  "photo_type",
  "photo_size",
  "photo_upload_failed",
];

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export function OnboardingWizard({ initial }: { initial: Values }) {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const [values, setValues] = useState<Values>(initial);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Empieza en la primera pregunta sin respuesta válida (útil si el usuario vuelve).
  const firstPending = STEP_KEYS.findIndex(
    (step) => !stepSchemas[step].safeParse(values).success,
  );
  const [index, setIndex] = useState(
    firstPending === -1 ? STEP_KEYS.length - 1 : firstPending,
  );

  const step = STEP_KEYS[index];
  const isLast = index === STEP_KEYS.length - 1;

  function submit(stepValues: Values) {
    const parsed = stepSchemas[step].safeParse(stepValues);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "invalid_input");
      return;
    }
    setError(null);

    startTransition(async () => {
      const saved = await saveStepAction(step, parsed.data);
      if (!saved.ok) {
        setError(saved.error);
        return;
      }

      const merged = { ...values, ...parsed.data };
      setValues(merged);

      if (!isLast) {
        setIndex(index + 1);
        return;
      }
      const done = await completeOnboardingAction();
      if (!done.ok) {
        setError(done.error);
        return;
      }
      router.replace("/app");
    });
  }

  return (
    <div className="w-full max-w-xl">
      <div className="mb-8">
        <div className="text-muted-foreground mb-3 flex items-center justify-between text-sm">
          <span>
            {isLast
              ? t("lastStep")
              : t("progress", {
                  current: index + 1,
                  total: STEP_KEYS.length - 1,
                })}
          </span>
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex(index - 1)}
              className="hover:text-foreground"
            >
              {t("back")}
            </button>
          )}
        </div>
        <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
          <div
            className="from-primary to-accent h-full rounded-full bg-linear-to-r transition-all duration-500"
            style={{ width: `${((index + 1) / STEP_KEYS.length) * 100}%` }}
          />
        </div>
      </div>

      <div
        key={step}
        className="border-border bg-card/80 shadow-primary/10 animate-in fade-in slide-in-from-right-4 rounded-3xl border p-8 shadow-2xl backdrop-blur-xl duration-300"
      >
        <h1 className="text-2xl font-bold tracking-tight">
          {t(`questions.${step}.title`)}
        </h1>
        <p className="text-muted-foreground mt-2 mb-8 text-sm">
          {t(`questions.${step}.hint`)}
        </p>

        <StepBody
          step={step}
          initial={values}
          disabled={isPending}
          submitLabel={isLast ? t("finish") : t("next")}
          onSubmit={submit}
        />

        {error && (
          <p
            role="alert"
            className="border-destructive/40 bg-destructive/10 text-destructive mt-4 rounded-xl border px-4 py-3 text-sm"
          >
            {t(
              `errors.${KNOWN_ERRORS.includes(error) ? error : "invalid_input"}`,
            )}
          </p>
        )}
      </div>
    </div>
  );
}

/** Cada paso mantiene su respuesta local y la envía al pulsar "Siguiente". */
function StepBody({
  step,
  initial,
  disabled,
  submitLabel,
  onSubmit,
}: {
  step: StepKey;
  initial: Values;
  disabled: boolean;
  submitLabel: string;
  onSubmit: (values: Values) => void;
}) {
  const t = useTranslations("onboarding");
  const [draft, setDraft] = useState<Values>(() => ({
    // Valores por defecto para los controles que no se pueden dejar vacíos.
    tidiness: 3,
    interests: [],
    dealbreakers: [],
    ...initial,
  }));
  const set = (key: string, value: unknown) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const value = <K extends string>(key: K) => draft[key];

  const content: Record<StepKey, ReactNode> = {
    photo: (
      <PhotoField
        current={draft.photoPath as string | undefined}
        onUploaded={(path) => set("photoPath", path)}
      />
    ),
    budget: (
      <div className="grid grid-cols-2 gap-4">
        <NumberField
          label={t("labels.min")}
          value={value("budgetMin") as number | undefined}
          onChange={(v) => set("budgetMin", v)}
        />
        <NumberField
          label={t("labels.max")}
          value={value("budgetMax") as number | undefined}
          onChange={(v) => set("budgetMax", v)}
        />
      </div>
    ),
    zone: (
      <OptionGrid
        options={ZONES.map((z) => ({ key: z, label: t(`options.zone.${z}`) }))}
        selected={value("zone") as string | undefined}
        onSelect={(v) => set("zone", v)}
      />
    ),
    moveInDate: (
      <input
        type="date"
        aria-label={t("questions.moveInDate.title")}
        value={(value("moveInDate") as string | undefined) ?? ""}
        onChange={(e) => set("moveInDate", e.target.value)}
        className="border-input bg-background text-foreground focus:border-primary focus:ring-ring/40 h-12 w-full rounded-xl border px-4 outline-none focus:ring-3"
      />
    ),
    schedule: (
      <OptionGrid
        options={SCHEDULES.map((s) => ({
          key: s,
          label: t(`options.schedule.${s}`),
        }))}
        selected={value("schedule") as string | undefined}
        onSelect={(v) => set("schedule", v)}
      />
    ),
    tidiness: (
      <div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          aria-label={t("questions.tidiness.title")}
          value={(value("tidiness") as number | undefined) ?? 3}
          onChange={(e) => set("tidiness", Number(e.target.value))}
          className="accent-primary w-full"
        />
        <div className="text-muted-foreground mt-2 flex justify-between text-xs">
          <span>{t("options.tidiness.low")}</span>
          <span className="text-foreground font-semibold">
            {(value("tidiness") as number | undefined) ?? 3}
          </span>
          <span>{t("options.tidiness.high")}</span>
        </div>
      </div>
    ),
    smoking: (
      <OptionGrid
        options={SMOKING.map((s) => ({
          key: s,
          label: t(`options.smoking.${s}`),
        }))}
        selected={value("smoking") as string | undefined}
        onSelect={(v) => set("smoking", v)}
      />
    ),
    socialStyle: (
      <OptionGrid
        options={SOCIAL_STYLES.map((s) => ({
          key: s,
          label: t(`options.socialStyle.${s}`),
        }))}
        selected={value("socialStyle") as string | undefined}
        onSelect={(v) => set("socialStyle", v)}
      />
    ),
    pets: (
      <OptionGrid
        options={PETS.map((p) => ({ key: p, label: t(`options.pets.${p}`) }))}
        selected={value("pets") as string | undefined}
        onSelect={(v) => set("pets", v)}
      />
    ),
    interests: (
      <MultiGrid
        options={INTERESTS.map((i) => ({
          key: i,
          label: t(`options.interests.${i}`),
        }))}
        selected={(value("interests") as string[] | undefined) ?? []}
        max={10}
        onChange={(v) => set("interests", v)}
      />
    ),
    dealbreakers: (
      <MultiGrid
        options={DEALBREAKERS.map((d) => ({
          key: d,
          label: t(`options.dealbreakers.${d}`),
        }))}
        selected={(value("dealbreakers") as string[] | undefined) ?? []}
        max={5}
        onChange={(v) => set("dealbreakers", v)}
      />
    ),
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft);
      }}
      className="flex flex-col gap-8"
    >
      {content[step]}
      <Button
        type="submit"
        size="lg"
        disabled={disabled || (step === "photo" && !draft.photoPath)}
      >
        {disabled ? "…" : submitLabel}
      </Button>
    </form>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={100}
          max={1500}
          step={25}
          value={value ?? ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? undefined : Number(e.target.value))
          }
          className="border-input bg-background text-foreground focus:border-primary focus:ring-ring/40 h-12 w-full rounded-xl border px-4 outline-none focus:ring-3"
        />
        <span className="text-muted-foreground">€</span>
      </div>
    </label>
  );
}

function OptionGrid({
  options,
  selected,
  onSelect,
}: {
  options: { key: string; label: string }[];
  selected: string | undefined;
  onSelect: (key: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => (
        <Chip
          key={o.key}
          active={selected === o.key}
          onClick={() => onSelect(o.key)}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

function MultiGrid({
  options,
  selected,
  max,
  onChange,
}: {
  options: { key: string; label: string }[];
  selected: string[];
  max: number;
  onChange: (v: string[]) => void;
}) {
  const toggle = (key: string) => {
    if (selected.includes(key)) {
      onChange(selected.filter((k) => k !== key));
    } else if (selected.length < max) {
      onChange([...selected, key]);
    }
  };
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((o) => (
        <Chip
          key={o.key}
          active={selected.includes(o.key)}
          onClick={() => toggle(o.key)}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-xl border px-4 py-3 text-left text-sm transition-all",
        active
          ? "border-primary bg-primary/15 text-foreground shadow-primary/20 shadow-[0_0_20px]"
          : "border-border bg-background/40 text-muted-foreground hover:border-primary/50 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Foto obligatoria: se valida en el navegador y se sube al bucket privado del usuario. */
function PhotoField({
  current,
  onUploaded,
}: {
  current: string | undefined;
  onUploaded: (path: string) => void;
}) {
  const t = useTranslations("onboarding");
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!PHOTO_TYPES.includes(file.type)) {
      setError("photo_type");
      return;
    }
    if (file.size > PHOTO_MAX_BYTES) {
      setError("photo_size");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("no_user");

      const ext =
        file.type === "image/png"
          ? "png"
          : file.type === "image/webp"
            ? "webp"
            : "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      setPreview(URL.createObjectURL(file));
      onUploaded(path);
    } catch (err) {
      console.error("[onboarding:photo]", err);
      setError("photo_upload_failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="border-border bg-background/40 grid size-48 place-items-center overflow-hidden rounded-3xl border border-dashed">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
          <img
            src={preview}
            alt={t("photo.previewAlt")}
            className="size-full object-cover"
          />
        ) : (
          <span className="text-muted-foreground px-4 text-center text-sm">
            {current ? t("photo.uploaded") : t("photo.empty")}
          </span>
        )}
      </div>
      <label className="border-border hover:border-primary/50 cursor-pointer rounded-xl border px-5 py-3 text-sm transition-colors">
        {uploading ? t("photo.uploading") : t("photo.choose")}
        <input
          type="file"
          accept={PHOTO_TYPES.join(",")}
          disabled={uploading}
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>
      <p className="text-muted-foreground text-center text-xs">
        {t("photo.rules")}
      </p>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
