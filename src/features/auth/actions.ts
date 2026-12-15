"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { logAuthError, mapAuthError } from "./auth-errors";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type AuthFormState,
} from "./schemas";

function getLocaleFrom(formData: FormData) {
  const value = String(formData.get("locale") ?? "");
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale;
}

/** URL pública de la app: NEXT_PUBLIC_SITE_URL o el host de la petición. */
async function getSiteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

/** Convierte errores de validación de Zod en la clave de error del formulario. */
function firstIssue(issues: { message: string }[]): AuthFormState {
  return { status: "error", error: issues[0]?.message ?? "invalid_input" };
}

export async function registerAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = getLocaleFrom(formData);
  const parsed = registerSchema.safeParse({
    role: formData.get("role"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return firstIssue(parsed.error.issues);

  const siteUrl = await getSiteUrl();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // El rol va en el token de sesión: las políticas de pisos lo comprueban con is_owner().
      data: { full_name: parsed.data.name, role: parsed.data.role },
      emailRedirectTo: `${siteUrl}/${locale}/auth/callback?next=/app`,
    },
  });

  if (error) {
    logAuthError("signup", error);
    return { status: "error", ...mapAuthError(error) };
  }

  // Con la confirmación de correo desactivada, Supabase devuelve sesión y entramos directamente.
  if (data.session) {
    redirect(`/${locale}/app`);
  }

  // Con la confirmación activada, pedimos revisar el correo.
  // Supabase no devuelve identidades si el correo ya existe; no lo revelamos.
  return { status: "success", message: "check_email" };
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = getLocaleFrom(formData);
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return firstIssue(parsed.error.issues);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    logAuthError("login", error);
    return { status: "error", ...mapAuthError(error) };
  }

  redirect(`/${locale}/app`);
}

export async function forgotPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = getLocaleFrom(formData);
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) return firstIssue(parsed.error.issues);

  const siteUrl = await getSiteUrl();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${siteUrl}/${locale}/auth/callback?next=/reset-password`,
    },
  );
  if (error) {
    logAuthError("forgot", error);
    return { status: "error", ...mapAuthError(error) };
  }

  // Respuesta genérica: no revela si el correo tiene cuenta.
  return { status: "success", message: "reset_sent" };
}

export async function resetPasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const locale = getLocaleFrom(formData);
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
  });
  if (!parsed.success) return firstIssue(parsed.error.issues);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    logAuthError("reset", error);
    return { status: "error", ...mapAuthError(error) };
  }

  redirect(`/${locale}/app`);
}

export async function signOutAction(formData: FormData) {
  const locale = getLocaleFrom(formData);
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${locale}/login`);
}
