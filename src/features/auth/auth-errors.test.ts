import { describe, expect, it } from "vitest";
import { mapAuthError } from "./auth-errors";

describe("mapAuthError", () => {
  it("mapea el límite de emails de Supabase a un mensaje concreto", () => {
    expect(
      mapAuthError({ code: "over_email_send_rate_limit", message: "x" }),
    ).toEqual({
      error: "rate_limited_email",
      detail: "over_email_send_rate_limit",
    });
  });

  it("mapea el modo de prueba de emails a direcciones no autorizadas", () => {
    expect(
      mapAuthError({ code: "email_address_not_authorized", message: "x" })
        .error,
    ).toBe("email_not_authorized");
  });

  it("conserva el código técnico cuando el error no está mapeado", () => {
    expect(mapAuthError({ code: "algo_raro", message: "x" })).toEqual({
      error: "unknown",
      detail: "algo_raro",
    });
  });

  it("usa el mensaje si no hay código", () => {
    expect(mapAuthError({ message: "fallo genérico" })).toEqual({
      error: "unknown",
      detail: "fallo genérico",
    });
  });

  it("reconoce el fallo de envío aunque llegue sin código", () => {
    expect(
      mapAuthError({ message: "Error sending confirmation email" }).error,
    ).toBe("email_send_failed");
  });
});
