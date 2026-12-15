import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { MIN_SCORE_OPTIONS, ZONE_OPTIONS } from "../filter-options";

// Formulario GET: los filtros viven en la URL y se pueden compartir.
export function FeedFilters({
  zone,
  minScore,
}: {
  zone?: string;
  minScore: number;
}) {
  const t = useTranslations("filters");
  const tZones = useTranslations("onboarding.options.zone");

  return (
    <form
      method="get"
      className="border-border bg-card/80 flex w-full flex-wrap items-end gap-3 rounded-2xl border p-4"
    >
      <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs">
        <span className="text-muted-foreground">{t("zone")}</span>
        <select
          name="zone"
          defaultValue={zone ?? ""}
          className="border-input bg-background focus:border-primary h-10 rounded-xl border px-3 text-sm outline-none"
        >
          <option value="">{t("anyZone")}</option>
          {ZONE_OPTIONS.map((z) => (
            <option key={z} value={z}>
              {tZones(z)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs">
        <span className="text-muted-foreground">{t("minScore")}</span>
        <select
          name="minScore"
          defaultValue={String(minScore)}
          className="border-input bg-background focus:border-primary h-10 rounded-xl border px-3 text-sm outline-none"
        >
          {MIN_SCORE_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === 0 ? t("anyScore") : t("scoreOption", { score: s })}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" size="sm" className="h-10 rounded-full px-5">
        {t("apply")}
      </Button>
    </form>
  );
}
