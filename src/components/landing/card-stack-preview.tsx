"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Heart, X } from "lucide-react";
import { useTranslations } from "next-intl";

type Card = { name: string; tags: string[] };

// Tarjeta de demostración: solo muestra cómo se ve la app, no son usuarios reales.
export function CardStackPreview() {
  const t = useTranslations("landing.mockup");
  const reduce = useReducedMotion();

  const cards: Card[] = [
    t.raw("card1") as Card,
    t.raw("card2") as Card,
    t.raw("card3") as Card,
  ];

  return (
    <div className="relative mx-auto h-[480px] w-full max-w-sm">
      <span
        aria-hidden
        className="bg-accent font-display text-accent-foreground shadow-accent/30 absolute -top-4 -right-4 z-50 rotate-12 rounded-full px-4 py-2 text-sm font-extrabold shadow-lg"
      >
        {t("sticker")}
      </span>
      {cards.map((card, index) => {
        const isTop = index === 0;
        const offset = index * 14;
        return (
          <motion.div
            key={card.name}
            className="border-border bg-card shadow-primary/20 absolute inset-x-0 top-0 rounded-3xl border p-6 shadow-2xl"
            style={{
              zIndex: cards.length - index,
              top: offset,
              scale: 1 - index * 0.04,
            }}
            animate={
              isTop && !reduce
                ? { x: [0, 0, 60, 0], rotate: [0, 0, 8, 0] }
                : undefined
            }
            transition={{
              duration: 4,
              repeat: Infinity,
              repeatDelay: 1,
              ease: "easeInOut",
            }}
          >
            <div className="flex h-[360px] flex-col justify-between">
              <div className="flex items-start justify-between">
                <span className="bg-like/15 text-like rounded-full px-3 py-1 text-xs font-medium">
                  {t("match")}
                </span>
              </div>

              <div>
                <div className="from-primary/40 via-accent/20 to-background mb-4 h-40 rounded-2xl bg-linear-to-br" />
                <h3 className="text-xl font-semibold">{card.name}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {card.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border-border text-muted-foreground rounded-full border px-3 py-1 text-xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {isTop && (
                <div className="flex justify-center gap-6">
                  <span
                    aria-hidden
                    className="border-pass/40 text-pass grid size-12 place-items-center rounded-full border"
                  >
                    <X className="size-5" />
                  </span>
                  <span
                    aria-hidden
                    className="border-like/40 text-like grid size-12 place-items-center rounded-full border"
                  >
                    <Heart className="size-5" />
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
