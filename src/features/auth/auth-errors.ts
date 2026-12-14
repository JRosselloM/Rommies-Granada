// Traduce errores de Supabase Auth a claves de mensaje comprensibles.
// Las claves se resuelven en messages/es.json bajo auth.errors.
export type AuthErrorInput = {
  code?: string;
  status?: number;
  message: string;
};

export type MappedAuthError = { error: string; detail?: string };

const CODE_MAP: Record<string, string> = {
  over_email_send_rate_limit: "rate_limited_email",
  over_request_rate_limit: "rate_limited",
  email_address_invalid: "email_rejected",
  email_address_not_authorized: "email_not_authorized",
  email_provider_disabled: "email_provider_disabled",
  email_not_confirmed: "email_not_confirmed",
  weak_password: "password_weak",
  user_already_exists: "user_exists",
  email_exists: "user_exists",
  signup_disabled: "signup_disabled",
  unexpected_failure: "email_send_failed",
  invalid_credentials: "invalid_credentials",
  validation_failed: "validation_failed",
  captcha_failed: "captcha_failed",
};

/** Devuelve la clave de error para la UI. Si no la conocemos, incluye el código técnico. */
export function mapAuthError(err: AuthErrorInput): MappedAuthError {
  const key = err.code ? CODE_MAP[err.code] : undefined;
  if (key) return { error: key, detail: err.code };
  // Algunos errores llegan sin código; reconocemos los de envío por el texto.
  if (
    /sending (confirmation|recovery|magic|invite)? ?email|error sending/i.test(
      err.message,
    )
  ) {
    return { error: "email_send_failed", detail: err.code ?? err.message };
  }
  return { error: "unknown", detail: err.code ?? err.message };
}

/** Registra el error completo en el servidor para depurarlo. */
export function logAuthError(context: string, err: AuthErrorInput) {
  console.error(`[auth:${context}]`, {
    code: err.code,
    status: err.status,
    message: err.message,
  });
}
