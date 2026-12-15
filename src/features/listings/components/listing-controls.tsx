"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { deleteListingAction, setListingStatusAction } from "../actions";

/** Publicar/pausar y borrar un piso existente. */
export function ListingControls({
  listingId,
  status,
}: {
  listingId: string;
  status: string;
}) {
  const t = useTranslations("listing");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    setError(null);
    const next = status === "published" ? "paused" : "published";
    startTransition(async () => {
      const res = await setListingStatusAction(listingId, next);
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  }

  function remove() {
    if (!window.confirm(t("confirmDelete"))) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteListingAction(listingId);
      if (!res.ok) return setError(res.error);
      router.push("/owner");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {status === "published" ? (
          <Button
            variant="outline"
            className="rounded-full"
            disabled={isPending}
            onClick={toggle}
          >
            {t("buttons.pause")}
          </Button>
        ) : (
          <Button
            className="rounded-full"
            disabled={isPending}
            onClick={toggle}
          >
            {t("buttons.reactivate")}
          </Button>
        )}
        <Button
          variant="destructive"
          className="rounded-full"
          disabled={isPending}
          onClick={remove}
        >
          {t("buttons.delete")}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
