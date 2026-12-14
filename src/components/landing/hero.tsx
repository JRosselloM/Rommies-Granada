import { getTranslations } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { CardStackPreview } from "./card-stack-preview";

export async function Hero() {
  const t = await getTranslations("landing");

  return (
    <section className="relative isolate overflow-hidden pt-32 pb-20 md:pt-40">
      {/* Fondo: cuadrícula sutil y halos de color */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)] bg-size-[64px_64px] opacity-25"
      />
      <div
        aria-hidden
        className="bg-primary/30 absolute -top-40 left-1/2 -z-10 h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-[120px]"
      />
      <div
        aria-hidden
        className="bg-accent/20 absolute top-40 right-0 -z-10 h-72 w-72 rounded-full blur-[100px]"
      />

      <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 lg:grid-cols-2">
        <div>
          <span className="border-border bg-card/60 text-muted-foreground inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs">
            <span className="bg-like shadow-like size-1.5 rounded-full shadow-[0_0_8px]" />
            {t("badge")}
          </span>

          <h1 className="mt-6 text-5xl leading-[1.05] font-black tracking-tight md:text-6xl">
            {t("headlineStart")}{" "}
            <span className="from-primary to-accent bg-linear-to-r via-violet-400 bg-clip-text text-transparent">
              {t("headlineHighlight")}
            </span>{" "}
            {t("headlineEnd")}
          </h1>

          <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed">
            {t("subheadline")}
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Button
              size="lg"
              className="rounded-full px-6"
              nativeButton={false}
              render={<Link href="/register" />}
            >
              {t("ctaPrimary")}
              <ArrowRight className="size-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-full px-6"
              nativeButton={false}
              render={<a href="#como-funciona" />}
            >
              {t("ctaSecondary")}
            </Button>
          </div>
        </div>

        <CardStackPreview />
      </div>
    </section>
  );
}
