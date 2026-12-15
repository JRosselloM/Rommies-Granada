"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import {
  addListingPhotoAction,
  removeListingPhotoAction,
  saveListingStepAction,
  setListingStatusAction,
} from "../actions";
import {
  COMMON_AREAS,
  MAX_LISTING_PHOTOS,
  STEP_KEYS,
  ZONES,
  type ListingValues,
  type StepKey,
} from "../schema";

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "listing-photos";

type Photo = { id: string; url: string | null };

const inputClass =
  "border-input bg-background focus:border-primary focus:ring-ring/40 h-11 w-full rounded-xl border px-4 text-sm outline-none transition-colors focus:ring-3";

export function ListingWizard({
  listingId: initialId,
  initial,
  initialPhotos,
}: {
  listingId: string | null;
  initial: ListingValues;
  initialPhotos: Photo[];
}) {
  const t = useTranslations("listing");
  const tZones = useTranslations("onboarding.options.zone");
  const router = useRouter();

  const [listingId, setListingId] = useState<string | null>(initialId);
  const [values, setValues] = useState<ListingValues>(initial);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<{ key: string; missing?: StepKey } | null>(
    null,
  );
  const [uploading, setUploading] = useState(false);
  const [isPending, startTransition] = useTransition();

  const step = STEP_KEYS[index];

  function set<K extends keyof ListingValues>(key: K, value: ListingValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function errorText() {
    if (!error) return null;
    if (error.key === "listing_incomplete" && error.missing) {
      return t("errors.listing_incomplete", {
        step: t(`steps.${error.missing}`),
      });
    }
    return t(`errors.${error.key}`);
  }

  function goNext() {
    setError(null);
    startTransition(async () => {
      const res = await saveListingStepAction(listingId, step, values);
      if (!res.ok) return setError({ key: res.error });
      if (res.id) setListingId(res.id);
      setIndex((i) => Math.min(i + 1, STEP_KEYS.length - 1));
    });
  }

  function publish() {
    if (!listingId) return;
    setError(null);
    startTransition(async () => {
      const res = await setListingStatusAction(listingId, "published");
      if (!res.ok) {
        setError({ key: res.error, missing: res.missing });
        if (res.missing) setIndex(STEP_KEYS.indexOf(res.missing));
        return;
      }
      router.push("/owner");
      router.refresh();
    });
  }

  async function uploadPhotos(files: FileList | null) {
    if (!files || !listingId) return;
    const list = Array.from(files).slice(0, MAX_LISTING_PHOTOS - photos.length);
    for (const file of list) {
      if (!PHOTO_TYPES.includes(file.type))
        return setError({ key: "photo_type" });
      if (file.size > PHOTO_MAX_BYTES) return setError({ key: "photo_size" });
    }
    setError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("no_user");

      for (const file of list) {
        const ext =
          file.type === "image/png"
            ? "png"
            : file.type === "image/webp"
              ? "webp"
              : "jpg";
        const path = `${user.id}/${listingId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;

        const res = await addListingPhotoAction(listingId, path);
        if (!res.ok) {
          await supabase.storage.from(BUCKET).remove([path]);
          setError({ key: res.error });
          return;
        }
        setPhotos((p) => [
          ...p,
          { id: res.id!, url: URL.createObjectURL(file) },
        ]);
      }
    } catch (err) {
      console.error("[listings:upload]", err);
      setError({ key: "photo_upload_failed" });
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await removeListingPhotoAction(id);
      if (!res.ok) return setError({ key: res.error });
      setPhotos((p) => p.filter((x) => x.id !== id));
    });
  }

  const isLast = index === STEP_KEYS.length - 1;

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <ol
        className="flex flex-wrap gap-2 text-xs"
        aria-label={t("progressLabel")}
      >
        {STEP_KEYS.map((key, i) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-current={i === index ? "step" : undefined}
              className={
                "rounded-full border px-3 py-1.5 transition-colors " +
                (i === index
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:text-foreground")
              }
            >
              {i + 1}. {t(`steps.${key}`)}
            </button>
          </li>
        ))}
      </ol>

      <div className="border-border bg-card/80 flex flex-col gap-5 rounded-3xl border p-6">
        <h2 className="font-display text-xl font-bold">{t(`steps.${step}`)}</h2>

        {step === "location" && (
          <>
            <Field label={t("fields.title")} hint={t("fields.titleHint")}>
              <input
                className={inputClass}
                value={values.title}
                maxLength={80}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label={t("fields.zone")}>
              <select
                className={inputClass}
                value={values.zone}
                onChange={(e) =>
                  set("zone", e.target.value as ListingValues["zone"])
                }
              >
                <option value="">{t("fields.chooseZone")}</option>
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {tZones(z)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("fields.address")} hint={t("fields.addressHint")}>
              <input
                className={inputClass}
                value={values.address}
                maxLength={200}
                onChange={(e) => set("address", e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("fields.monthlyPrice")}>
                <input
                  type="number"
                  min={50}
                  max={3000}
                  className={inputClass}
                  value={values.monthlyPrice}
                  onChange={(e) =>
                    set(
                      "monthlyPrice",
                      e.target.value === "" ? "" : Number(e.target.value),
                    )
                  }
                />
              </Field>
              <Field label={t("fields.depositMonths")}>
                <select
                  className={inputClass}
                  value={values.depositMonths}
                  onChange={(e) => set("depositMonths", Number(e.target.value))}
                >
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {t(`deposit.${n}`)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Check
              checked={values.billsIncluded}
              onChange={(v) => set("billsIncluded", v)}
              label={t("fields.billsIncluded")}
            />
          </>
        )}

        {step === "rooms" && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("fields.roomsTotal")}>
                <NumberInput
                  value={values.roomsTotal}
                  min={1}
                  max={12}
                  onChange={(v) => set("roomsTotal", v)}
                />
              </Field>
              <Field
                label={t("fields.roomsAvailable")}
                hint={t("fields.roomsAvailableHint")}
              >
                <NumberInput
                  value={values.roomsAvailable}
                  min={1}
                  max={12}
                  onChange={(v) => set("roomsAvailable", v)}
                />
              </Field>
            </div>
            <Field label={t("fields.bathrooms")}>
              <NumberInput
                value={values.bathrooms}
                min={1}
                max={6}
                onChange={(v) => set("bathrooms", v)}
              />
            </Field>
          </>
        )}

        {step === "common" && (
          <>
            <fieldset className="flex flex-col gap-3">
              <legend className="text-muted-foreground mb-2 text-sm">
                {t("fields.commonAreas")}
              </legend>
              {COMMON_AREAS.map((area) => (
                <Check
                  key={area}
                  label={t(`areas.${area}`)}
                  checked={values.commonAreas.includes(area)}
                  onChange={(on) =>
                    set(
                      "commonAreas",
                      on
                        ? [...values.commonAreas, area]
                        : values.commonAreas.filter((a) => a !== area),
                    )
                  }
                />
              ))}
            </fieldset>
            <Check
              checked={values.furnished}
              onChange={(v) => set("furnished", v)}
              label={t("fields.furnished")}
            />
          </>
        )}

        {step === "conditions" && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("fields.availableFrom")}>
                <input
                  type="date"
                  className={inputClass}
                  value={values.availableFrom}
                  onChange={(e) => set("availableFrom", e.target.value)}
                />
              </Field>
              <Field label={t("fields.minStayMonths")}>
                <NumberInput
                  value={values.minStayMonths}
                  min={1}
                  max={24}
                  onChange={(v) => set("minStayMonths", v)}
                />
              </Field>
            </div>
            <Check
              checked={values.smokingAllowed}
              onChange={(v) => set("smokingAllowed", v)}
              label={t("fields.smokingAllowed")}
            />
            <Check
              checked={values.petsAllowed}
              onChange={(v) => set("petsAllowed", v)}
              label={t("fields.petsAllowed")}
            />
            <Field
              label={t("fields.description")}
              hint={t("fields.descriptionHint")}
            >
              <textarea
                rows={4}
                maxLength={1000}
                className={inputClass + " h-auto py-3"}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
          </>
        )}

        {step === "photos" && (
          <div className="flex flex-col gap-4">
            <p className="text-muted-foreground text-sm">
              {t("fields.photosHint", { max: MAX_LISTING_PHOTOS })}
            </p>
            {!listingId ? (
              <p className="text-muted-foreground text-sm">
                {t("photosNeedSave")}
              </p>
            ) : (
              <>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading || photos.length >= MAX_LISTING_PHOTOS}
                  onChange={(e) => uploadPhotos(e.target.files)}
                  className="text-muted-foreground file:bg-muted file:text-foreground text-sm file:mr-3 file:rounded-full file:border-0 file:px-4 file:py-2"
                />
                {uploading && (
                  <p className="text-muted-foreground text-sm">
                    {t("uploading")}
                  </p>
                )}
                <ul className="grid grid-cols-3 gap-3">
                  {photos.map((p) => (
                    <li key={p.id} className="relative">
                      {p.url ? (
                        // eslint-disable-next-line @next/next/no-img-element -- enlace firmado o vista previa local
                        <img
                          src={p.url}
                          alt={t("photoAlt")}
                          className="aspect-square w-full rounded-xl object-cover"
                        />
                      ) : (
                        <div className="bg-muted aspect-square w-full rounded-xl" />
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(p.id)}
                        disabled={isPending}
                        className="bg-background/80 absolute top-1 right-1 rounded-full px-2 py-0.5 text-xs"
                      >
                        {t("buttons.remove")}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground text-xs">
                  {t("photoCount", {
                    count: photos.length,
                    max: MAX_LISTING_PHOTOS,
                  })}
                </p>
              </>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {errorText()}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={index === 0 || isPending}
            onClick={() => setIndex((i) => Math.max(i - 1, 0))}
          >
            {t("buttons.back")}
          </Button>

          {!isLast && (
            <Button
              type="button"
              className="rounded-full px-6"
              disabled={isPending}
              onClick={goNext}
            >
              {isPending ? t("buttons.saving") : t("buttons.next")}
            </Button>
          )}

          {isLast && (
            <Button
              type="button"
              className="rounded-full px-6"
              disabled={isPending || uploading || !listingId}
              onClick={publish}
            >
              {isPending ? t("buttons.saving") : t("buttons.publish")}
            </Button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push("/owner")}
        className="text-muted-foreground hover:text-foreground self-center text-sm"
      >
        {t("buttons.saveDraft")}
      </button>
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
    </label>
  );
}

function NumberInput({
  value,
  min,
  max,
  onChange,
}: {
  value: number | "";
  min: number;
  max: number;
  onChange: (v: number | "") => void;
}) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      className={inputClass}
      value={value}
      onChange={(e) =>
        onChange(e.target.value === "" ? "" : Number(e.target.value))
      }
    />
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-primary size-4"
      />
      {label}
    </label>
  );
}
