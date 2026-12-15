import { Suspense } from "react";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getMyMatches } from "@/features/matching/matches";
import { Button } from "@/components/ui/button";
import { MatchSafetyMenu } from "@/features/safety/components/match-safety-menu";
import type { Locale } from "@/i18n/routing";

export default function MatchesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <MatchesContent params={params} />
    </Suspense>
  );
}

async function MatchesContent({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection(); // Depende de la sesión: se renderiza en cada petición.
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("matches");
  const matches = await getMyMatches();

  const formatter = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  });

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 py-10">
      <div>
        <h1 className="font-display text-2xl font-black">{t("title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("subtitle")}</p>
      </div>

      {matches.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="font-display text-xl font-bold">{t("empty")}</p>
          <p className="text-muted-foreground max-w-sm">{t("emptyHint")}</p>
          <Button
            className="rounded-full"
            nativeButton={false}
            render={<Link href="/app" />}
          >
            {t("discover")}
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3">
          {matches.map((m) => (
            <li
              key={m.id}
              className="border-border bg-card/80 flex items-center gap-4 rounded-2xl border p-4"
            >
              {m.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de Supabase
                <img
                  src={m.photoUrl}
                  alt=""
                  className="size-16 rounded-2xl object-cover"
                />
              ) : (
                <span className="from-primary to-highlight grid size-16 place-items-center rounded-2xl bg-linear-to-br text-2xl font-black text-white">
                  {m.fullName.slice(0, 1) || "?"}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-display truncate text-lg font-bold">
                  {m.fullName || t("anonymous")}
                </p>
                <p className="text-muted-foreground text-sm">
                  {t("zone", { zone: m.zone })} ·{" "}
                  {t("since", {
                    date: formatter.format(new Date(m.matchedAt)),
                  })}
                </p>
              </div>
              <MatchSafetyMenu
                targetId={m.id}
                targetName={m.fullName || t("anonymous")}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
