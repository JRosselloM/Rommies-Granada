import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getMetrics,
  getOpenReportGroups,
  isAdmin,
} from "@/features/admin/queries";
import { ReviewCard } from "@/features/admin/components/review-card";
import type { Locale } from "@/i18n/routing";

// Solo para administradores. Si no lo eres, la página no existe (404).
export default function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <AdminContent params={params} />
    </Suspense>
  );
}

async function AdminContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  if (!(await isAdmin())) notFound();

  const t = await getTranslations("admin");
  const [groups, metrics] = await Promise.all([
    getOpenReportGroups(),
    getMetrics(),
  ]);
  const stats: [string, number | undefined][] = [
    [t("metrics.users"), metrics?.users],
    [t("metrics.onboarded"), metrics?.onboarded],
    [t("metrics.withPhoto"), metrics?.with_photo],
    [t("metrics.likes"), metrics?.likes],
    [t("metrics.matches"), metrics?.matches],
    [t("metrics.openReports"), metrics?.open_reports],
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-10">
      <header className="flex items-center gap-3">
        <Image
          src="/logo.png"
          alt=""
          width={36}
          height={36}
          className="size-9 rounded-xl"
        />
        <div>
          <h1 className="font-display text-2xl font-black">{t("title")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("subtitle", { count: groups.length })}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="border-border bg-card/80 rounded-2xl border p-4"
          >
            <p className="font-display text-2xl font-black">{value ?? "—"}</p>
            <p className="text-muted-foreground text-xs">{label}</p>
          </div>
        ))}
      </section>

      {groups.length === 0 ? (
        <p className="text-muted-foreground py-16 text-center">{t("empty")}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <ReviewCard key={g.reportedId} group={g} />
          ))}
        </div>
      )}
    </main>
  );
}
