import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { fromColumns } from "@/features/onboarding/schema";
import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/routing";

export default function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <OnboardingContent params={params} />
    </Suspense>
  );
}

async function OnboardingContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("onboarding");

  // Depende de la sesión: se renderiza en cada petición.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect({ href: "/login", locale });

  const { data: row } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .maybeSingle();

  // Si ya completó el cuestionario, no vuelve a verlo.
  if (row?.onboarding_completed_at && row?.photo_path) {
    redirect({ href: "/app", locale });
  }

  const initial = row ? fromColumns(row as Record<string, unknown>) : {};

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <p className="text-accent mb-6 font-mono text-sm tracking-widest uppercase">
        {t("title")}
      </p>
      <OnboardingWizard initial={initial} />
    </main>
  );
}
