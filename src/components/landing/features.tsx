import { getTranslations } from "next-intl/server";
import { Globe2, GraduationCap, Sparkles } from "lucide-react";
import { SectionHeader } from "./how-it-works";

const icons = [Sparkles, GraduationCap, Globe2];

export async function Features() {
  const t = await getTranslations("landing.features");
  const items = t.raw("items") as { title: string; description: string }[];

  return (
    <section id="ventajas" className="scroll-mt-24 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeader eyebrow={t("eyebrow")} title={t("title")} />

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {items.map((item, index) => {
            const Icon = icons[index];
            return (
              <article
                key={item.title}
                className="group border-border bg-card/60 hover:border-accent/50 rounded-3xl border p-8 transition-all hover:-translate-y-1"
              >
                <span className="bg-primary/15 text-primary group-hover:bg-primary group-hover:text-primary-foreground grid size-12 place-items-center rounded-2xl transition-colors">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-6 text-xl font-semibold">{item.title}</h3>
                <p className="text-muted-foreground mt-3 leading-relaxed">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
