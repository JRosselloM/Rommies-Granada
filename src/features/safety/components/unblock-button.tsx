"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { unblockUserAction } from "../actions";

export function UnblockButton({ targetId }: { targetId: string }) {
  const t = useTranslations("safety");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant="outline"
        className="rounded-full"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const result = await unblockUserAction(targetId);
            if (!result.ok) return setError(result.error);
            router.refresh();
          })
        }
      >
        {t("unblock")}
      </Button>
      {error && (
        <p role="alert" className="text-destructive text-xs">
          {t(`errors.${error}`)}
        </p>
      )}
    </div>
  );
}
