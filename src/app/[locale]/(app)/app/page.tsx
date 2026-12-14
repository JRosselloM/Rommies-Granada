import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { signOutAction } from "@/features/auth/actions";
import { getFeed } from "@/features/matching/feed";
import { SwipeDeck } from "@/features/matching/components/swipe-deck";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";

export default function AppPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AppContent params={params} />
    </Suspense>
  );
}

async function AppContent({ params }: { params: Promise<{ locale: string }> }) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("app");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  // Sin cuestionario completado o sin foto, primero toca el onboarding.
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at, photo_path")
    .eq("id", user!.id)
    .maybeSingle();
  if (!profile?.onboarding_completed_at || !profile?.photo_path) {
    redirect({ href: "/onboarding", locale });
  }

  const name =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "";
  const feed = (await getFeed()) ?? [];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center gap-8 px-6 py-10">
      <header className="flex w-full items-center justify-between">
        <div>
          <p className="text-muted-foreground text-sm">
            {t("hello", { name })}
          </p>
          <h1 className="font-display text-2xl font-black">{t("title")}</h1>
        </div>
        <form action={signOutAction}>
          <input type="hidden" name="locale" value={locale} />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="rounded-full"
          >
            {t("signOut")}
          </Button>
        </form>
      </header>

      <SwipeDeck items={feed} />
    </main>
  );
}
