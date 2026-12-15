import { describe, expect, it } from "vitest";
import {
  locationSchema,
  roomsSchema,
  stepToColumns,
  conditionsSchema,
  EMPTY_LISTING,
} from "./schema";

const validLocation = {
  title: "Piso luminoso en Realejo",
  zone: "realejo",
  address: "Calle Ejemplo 12, 2ºB",
  monthlyPrice: 380,
  depositMonths: 1,
  billsIncluded: false,
};

describe("listing schemas", () => {
  it("acepta una ubicación completa", () => {
    expect(locationSchema.safeParse(validLocation).success).toBe(true);
  });

  it("rechaza un precio fuera de rango", () => {
    const r = locationSchema.safeParse({ ...validLocation, monthlyPrice: 5 });
    expect(r.success).toBe(false);
  });

  it("no permite más habitaciones libres que el total", () => {
    const r = roomsSchema.safeParse({
      roomsTotal: 3,
      roomsAvailable: 4,
      bathrooms: 1,
    });
    expect(r.success).toBe(false);
  });

  it("acepta habitaciones libres iguales al total", () => {
    const r = roomsSchema.safeParse({
      roomsTotal: 3,
      roomsAvailable: 3,
      bathrooms: 2,
    });
    expect(r.success).toBe(true);
  });

  it("exige fecha de disponibilidad en las condiciones", () => {
    const r = conditionsSchema.safeParse({
      availableFrom: "",
      minStayMonths: 6,
      smokingAllowed: false,
      petsAllowed: false,
      description: "",
    });
    expect(r.success).toBe(false);
  });

  it("separa la dirección: el paso de ubicación no la guarda en listings", () => {
    const columns = stepToColumns("location", validLocation);
    expect(columns).not.toHaveProperty("address");
    expect(columns).toMatchObject({ zone: "realejo", monthly_price: 380 });
  });

  it("el borrador vacío no es válido para publicar", () => {
    expect(locationSchema.safeParse(EMPTY_LISTING).success).toBe(false);
  });
});
