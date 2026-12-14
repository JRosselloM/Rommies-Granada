import { describe, expect, it } from "vitest";
import { locales, routing } from "./routing";

describe("routing", () => {
  it("usa español como idioma por defecto en la v1", () => {
    expect(routing.defaultLocale).toBe("es");
    expect(locales).toEqual(["es"]);
  });
});
