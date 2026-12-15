"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { dismissReportsAction, removePhotoAction } from "../actions";
import type { ReportGroup } from "../queries";

export function ReviewCard({ group }: { group: ReportGroup }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(
    action: () => Promise<{ ok: true } | { ok: false; error: string }>,
  ) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  return (
    <article className="border-border bg-card/80 flex gap-4 rounded-3xl border p-5">
      {group.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de Supabase
        <img
          src={group.photoUrl}
          alt={t("photoAlt")}
          className="size-28 shrink-0 rounded-2xl object-cover"
        />
      ) : (
        <div className="bg-muted text-muted-foreground grid size-28 shrink-0 place-items-center rounded-2xl text-center text-xs">
          {t("noPhoto")}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <p className="font-display text-lg font-bold">
            {group.fullName || t("unnamed")}
          </p>
          <p className="text-muted-foreground text-xs">
            {group.zone ? t("zone", { zone: group.zone }) : null}
            {" · "}
            {t("reportCount", { count: group.reports.length })}
          </p>
        </div>

        <ul className="flex flex-col gap-2 text-sm">
          {group.reports.map((r, i) => (
            <li key={i} className="border-border rounded-xl border px-3 py-2">
              <span className="font-semibold">{t(`reasons.${r.reason}`)}</span>
              <span className="text-muted-foreground">
                {" "}
                · {new Date(r.createdAt).toLocaleDateString("es-ES")}
              </span>
              {r.details && (
                <p className="text-muted-foreground mt-1 break-words">
                  “{r.details}”
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="destructive"
            className="rounded-full"
            disabled={isPending || !group.photoPath}
            onClick={() => {
              if (window.confirm(t("confirmRemove")))
                run(() => removePhotoAction(group.reportedId));
            }}
          >
            {t("removePhoto")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            disabled={isPending}
            onClick={() => run(() => dismissReportsAction(group.reportedId))}
          >
            {t("dismiss")}
          </Button>
        </div>

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {t(`errors.${error}`)}
          </p>
        )}
      </div>
    </article>
  );
}
