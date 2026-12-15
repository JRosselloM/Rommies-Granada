"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useTranslations } from "next-intl";
import { Heart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafetyMenu } from "@/features/safety/components/safety-menu";
import { swipeAction } from "../actions";
import type { FeedItem } from "../feed";

type Direction = "like" | "pass";

const SWIPE_DISTANCE = 120;
const SWIPE_VELOCITY = 700;
const EXIT_X = 600;

export function SwipeDeck({ items }: { items: FeedItem[] }) {
  const t = useTranslations("swipe");
  const [queue, setQueue] = useState(items);
  const [forced, setForced] = useState<Direction | null>(null);
  const [matched, setMatched] = useState<FeedItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const top = queue[0];
  const next = queue[1];

  // Un swipe ya decidido: se quita la carta y se guarda en segundo plano.
  function handleSwiped(item: FeedItem, direction: Direction) {
    setQueue((q) => q.filter((c) => c.id !== item.id));
    setForced(null);
    setError(null);
    swipeAction(item.id, direction).then((result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.match) setMatched(item);
    });
  }

  // Atajos de teclado: flechas izquierda (pass) y derecha (like).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!top || forced) return;
      if (e.key === "ArrowLeft") setForced("pass");
      if (e.key === "ArrowRight") setForced("like");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [top, forced]);

  if (queue.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="font-display text-2xl font-bold">{t("emptyTitle")}</p>
        <p className="text-muted-foreground max-w-sm">{t("emptyHint")}</p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div className="relative h-[520px] w-full max-w-sm">
        {next && (
          <div
            className="border-border bg-card/60 absolute inset-x-3 top-3 h-full scale-95 rounded-[2rem] border"
            aria-hidden
          />
        )}
        {top && (
          <SwipeCard
            key={top.id}
            item={top}
            forced={forced}
            onSwiped={(dir) => handleSwiped(top, dir)}
            onRemoved={() => setQueue((q) => q.filter((c) => c.id !== top.id))}
          />
        )}
      </div>

      <div className="flex items-center gap-6">
        <button
          type="button"
          aria-label={t("pass")}
          disabled={!top || forced !== null}
          onClick={() => setForced("pass")}
          className="border-pass/60 bg-card text-pass grid size-16 place-items-center rounded-full border-2 shadow-lg transition-transform hover:scale-110 active:scale-95 disabled:opacity-40"
        >
          <X className="size-7" />
        </button>
        <button
          type="button"
          aria-label={t("like")}
          disabled={!top || forced !== null}
          onClick={() => setForced("like")}
          className="from-primary to-highlight shadow-primary/40 grid size-16 place-items-center rounded-full bg-linear-to-br text-white shadow-lg transition-transform hover:scale-110 active:scale-95 disabled:opacity-40"
        >
          <Heart className="size-7" />
        </button>
      </div>

      <p className="text-muted-foreground text-xs">{t("keyboardHint")}</p>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {t(`errors.${error}`)}
        </p>
      )}

      {matched && (
        <MatchDialog name={matched.fullName} onClose={() => setMatched(null)} />
      )}
    </div>
  );
}

