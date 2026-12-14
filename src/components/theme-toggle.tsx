"use client";

import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";

// Alterna entre modo oscuro (por defecto) y modo claro. Se guarda en localStorage.
// El icono y la etiqueta cambian con CSS según la clase "light" de <html>,
// así no hay diferencias entre servidor y cliente.
export function ThemeToggle() {
  const t = useTranslations("theme");

  function toggle() {
    const next = !document.documentElement.classList.contains("light");
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem("theme", next ? "light" : "dark");
    } catch {
      // Sin almacenamiento disponible: el cambio dura solo esta página.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="border-border bg-card/90 text-foreground shadow-primary/20 fixed right-4 bottom-4 z-50 grid size-12 place-items-center rounded-full border shadow-lg backdrop-blur-md transition-transform hover:scale-110 active:scale-95"
    >
      <Moon className="theme-icon-dark size-5" aria-hidden />
      <Sun className="theme-icon-light size-5" aria-hidden />
      <span className="theme-label-dark sr-only">{t("toLight")}</span>
      <span className="theme-label-light sr-only">{t("toDark")}</span>
    </button>
  );
}
