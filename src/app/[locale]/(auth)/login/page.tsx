import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-forms";
import type { Locale } from "@/i18n/routing";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("auth.login");

  return (
    <AuthCard title={t("title")} subtitle={t("subtitle")}>
      <LoginForm locale={locale} />
    </AuthCard>
  );
}