/** Carta arrastrable. Si `forced` cambia, la carta sale volando en esa dirección. */
function SwipeCard({
  item,
  forced,
  onSwiped,
  onRemoved,
}: {
  item: FeedItem;
  forced: Direction | null;
  onSwiped: (dir: Direction) => void;
  onRemoved: () => void;
}) {
  const t = useTranslations("swipe");
  const tInterests = useTranslations("onboarding.options.interests");
  const x = useMotionValue(0);

  // Referencia al callback: un cambio de función no debe reiniciar la animación.
  const onSwipedRef = useRef(onSwiped);
  useEffect(() => {
    onSwipedRef.current = onSwiped;
  });
  const rotate = useTransform(x, [-300, 300], [-14, 14]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const passOpacity = useTransform(x, [-140, -40], [1, 0]);

  useEffect(() => {
    if (!forced) return;
    const target = forced === "like" ? EXIT_X : -EXIT_X;
    const controls = animate(x, target, {
      duration: 0.35,
      ease: "easeOut",
      onComplete: () => onSwipedRef.current(forced),
    });
    return () => controls.stop();
  }, [forced, x]);

  function handleDragEnd(
    _: unknown,
    info: { offset: { x: number }; velocity: { x: number } },
  ) {
    if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) {
      onSwiped("like");
    } else if (
      info.offset.x < -SWIPE_DISTANCE ||
      info.velocity.x < -SWIPE_VELOCITY
    ) {
      onSwiped("pass");
    } else {
      animate(x, 0, { type: "spring", stiffness: 500, damping: 35 });
    }
  }

  return (
    <motion.article
      style={{ x, rotate }}
      drag={forced ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      className="border-border bg-card shadow-primary/20 absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-[2rem] border shadow-2xl active:cursor-grabbing"
    >
      <div className="absolute top-4 right-4 z-20">
        <SafetyMenu
          targetId={item.id}
          targetName={item.fullName}
          onRemoved={onRemoved}
        />
      </div>

      {item.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- enlace firmado de Supabase
        <img
          src={item.photoUrl}
          alt={t("photoAlt", { name: item.fullName })}
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="from-primary/40 to-highlight/40 absolute inset-0 grid place-items-center bg-linear-to-br text-6xl font-black text-white">
          {item.fullName.slice(0, 1) || "?"}
        </div>
      )}

      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />

      <motion.span
        style={{ opacity: likeOpacity }}
        className="border-like font-display text-like absolute top-24 left-6 -rotate-12 rounded-xl border-4 px-4 py-1 text-3xl font-black"
      >
        {t("likeStamp")}
      </motion.span>
      <motion.span
        style={{ opacity: passOpacity }}
        className="border-pass font-display text-pass absolute top-24 right-6 rotate-12 rounded-xl border-4 px-4 py-1 text-3xl font-black"
      >
        {t("passStamp")}
      </motion.span>

      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        <span className="bg-accent text-accent-foreground mb-3 inline-block rounded-full px-3 py-1 text-sm font-extrabold">
          {t("score", { score: item.score })}
        </span>
        <h2 className="font-display text-3xl font-black">
          {item.fullName || t("anonymous")}
        </h2>
        <p className="text-sm text-white/80">
          {t("zoneLabel", { zone: item.zone })}
        </p>
        {item.reasons.length > 0 && (
          <div className="mt-3">
            <p className="text-accent mb-1 text-xs font-extrabold tracking-wider uppercase">
              {t("whyTitle")}
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              {item.reasons.slice(0, 3).map((r, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="bg-accent size-1.5 rounded-full"
                  />
                  {r.type === "interests"
                    ? t("reasons.interests", {
                        items: r.shared.map((x) => tInterests(x)).join(", "),
                      })
                    : t(`reasons.${r.type}`)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {item.interests.map((interest) => (
            <span
              key={interest}
              className="rounded-full bg-white/15 px-3 py-1 text-xs backdrop-blur-sm"
            >
              {tInterests(interest)}
            </span>
          ))}
        </div>
      </div>
    </motion.article>
  );
}

function MatchDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const t = useTranslations("swipe.match");
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-6 backdrop-blur-sm"
    >
      <div className="animate-in zoom-in-95 fade-in border-border bg-card shadow-primary/30 w-full max-w-sm rounded-[2rem] border p-8 text-center shadow-2xl">
        <p className="font-display text-primary text-5xl font-black">
          {t("title")}
        </p>
        <h2 id="match-title" className="sr-only">
          {t("title")}
        </h2>
        <p className="text-muted-foreground mt-4">
          {t("description", { name })}
        </p>
        <Button
          size="lg"
          className="mt-8 w-full rounded-full"
          onClick={onClose}
        >
          {t("close")}
        </Button>
      </div>
    </div>
  );
}
