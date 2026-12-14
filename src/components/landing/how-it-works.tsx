import { getTranslations } from "next-intl/server";

export async function HowItWorks() {
  const t = await getTranslations("landing.how");
  const steps = t.raw("steps") as { title: string; description: string }[];

  return (
    <section id="como-funciona" className="scroll-mt-24 py-24">
      <div className="mx-auto max-w-6xl px-6">
        <SectionHeader eyebrow={t("eyebrow")} title={t("title")} />

        <ol className="mt-16 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="border-border bg-card/60 hover:border-primary/50 relative rounded-3xl border p-8 transition-colors"
            >
              <span className="text-accent font-mono text-sm">
                0{index + 1}
              </span>
              <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
              <p className="text-muted-foreground mt-3 leading-relaxed">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function SectionHeader({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-accent font-mono text-sm tracking-widest uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
        {title}
      </h2>
    </div>
  );
}
