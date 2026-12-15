import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/features/owner/guard";
import { getOwnListings } from "@/features/listings/queries";
import type { Locale } from "@/i18n/routing";

export default function OwnerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <OwnerContent params={params} />
    </Suspense>
  );
}

async function OwnerContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireOwner(locale);
  const t = await getTranslations("owner");
  const listings = await getOwnListings();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-black">{t("title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("subtitle")}</p>
        </div>
        <Button
          className="rounded-full"
          nativeButton={false}
          render={<Link href="/owner/listings/new" />}
        >
          {t("newListing")}
        </Button>
      </div>

      {listings.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {listings.map((l) => (
            <li key={l.id}>
              <Link
                href={`/owner/listings/${l.id}`}
                className="border-border bg-card/80 hover:border-primary/50 flex items-center justify-between gap-4 rounded-2xl border p-5 transition-colors"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {l.title || t("untitled")}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {l.monthlyPrice ? `${l.monthlyPrice} €/mes` : t("noPrice")}
                  </p>
                </div>
                <span className="bg-muted shrink-0 rounded-full px-3 py-1 text-xs">
                  {t(`status.${l.status}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
