import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { signOutAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";

// Barra de navegación común a las pantallas de la app (sin onboarding).
export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("appNav");
  const tc = await getTranslations("common");

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <header className="border-border/60 bg-background/80 sticky top-0 z-40 border-b backdrop-blur-xl">
        <nav
          aria-label={t("label")}
          className="mx-auto flex h-16 max-w-xl items-center justify-between gap-4 px-6"
        >
          <Link
            href="/app"
            className="font-display flex items-center gap-2 text-lg font-black"
          >
            <Image
              src="/logo.png"
              alt=""
              width={32}
              height={32}
              className="size-8 rounded-lg"
            />
            {tc("appName")}
          </Link>
          <ul className="flex items-center gap-1 text-sm">
            <li>
              <Link
                href="/app"
                className="hover:bg-muted rounded-full px-3 py-2 transition-colors"
              >
                {t("discover")}
              </Link>
            </li>
            <li>
              <Link
                href="/pisos"
                className="hover:bg-muted rounded-full px-3 py-2 transition-colors"
              >
                {t("pisos")}
              </Link>
            </li>
            <li>
              <Link
                href="/matches"
                className="hover:bg-muted rounded-full px-3 py-2 transition-colors"
              >
                {t("matches")}
              </Link>
            </li>
            <li>
              <Link
                href="/profile"
                className="hover:bg-muted rounded-full px-3 py-2 transition-colors"
              >
                {t("profile")}
              </Link>
            </li>
          </ul>
          <form action={signOutAction}>
            <input type="hidden" name="locale" value={locale} />
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="rounded-full"
            >
              {t("signOut")}
            </Button>
          </form>
        </nav>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
