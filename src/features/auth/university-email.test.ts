import { describe, expect, it } from "vitest";
import { isUniversityEmail } from "./university-email";

describe("isUniversityEmail", () => {
  it.each([
    "alumno@correo.ugr.es",
    "persona@ugr.es",
    "Mixto@Correo.UGR.es",
    "  alumno@correo.ugr.es  ",
  ])("acepta %s", (email) => {
    expect(isUniversityEmail(email)).toBe(true);
  });

  it.each([
    "alguien@gmail.com",
    "alumno@ugr.es.evil.com",
    "alumno@notugr.es",
    "alumno@correo.ugr.es.com",
    "sin-arroba",
    "@ugr.es",
    "",
  ])("rechaza %s", (email) => {
    expect(isUniversityEmail(email)).toBe(false);
  });
});
