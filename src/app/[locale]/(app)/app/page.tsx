import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { signOutAction } from "@/features/auth/actions";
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
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("app");

  // Depende de la sesión del usuario: se renderiza en cada petición.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  // Sin cuestionario completado, primero toca el onboarding.
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", user!.id)
    .maybeSingle();
  if (!profile?.onboarding_completed_at)
    redirect({ href: "/onboarding", locale });

  const name =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-bold">{t("welcome", { name })}</h1>
      <p className="text-muted-foreground max-w-md">{t("placeholder")}</p>
      <form action={signOutAction}>
        <input type="hidden" name="locale" value={locale} />
        <Button type="submit" variant="outline">
          {t("signOut")}
        </Button>
      </form>
    </main>
  );
}

