import { z } from "zod";

// Opciones válidas. Deben coincidir con las restricciones de la migración SQL.
export const ZONES = [
  "centro",
  "albaicin",
  "realejo",
  "zaidin",
  "chana",
  "ronda",
  "cartuja",
  "otra",
] as const;
export const SCHEDULES = ["early", "night", "flexible"] as const;
export const SMOKING = ["no", "outside", "yes"] as const;
export const SOCIAL_STYLES = ["quiet", "mixed", "social"] as const;
export const PETS = ["no", "ok", "have"] as const;
export const INTERESTS = [
  "musica",
  "deporte",
  "cocina",
  "cine",
  "videojuegos",
  "lectura",
  "viajes",
  "arte",
  "fiesta",
  "naturaleza",
] as const;
export const DEALBREAKERS = [
  "fumar_dentro",
  "mascotas",
  "fiestas_entre_semana",
  "visitas_frecuentes",
  "ruido_nocturno",
] as const;

const budgetValue = z.number().int().min(100).max(1500);
const todayIso = () => new Date().toISOString().slice(0, 10);

// Un esquema por paso. El orden de las claves es el orden del cuestionario.
export const stepSchemas = {
  budget: z
    .object({ budgetMin: budgetValue, budgetMax: budgetValue })
    .refine((d) => d.budgetMin <= d.budgetMax, {
      message: "budget_order",
      path: ["budgetMax"],
    }),
  zone: z.object({ zone: z.enum(ZONES) }),
  moveInDate: z.object({
    moveInDate: z.iso
      .date({ message: "date_invalid" })
      .refine((d) => d >= todayIso(), { message: "date_past" }),
  }),
  schedule: z.object({ schedule: z.enum(SCHEDULES) }),
  tidiness: z.object({ tidiness: z.number().int().min(1).max(5) }),
  smoking: z.object({ smoking: z.enum(SMOKING) }),
  socialStyle: z.object({ socialStyle: z.enum(SOCIAL_STYLES) }),
  pets: z.object({ pets: z.enum(PETS) }),
  interests: z.object({
    interests: z
      .array(z.enum(INTERESTS))
      .min(1, { message: "interests_min" })
      .max(10),
  }),
  dealbreakers: z.object({
    dealbreakers: z.array(z.enum(DEALBREAKERS)).max(5),
  }),
  // Último paso, obligatorio. La ruta se valida en el servidor contra el usuario.
  photo: z.object({
    photoPath: z.string().min(3).max(200),
  }),
};

export const STEP_KEYS = Object.keys(stepSchemas) as StepKey[];
export type StepKey = keyof typeof stepSchemas;
export type StepValues<K extends StepKey> = z.infer<(typeof stepSchemas)[K]>;

/** Convierte las claves camelCase de un paso a columnas snake_case de la base de datos. */
export function toColumns(values: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
      value,
    ]),
  );
}

/** Convierte una fila de la base de datos a claves camelCase. */
export function fromColumns(row: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [
      key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
      value,
    ]),
  );
}
