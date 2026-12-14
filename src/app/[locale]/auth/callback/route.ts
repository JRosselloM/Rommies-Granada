import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";

// Destino tras confirmar el email o abrir el enlace de recuperación.
// Solo permitimos rutas internas para evitar redirecciones abiertas.
const ALLOWED_NEXT = ["/app", "/reset-password"];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next") ?? "/app";
  const next = ALLOWED_NEXT.includes(requestedNext) ? requestedNext : "/app";
  const safeLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}/${safeLocale}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/${safeLocale}/login?error=auth_callback`,
  );
}
