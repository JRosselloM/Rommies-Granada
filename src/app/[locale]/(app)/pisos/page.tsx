import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPublishedListings } from "@/features/listings/queries";
import type { Locale } from "@/i18n/routing";

export default function PisosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <PisosContent params={params} />
    </Suspense>
  );
}

async function PisosContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("pisos");
  const tZones = await getTranslations("onboarding.options.zone");
  const listings = await getPublishedListings();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-2xl font-black">{t("title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("subtitle")}</p>
      </div>

      {listings.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">{t("empty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {listings.map((l) => (
            <li key={l.id}>
              <Link
                href={`/pisos/${l.id}`}
                className="border-border bg-card/80 hover:border-primary/50 flex flex-col overflow-hidden rounded-3xl border transition-colors"
              >
                {l.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de Supabase
                  <img
                    src={l.photoUrl}
                    alt=""
                    className="aspect-video w-full object-cover"
                  />
                ) : (
                  <div className="bg-muted aspect-video w-full" />
                )}
                <div className="flex flex-col gap-1 p-4">
                  <p className="font-display text-lg font-bold">{l.title}</p>
                  <p className="text-muted-foreground text-sm">
                    {l.zone ? tZones(l.zone) : ""} ·{" "}
                    {t("price", { price: l.monthlyPrice })}
                  </p>
                  <p className="text-xs">
                    {t("roomsFree", { count: l.roomsAvailable })}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
