import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export async function FinalCta() {
  const t = await getTranslations("landing");

  return (
    <section className="py-24">
      <div className="border-border bg-card relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border px-8 py-16 text-center md:px-16">
        <div
          aria-hidden
          className="from-primary/25 to-accent/20 absolute inset-0 -z-0 bg-linear-to-br via-transparent"
        />
        <div className="relative">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t("finalTitle")}
          </h2>
          <p className="text-muted-foreground mx-auto mt-4 max-w-xl">
            {t("finalDescription")}
          </p>
          <div className="mt-8">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/register" />}
            >
              {t("finalCta")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
