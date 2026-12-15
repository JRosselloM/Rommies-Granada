import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { fromColumns } from "@/features/onboarding/schema";
import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/routing";

export default function AnswersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AnswersContent params={params} />
    </Suspense>
  );
}

async function AnswersContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("profile");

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
  const initial = row ? fromColumns(row as Record<string, unknown>) : {};

  return (
    <main className="flex w-full flex-1 flex-col items-center px-6 py-10">
      <p className="text-muted-foreground mb-6 text-sm">
        {t("answersPageHint")}
      </p>
      <OnboardingWizard initial={initial} mode="edit" />
    </main>
  );
}
