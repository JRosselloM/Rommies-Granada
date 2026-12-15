import { z } from "zod";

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

export const COMMON_AREAS = [
  "cocina",
  "salon",
  "terraza",
  "balcon",
  "lavadora",
  "aire_acondicionado",
  "calefaccion",
  "trastero",
  "ascensor",
  "bici",
] as const;

export const STEP_KEYS = [
  "location",
  "rooms",
  "common",
  "conditions",
  "photos",
] as const;
export type StepKey = (typeof STEP_KEYS)[number];

export const MAX_LISTING_PHOTOS = 10;

const bool = z.boolean();

export const locationSchema = z.object({
  title: z.string().trim().min(5, "title_short").max(80, "title_long"),
  zone: z.enum(ZONES, { message: "zone_required" }),
  address: z.string().trim().min(5, "address_short").max(200, "address_long"),
  monthlyPrice: z.coerce
    .number({ message: "price_required" })
    .int("price_invalid")
    .min(50, "price_invalid")
    .max(3000, "price_invalid"),
  depositMonths: z.coerce.number().int().min(0).max(3),
  billsIncluded: bool,
});

export const roomsSchema = z
  .object({
    roomsTotal: z.coerce
      .number()
      .int()
      .min(1, "rooms_invalid")
      .max(12, "rooms_invalid"),
    roomsAvailable: z.coerce
      .number()
      .int()
      .min(1, "rooms_invalid")
      .max(12, "rooms_invalid"),
    bathrooms: z.coerce
      .number()
      .int()
      .min(1, "bathrooms_invalid")
      .max(6, "bathrooms_invalid"),
  })
  .refine((v) => v.roomsAvailable <= v.roomsTotal, {
    message: "rooms_available_too_many",
    path: ["roomsAvailable"],
  });

export const commonSchema = z.object({
  commonAreas: z.array(z.enum(COMMON_AREAS)).max(COMMON_AREAS.length),
  furnished: bool,
});

export const conditionsSchema = z.object({
  availableFrom: z.iso.date({ message: "date_required" }),
  minStayMonths: z.coerce
    .number()
    .int()
    .min(1, "stay_invalid")
    .max(24, "stay_invalid"),
  smokingAllowed: bool,
  petsAllowed: bool,
  description: z.string().trim().max(1000, "description_long"),
});

export const stepSchemas = {
  location: locationSchema,
  rooms: roomsSchema,
  common: commonSchema,
  conditions: conditionsSchema,
  photos: z.object({}),
} as const;

/** Valores completos de un piso (camelCase), tal como los usa el formulario. */
export type ListingValues = {
  title: string;
  zone: (typeof ZONES)[number] | "";
  address: string;
  monthlyPrice: number | "";
  depositMonths: number;
  billsIncluded: boolean;
  roomsTotal: number | "";
  roomsAvailable: number | "";
  bathrooms: number | "";
  commonAreas: (typeof COMMON_AREAS)[number][];
  furnished: boolean;
  availableFrom: string;
  minStayMonths: number | "";
  smokingAllowed: boolean;
  petsAllowed: boolean;
  description: string;
};

export const EMPTY_LISTING: ListingValues = {
  title: "",
  zone: "",
  address: "",
  monthlyPrice: "",
  depositMonths: 1,
  billsIncluded: false,
  roomsTotal: "",
  roomsAvailable: "",
  bathrooms: 1,
  commonAreas: [],
  furnished: false,
  availableFrom: "",
  minStayMonths: 6,
  smokingAllowed: false,
  petsAllowed: false,
  description: "",
};

/** Columnas de `listings` para cada paso (la dirección va aparte). */
export function stepToColumns(step: StepKey, v: Record<string, unknown>) {
  switch (step) {
    case "location":
      return {
        title: v.title,
        zone: v.zone,
        monthly_price: v.monthlyPrice,
        deposit_months: v.depositMonths,
        bills_included: v.billsIncluded,
      };
    case "rooms":
      return {
        rooms_total: v.roomsTotal,
        rooms_available: v.roomsAvailable,
        bathrooms: v.bathrooms,
      };
    case "common":
      return { common_areas: v.commonAreas, furnished: v.furnished };
    case "conditions":
      return {
        available_from: v.availableFrom,
        min_stay_months: v.minStayMonths,
        smoking_allowed: v.smokingAllowed,
        pets_allowed: v.petsAllowed,
        description: v.description || null,
      };
    default:
      return {};
  }
}

/** Fila de `listings` (snake_case) a valores del formulario. */
export function rowToValues(
  row: Record<string, unknown>,
  address: string | null,
): ListingValues {
  const n = (x: unknown) => (x == null ? "" : Number(x));
  return {
    title: (row.title as string) ?? "",
    zone: (row.zone as ListingValues["zone"]) ?? "",
    address: address ?? "",
    monthlyPrice: n(row.monthly_price),
    depositMonths: row.deposit_months == null ? 1 : Number(row.deposit_months),
    billsIncluded: Boolean(row.bills_included),
    roomsTotal: n(row.rooms_total),
    roomsAvailable: n(row.rooms_available),
    bathrooms: row.bathrooms == null ? 1 : Number(row.bathrooms),
    commonAreas: (row.common_areas as ListingValues["commonAreas"]) ?? [],
    furnished: Boolean(row.furnished),
    availableFrom: (row.available_from as string) ?? "",
    minStayMonths: n(row.min_stay_months) || 6,
    smokingAllowed: Boolean(row.smoking_allowed),
    petsAllowed: Boolean(row.pets_allowed),
    description: (row.description as string) ?? "",
  };
}
