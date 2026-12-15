import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireOwner } from "@/features/owner/guard";
import { getListingDetail } from "@/features/listings/queries";
import { ListingWizard } from "@/features/listings/components/listing-wizard";
import { ListingControls } from "@/features/listings/components/listing-controls";
import type { Locale } from "@/i18n/routing";

export default function EditListingPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <EditListingContent params={params} />
    </Suspense>
  );
}

async function EditListingContent({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  await requireOwner(locale);
  const t = await getTranslations("owner");

  const listing = await getListingDetail(id);
  if (!listing) notFound();

  return (
    <main className="mx-auto flex w-full flex-1 flex-col items-center gap-6 px-6 py-10">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <h1 className="font-display text-2xl font-black">{t("editListing")}</h1>
        <ListingControls listingId={listing.id} status={listing.status} />
      </div>
      <ListingWizard
        listingId={listing.id}
        initial={listing.values}
        initialPhotos={listing.photos}
      />
    </main>
  );
}
