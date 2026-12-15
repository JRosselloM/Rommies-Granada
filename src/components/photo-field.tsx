"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Foto de perfil: se valida en el navegador y se sube al bucket privado del usuario. */
export function PhotoField({
  current,
  initialPreview = null,
  onUploaded,
}: {
  current: string | undefined;
  initialPreview?: string | null;
  onUploaded: (path: string) => void | Promise<void>;
}) {
  const t = useTranslations("onboarding");
  const [preview, setPreview] = useState<string | null>(initialPreview);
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
