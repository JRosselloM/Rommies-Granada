import { describe, expect, it } from "vitest";
import { fromColumns, stepSchemas, toColumns } from "./schema";

describe("stepSchemas", () => {
  it("rechaza un presupuesto mínimo mayor que el máximo", () => {
    const r = stepSchemas.budget.safeParse({ budgetMin: 600, budgetMax: 400 });
    expect(r.success).toBe(false);
  });

  it("acepta un presupuesto válido", () => {
    expect(
      stepSchemas.budget.safeParse({ budgetMin: 300, budgetMax: 450 }).success,
    ).toBe(true);
  });

  it("exige al menos un interés", () => {
    expect(stepSchemas.interests.safeParse({ interests: [] }).success).toBe(
      false,
    );
  });

  it("permite no tener ningún no negociable", () => {
    expect(
      stepSchemas.dealbreakers.safeParse({ dealbreakers: [] }).success,
    ).toBe(true);
  });

  it("rechaza una fecha de mudanza pasada", () => {
    expect(
      stepSchemas.moveInDate.safeParse({ moveInDate: "2020-01-01" }).success,
    ).toBe(false);
  });

  it("rechaza una zona que no existe", () => {
    expect(stepSchemas.zone.safeParse({ zone: "sacromonte" }).success).toBe(
      false,
    );
  });

  it("rechaza un nivel de orden fuera de 1-5", () => {
    expect(stepSchemas.tidiness.safeParse({ tidiness: 6 }).success).toBe(false);
  });
});

describe("conversión de claves", () => {
  it("pasa de camelCase a snake_case y al revés", () => {
    expect(toColumns({ budgetMin: 300, socialStyle: "mixed" })).toEqual({
      budget_min: 300,
      social_style: "mixed",
    });
    expect(fromColumns({ budget_min: 300, social_style: "mixed" })).toEqual({
      budgetMin: 300,
      socialStyle: "mixed",
    });
  });
});
