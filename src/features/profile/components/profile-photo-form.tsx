"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PhotoField } from "@/components/photo-field";
import { updatePhotoAction } from "../actions";

export function ProfilePhotoForm({
  currentUrl,
}: {
  currentUrl: string | null;
}) {
  const t = useTranslations("profile");
  const tErrors = useTranslations("onboarding.errors");
  const [status, setStatus] = useState<"idle" | "saved" | string>("idle");

  async function handleUploaded(path: string) {
    setStatus("idle");
    const result = await updatePhotoAction(path);
    setStatus(result.ok ? "saved" : result.error);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <PhotoField
        current={currentUrl ?? undefined}
        initialPreview={currentUrl}
        onUploaded={handleUploaded}
      />
      {status === "saved" && (
        <p role="status" className="text-like text-sm">
          {t("photoSaved")}
        </p>
      )}
      {status !== "idle" && status !== "saved" && (
        <p role="alert" className="text-destructive text-sm">
          {tErrors(status as "save_failed")}
        </p>
      )}
    </div>
  );
}
