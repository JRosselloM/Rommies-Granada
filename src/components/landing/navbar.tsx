import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export async function Navbar() {
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");

  return (
    <header className="border-border/60 bg-background/70 fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Image
            src="/logo.png"
            alt=""
            width={32}
            height={32}
            className="size-8 rounded-lg"
          />
          <span>{tc("appName")}</span>
        </Link>

        <div className="text-muted-foreground hidden items-center gap-8 text-sm md:flex">
          <a
            href="#como-funciona"
            className="hover:text-foreground transition-colors"
          >
            {t("howItWorks")}
          </a>
          <a
            href="#ventajas"
            className="hover:text-foreground transition-colors"
          >
            {t("features")}
          </a>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            {t("login")}
          </Button>
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href="/register" />}
          >
            {t("signup")}
          </Button>
        </div>
      </nav>
    </header>
  );
}
