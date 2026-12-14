import { defineRouting } from "next-intl/routing";

// Idiomas soportados. En la v1 solo español; añadir un idioma =
// añadirlo aquí y crear messages/<locale>.json.
export const locales = ["es"] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "es",
  localePrefix: "always",
});
