"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { blockUserAction, reportUserAction } from "../actions";

type Reason = "photo" | "fake" | "harassment" | "other";
const REASONS: Reason[] = ["photo", "fake", "harassment", "other"];

/**
 * Menú de seguridad de un perfil: reportar o bloquear.
 * `onRemoved` se llama cuando el perfil deja de estar visible (bloqueado o reportado con bloqueo).
 */
export function SafetyMenu({
  targetId,
  targetName,
  onRemoved,
}: {
  targetId: string;
  targetName: string;
  onRemoved: () => void;
}) {
  const t = useTranslations("safety");
  const [open, setOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function block() {
    setOpen(false);
    startTransition(async () => {
      const result = await blockUserAction(targetId);
      if (!result.ok) return setError(result.error);
      onRemoved();
    });
  }

  return (
    <div
      className="relative"
      // Evita que un toque en el menú arrastre la carta de la que forma parte.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={t("menuLabel", { name: targetName })}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        disabled={isPending}
        className="grid size-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60"
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="menu"
            className="border-border bg-card absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setReportOpen(true);
              }}
              className="hover:bg-muted block w-full px-4 py-3 text-left text-sm"
            >
              {t("report")}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={block}
              className="hover:bg-muted text-destructive block w-full px-4 py-3 text-left text-sm"
            >
              {t("block")}
            </button>
          </div>
        </>
      )}

      {error && (
        <p
          role="alert"
          className="text-destructive absolute right-0 mt-2 w-56 text-xs"
        >
          {t(`errors.${error}`)}
        </p>
      )}

      {reportOpen &&
        createPortal(
          <ReportDialog
            targetId={targetId}
            targetName={targetName}
            onClose={() => setReportOpen(false)}
            onDone={(removed) => {
              setReportOpen(false);
              if (removed) onRemoved();
            }}
          />,
          document.body,
        )}
    </div>
  );
}

function ReportDialog({
  targetId,
  targetName,
  onClose,
  onDone,
}: {
  targetId: string;
  targetName: string;
  onClose: () => void;
  onDone: (removed: boolean) => void;
}) {
  const t = useTranslations("safety");
  const [reason, setReason] = useState<Reason>("photo");
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await reportUserAction({
        targetId,
        reason,
        details,
        alsoBlock,
      });
      if (!result.ok) return setError(result.error);
      onDone(alsoBlock);
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
      className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-6 backdrop-blur-sm"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <form
        onSubmit={submit}
        className="border-border bg-card animate-in zoom-in-95 fade-in flex w-full max-w-md flex-col gap-5 rounded-3xl border p-6 shadow-2xl"
      >
        <div>
          <h2 id="report-title" className="font-display text-xl font-bold">
            {t("reportTitle", { name: targetName })}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("reportHint")}
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            {t("reasonLabel")}
          </legend>
          {REASONS.map((r) => (
            <label
              key={r}
              className="border-border hover:border-primary/50 has-[:checked]:border-primary flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm"
            >
              <input
                type="radio"
                name="reason"
                value={r}
                checked={reason === r}
                onChange={() => setReason(r)}
                className="accent-primary"
              />
              {t(`reasons.${r}`)}
            </label>
          ))}
        </fieldset>

        <label className="flex flex-col gap-2 text-sm">
          <span className="text-muted-foreground">{t("detailsLabel")}</span>
          <textarea
            value={details}
            maxLength={500}
            rows={3}
            onChange={(e) => setDetails(e.target.value)}
            className="border-input bg-background focus:border-primary focus:ring-ring/40 rounded-xl border px-4 py-3 outline-none focus:ring-3"
          />
        </label>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={alsoBlock}
            onChange={(e) => setAlsoBlock(e.target.checked)}
            className="accent-primary size-4"
          />
          {t("alsoBlock")}
        </label>

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {t(`errors.${error}`)}
          </p>
        )}

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-full"
            onClick={onClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            className="flex-1 rounded-full"
            disabled={isPending}
          >
            {isPending ? "…" : t("submit")}
          </Button>
        </div>
      </form>
    </div>
  );
}
