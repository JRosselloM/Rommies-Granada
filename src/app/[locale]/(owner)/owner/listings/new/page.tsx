import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireOwner } from "@/features/owner/guard";
import { EMPTY_LISTING } from "@/features/listings/schema";
import { ListingWizard } from "@/features/listings/components/listing-wizard";
import type { Locale } from "@/i18n/routing";

export default function NewListingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <NewListingContent params={params} />
    </Suspense>
  );
}

async function NewListingContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await requireOwner(locale);
  const t = await getTranslations("owner");

  return (
    <main className="mx-auto flex w-full flex-1 flex-col items-center gap-6 px-6 py-10">
      <h1 className="font-display text-2xl font-black">{t("newListing")}</h1>
      <ListingWizard
        listingId={null}
        initial={EMPTY_LISTING}
        initialPhotos={[]}
      />
    </main>
  );
}
