import { describe, expect, it } from "vitest";
import { compareProfiles, type MatchProfile } from "./compatibility";

const base: MatchProfile = {
  id: "a",
  budgetMin: 300,
  budgetMax: 450,
  zone: "centro",
  moveInDate: "2027-01-15",
  schedule: "early",
  tidiness: 4,
  smoking: "no",
  socialStyle: "quiet",
  pets: "no",
  interests: ["musica", "cocina", "cine"],
  dealbreakers: [],
};

const other = (overrides: Partial<MatchProfile> = {}): MatchProfile => ({
  ...base,
  id: "b",
  ...overrides,
});

describe("compareProfiles: filtros duros", () => {
  it("descarta presupuestos que no se solapan", () => {
    const r = compareProfiles(base, other({ budgetMin: 500, budgetMax: 700 }));
    expect(r.compatible).toBe(false);
  });

  it("descarta fechas de mudanza separadas más de un mes", () => {
    const r = compareProfiles(base, other({ moveInDate: "2027-04-01" }));
    expect(r.compatible).toBe(false);
  });

  it("acepta fechas de mudanza dentro de un mes", () => {
    const r = compareProfiles(base, other({ moveInDate: "2027-02-10" }));
    expect(r.compatible).toBe(true);
  });

  it("descarta fumar con alguien que no fuma", () => {
    const r = compareProfiles(base, other({ smoking: "yes" }));
    expect(r.compatible).toBe(false);
  });

  it("descarta a alguien con mascota si el otro no quiere mascotas", () => {
    const r = compareProfiles(base, other({ pets: "have" }));
    expect(r.compatible).toBe(false);
  });

  it("respeta los no negociables de cada persona", () => {
    const noisy = { ...base, dealbreakers: ["ruido_nocturno"] };
    const night = other({ schedule: "night" });
    expect(compareProfiles(noisy, night).compatible).toBe(false);
  });

  it("aplica los filtros en los dos sentidos", () => {
    const picky = other({ dealbreakers: ["mascotas"] });
    const owner = { ...base, pets: "have" as const };
    expect(compareProfiles(base, owner).compatible).toBe(false);
    expect(compareProfiles(picky, owner).compatible).toBe(false);
  });
});

describe("compareProfiles: puntuación", () => {
  it("da 100 a dos perfiles idénticos", () => {
    const r = compareProfiles(base, other());
    expect(r.compatible).toBe(true);
    expect(r.score).toBe(100);
  });

  it("puntúa más alto a quien comparte más intereses", () => {
    const close = compareProfiles(
      base,
      other({ interests: ["musica", "cocina"] }),
    );
    const far = compareProfiles(
      base,
      other({ interests: ["deporte", "viajes"] }),
    );
    expect(close.score).toBeGreaterThan(far.score);
  });

  it("puntúa más alto a quien tiene un orden parecido", () => {
    const similar = compareProfiles(base, other({ tidiness: 5 }));
    const different = compareProfiles(base, other({ tidiness: 1 }));
    expect(similar.score).toBeGreaterThan(different.score);
  });

  it("devuelve una puntuación entre 0 y 100", () => {
    const r = compareProfiles(
      base,
      other({ interests: ["deporte"], tidiness: 1, zone: "ronda" }),
    );
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("es simétrica", () => {
    const b = other({
      schedule: "flexible",
      interests: ["cine", "arte"],
      tidiness: 2,
    });
    expect(compareProfiles(base, b)).toEqual(compareProfiles(b, base));
  });
});

describe("compareProfiles: razones", () => {
  it("incluye los intereses en común", () => {
    const r = compareProfiles(
      base,
      other({ interests: ["musica", "deporte"] }),
    );
    expect(r.reasons).toContainEqual({ type: "interests", shared: ["musica"] });
  });

  it("no incluye razones si los perfiles no coinciden en nada", () => {
    const r = compareProfiles(
      base,
      other({
        interests: ["deporte"],
        schedule: "night",
        socialStyle: "social",
        tidiness: 1,
        zone: "ronda",
        pets: "ok",
        budgetMin: 440,
        budgetMax: 700,
      }),
    );
    expect(r.reasons.map((x) => x.type)).not.toContain("schedule");
    expect(r.reasons.map((x) => x.type)).not.toContain("zone");
  });

  it("no marca horario compartido si alguno es flexible", () => {
    const r = compareProfiles(base, other({ schedule: "flexible" }));
    expect(r.reasons.map((x) => x.type)).not.toContain("schedule");
  });

  it("devuelve las razones vacías si no son compatibles", () => {
    expect(compareProfiles(base, other({ smoking: "yes" })).reasons).toEqual(
      [],
    );
  });
});
