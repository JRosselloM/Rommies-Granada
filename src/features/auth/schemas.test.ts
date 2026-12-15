import { describe, expect, it } from "vitest";
import { forgotPasswordSchema, registerSchema } from "./schemas";

const base = { name: "Ana", password: "clave-segura-123" };

describe("registerSchema: dominio según el rol", () => {
  it("estudiante con correo de la UGR es válido", () => {
    const r = registerSchema.safeParse({
      ...base,
      role: "student",
      email: "ana@correo.ugr.es",
    });
    expect(r.success).toBe(true);
  });

  it("estudiante con Gmail se rechaza", () => {
    const r = registerSchema.safeParse({
      ...base,
      role: "student",
      email: "ana@gmail.com",
    });
    expect(r.success).toBe(false);
    if (!r.success)
      expect(r.error.issues[0].message).toBe("not_university_email");
  });

  it("propietario puede usar Gmail u otro dominio", () => {
    expect(
      registerSchema.safeParse({
        ...base,
        role: "owner",
        email: "casa@gmail.com",
      }).success,
    ).toBe(true);
    expect(
      registerSchema.safeParse({
        ...base,
        role: "owner",
        email: "info@inmobiliaria.example",
      }).success,
    ).toBe(true);
  });

  it("exige elegir rol", () => {
    const r = registerSchema.safeParse({ ...base, email: "ana@ugr.es" });
    expect(r.success).toBe(false);
  });
});

describe("forgotPasswordSchema", () => {
  it("acepta cualquier correo válido, también de propietarios", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "casa@gmail.com" }).success,
    ).toBe(true);
  });

  it("rechaza un correo con formato incorrecto", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "no-es-correo" }).success,
    ).toBe(false);
  });
});
