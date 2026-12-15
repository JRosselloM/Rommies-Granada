// Motor de compatibilidad entre dos perfiles. Funciones puras, sin acceso a la base de datos.

export type MatchProfile = {
  id: string;
  budgetMin: number;
  budgetMax: number;
  zone: string;
  moveInDate: string; // YYYY-MM-DD
  schedule: "early" | "night" | "flexible";
  tidiness: number; // 1-5
  smoking: "no" | "outside" | "yes";
  socialStyle: "quiet" | "mixed" | "social";
  pets: "no" | "ok" | "have";
  interests: string[];
  dealbreakers: string[];
};

/** Razones concretas por las que dos perfiles encajan. Se muestran en la carta. */
export type MatchReason =
  | { type: "interests"; shared: string[] }
  | { type: "schedule" }
  | { type: "social" }
  | { type: "tidiness" }
  | { type: "zone" }
  | { type: "budget" }
  | { type: "smoking" }
  | { type: "pets" };

export type CompatibilityResult = {
  compatible: boolean; // pasa los filtros duros en ambos sentidos
  score: number; // 0-100, solo significativo si compatible
  reasons: MatchReason[]; // en orden de importancia
};

/** Razones que se cumplen entre dos perfiles, en orden de importancia. */
function reasonsFor(a: MatchProfile, b: MatchProfile): MatchReason[] {
  const reasons: MatchReason[] = [];
  const shared = a.interests.filter((i) => b.interests.includes(i));
  if (shared.length > 0) reasons.push({ type: "interests", shared });
  if (a.schedule === b.schedule && a.schedule !== "flexible")
    reasons.push({ type: "schedule" });
  if (a.socialStyle === b.socialStyle) reasons.push({ type: "social" });
  if (Math.abs(a.tidiness - b.tidiness) <= 1)
    reasons.push({ type: "tidiness" });
  if (a.zone === b.zone) reasons.push({ type: "zone" });
  if (budgetScore(a, b) >= 0.7) reasons.push({ type: "budget" });
  if (a.smoking === "no" && b.smoking === "no")
    reasons.push({ type: "smoking" });
  if (a.pets === b.pets) reasons.push({ type: "pets" });
  return reasons;
}

const MAX_MOVE_IN_GAP_DAYS = 31;
const DAY_MS = 86_400_000;

// Pesos de la puntuación blanda. Suman 100.
const WEIGHTS = {
  schedule: 20,
  tidiness: 20,
  socialStyle: 15,
  interests: 25,
  budget: 8,
  zone: 6,
  smoking: 3,
  pets: 3,
} as const;

/** ¿Puede `viewer` convivir con `other` según sus filtros duros? */
function passesHardFilters(viewer: MatchProfile, other: MatchProfile): boolean {
  // Presupuesto: los rangos deben solaparse.
  if (
    other.budgetMin > viewer.budgetMax ||
    viewer.budgetMin > other.budgetMax
  ) {
    return false;
  }

  // Fecha de mudanza: como máximo un mes de diferencia.
  const gap = Math.abs(
    Date.parse(viewer.moveInDate) - Date.parse(other.moveInDate),
  );
  if (gap > MAX_MOVE_IN_GAP_DAYS * DAY_MS) return false;

  // Pets: quien no quiere mascotas no convive con quien tiene una.
  if (viewer.pets === "no" && other.pets === "have") return false;

  // No negociables del viewer (lo que no aceptaría en el piso).
  for (const dealbreaker of viewer.dealbreakers) {
    if (dealbreaker === "fumar_dentro" && other.smoking === "yes") return false;
    if (dealbreaker === "mascotas" && other.pets === "have") return false;
    if (
      dealbreaker === "fiestas_entre_semana" &&
      other.socialStyle === "social"
    ) {
      return false;
    }
    if (
      dealbreaker === "visitas_frecuentes" &&
      other.socialStyle === "social"
    ) {
      return false;
    }
    if (dealbreaker === "ruido_nocturno" && other.schedule === "night")
      return false;
  }

  return true;
}

/** Fumar: "sí" y "no" no son compatibles. */
function smokingCompatible(a: MatchProfile, b: MatchProfile): boolean {
  return !(
    (a.smoking === "yes" && b.smoking === "no") ||
    (a.smoking === "no" && b.smoking === "yes")
  );
}

function scheduleScore(a: MatchProfile, b: MatchProfile): number {
  if (a.schedule === b.schedule) return 1;
  if (a.schedule === "flexible" || b.schedule === "flexible") return 0.7;
  return 0; // madrugador/a con noctámbulo/a
}

function tidinessScore(a: MatchProfile, b: MatchProfile): number {
  return 1 - Math.abs(a.tidiness - b.tidiness) / 4;
}

function socialScore(a: MatchProfile, b: MatchProfile): number {
  if (a.socialStyle === b.socialStyle) return 1;
  if (a.socialStyle === "mixed" || b.socialStyle === "mixed") return 0.6;
  return 0;
}

/** Índice de Jaccard: intereses en común entre el total de intereses. */
function interestsScore(a: MatchProfile, b: MatchProfile): number {
  const setA = new Set(a.interests);
  const setB = new Set(b.interests);
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 0;
  let common = 0;
  for (const i of setA) if (setB.has(i)) common++;
  return common / union.size;
}

/** Solapamiento de los rangos de presupuesto respecto a su unión. */
function budgetScore(a: MatchProfile, b: MatchProfile): number {
  const overlap =
    Math.min(a.budgetMax, b.budgetMax) - Math.max(a.budgetMin, b.budgetMin);
  const union =
    Math.max(a.budgetMax, b.budgetMax) - Math.min(a.budgetMin, b.budgetMin);
  if (overlap <= 0 || union <= 0) return overlap === 0 && union === 0 ? 1 : 0;
  return overlap / union;
}

function zoneScore(a: MatchProfile, b: MatchProfile): number {
  if (a.zone === b.zone) return 1;
  if (a.zone === "otra" || b.zone === "otra") return 0.5;
  return 0;
}

function smokingScore(a: MatchProfile, b: MatchProfile): number {
  if (a.smoking === b.smoking) return 1;
  return 0.5; // "solo fuera" con cualquiera de los otros dos
}

function petsScore(a: MatchProfile, b: MatchProfile): number {
  if (a.pets === b.pets) return 1;
  if (a.pets === "ok" || b.pets === "ok") return 0.7;
  return 0;
}

/** Compara dos perfiles: filtros duros en ambos sentidos y puntuación 0-100. */
export function compareProfiles(
  a: MatchProfile,
  b: MatchProfile,
): CompatibilityResult {
  const compatible =
    passesHardFilters(a, b) &&
    passesHardFilters(b, a) &&
    smokingCompatible(a, b);

  if (!compatible) return { compatible: false, score: 0, reasons: [] };

  const weighted =
    scheduleScore(a, b) * WEIGHTS.schedule +
    tidinessScore(a, b) * WEIGHTS.tidiness +
    socialScore(a, b) * WEIGHTS.socialStyle +
    interestsScore(a, b) * WEIGHTS.interests +
    budgetScore(a, b) * WEIGHTS.budget +
    zoneScore(a, b) * WEIGHTS.zone +
    smokingScore(a, b) * WEIGHTS.smoking +
    petsScore(a, b) * WEIGHTS.pets;

  return {
    compatible: true,
    score: Math.round(weighted),
    reasons: reasonsFor(a, b),
  };
}
