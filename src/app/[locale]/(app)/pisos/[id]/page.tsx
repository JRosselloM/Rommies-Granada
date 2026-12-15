import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getListingDetail } from "@/features/listings/queries";
import { COMMON_AREAS } from "@/features/listings/schema";
import type { Locale } from "@/i18n/routing";

export default function PisoPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <PisoContent params={params} />
    </Suspense>
  );
}

async function PisoContent({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("pisos");
  const tZones = await getTranslations("onboarding.options.zone");
  const tAreas = await getTranslations("listing.areas");
  const tDeposit = await getTranslations("listing.deposit");

  const listing = await getListingDetail(id);
  if (!listing || listing.status !== "published") notFound();
  const v = listing.values;

  const facts: [string, string][] = [
    [t("facts.price"), t("price", { price: v.monthlyPrice })],
    [t("facts.deposit"), tDeposit(String(v.depositMonths) as "0")],
    [t("facts.bills"), v.billsIncluded ? t("yes") : t("no")],
    [t("facts.rooms"), t("roomsFree", { count: v.roomsAvailable })],
    [t("facts.roomsTotal"), String(v.roomsTotal)],
    [t("facts.bathrooms"), String(v.bathrooms)],
    [t("facts.furnished"), v.furnished ? t("yes") : t("no")],
    [t("facts.availableFrom"), v.availableFrom],
    [t("facts.minStay"), t("minStay", { count: v.minStayMonths })],
    [t("facts.smoking"), v.smokingAllowed ? t("yes") : t("no")],
    [t("facts.pets"), v.petsAllowed ? t("yes") : t("no")],
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <Link
        href="/pisos"
        className="text-muted-foreground hover:text-foreground text-sm"
      >
        ← {t("back")}
      </Link>

      <div>
        <h1 className="font-display text-2xl font-black">{v.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {v.zone ? tZones(v.zone) : ""}
        </p>
      </div>

      {listing.photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {listing.photos.map((p) => (
            <li key={p.id}>
              {p.url ? (
                // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de Supabase
                <img
                  src={p.url}
                  alt={v.title}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <section className="border-border bg-card/80 grid grid-cols-2 gap-4 rounded-3xl border p-6 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="font-semibold">{value}</p>
          </div>
        ))}
      </section>

      {v.commonAreas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("commonAreas")}</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {COMMON_AREAS.filter((a) => v.commonAreas.includes(a)).map((a) => (
              <li key={a} className="bg-muted rounded-full px-3 py-1">
                {tAreas(a)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {v.description && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("about")}</h2>
          <p className="text-sm whitespace-pre-line">{v.description}</p>
        </section>
      )}

      <p className="text-muted-foreground text-xs">{t("addressNote")}</p>
    </main>
  );
}
