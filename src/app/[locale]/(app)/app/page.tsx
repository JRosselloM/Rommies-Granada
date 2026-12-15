import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getFeed } from "@/features/matching/feed";
import { parseFeedFilters } from "@/features/matching/filter-options";
import { FeedFilters } from "@/features/matching/components/feed-filters";
import { SwipeDeck } from "@/features/matching/components/swipe-deck";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/routing";

export default function AppPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ zone?: string; minScore?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AppContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function AppContent({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ zone?: string; minScore?: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("app");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  // Los propietarios no tienen feed: van a su zona de pisos.
  const { data: isOwner } = await supabase.rpc("is_owner");
  if (isOwner === true) redirect({ href: "/owner", locale });

  // Sin cuestionario completado o sin foto, primero toca el onboarding.
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at, photo_path")
    .eq("id", user!.id)
    .maybeSingle();
  if (!profile?.onboarding_completed_at || !profile?.photo_path) {
    redirect({ href: "/onboarding", locale });
  }

  const filters = parseFeedFilters(await searchParams);
  const feed = (await getFeed(filters)) ?? [];

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center gap-8 px-6 py-10">
      <h1 className="font-display text-2xl font-black">{t("title")}</h1>
      <FeedFilters zone={filters.zone} minScore={filters.minScore} />
      <SwipeDeck key={JSON.stringify(filters)} items={feed} />
    </main>
  );
}
