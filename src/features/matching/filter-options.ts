// Filtros del feed. Valores válidos en la URL: ?zone=centro&minScore=75
export const MIN_SCORE_OPTIONS = [0, 60, 75, 90] as const;
export const ZONE_OPTIONS = [
  "centro",
  "albaicin",
  "realejo",
  "zaidin",
  "chana",
  "ronda",
  "cartuja",
  "otra",
] as const;

/** Convierte los parámetros de la URL en filtros válidos (lo que no encaja se ignora). */
export function parseFeedFilters(params: { zone?: string; minScore?: string }) {
  const zone = (ZONE_OPTIONS as readonly string[]).includes(params.zone ?? "")
    ? params.zone
    : undefined;
  const score = Number(params.minScore);
  const minScore = (MIN_SCORE_OPTIONS as readonly number[]).includes(score)
    ? score
    : 0;
  return { zone, minScore };
}
