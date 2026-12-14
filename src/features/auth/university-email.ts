// Dominios de correo aceptados para registrarse.
// PENDIENTE DE CONFIRMAR: revisar con la UGR los dominios de alumnado.
export const UNIVERSITY_DOMAINS = ["ugr.es", "correo.ugr.es"] as const;

/** Devuelve true si el correo pertenece a un dominio universitario permitido. */
export function isUniversityEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at < 1) return false;

  const domain = normalized.slice(at + 1);
  return UNIVERSITY_DOMAINS.some(
    (allowed) => domain === allowed || domain.endsWith(`.${allowed}`),
  );
}
