import { createServerClient } from "@supabase/ssr";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { getSupabaseEnv } from "@/lib/supabase/env";

const intlMiddleware = createIntlMiddleware(routing);

// Rutas sin sesión (sin el prefijo de idioma).
const PUBLIC_AUTH_PAGES = ["/login", "/register", "/forgot-password"];
// Rutas que exigen sesión.
const PROTECTED_PREFIXES = [
  "/app",
  "/matches",
  "/profile",
  "/onboarding",
  "/reset-password",
  "/admin",
  "/owner",
  "/pisos",
];

function stripLocale(pathname: string) {
  const match = pathname.match(/^\/([a-z]{2})(\/.*)?$/);
  return match ? (match[2] ?? "/") : pathname;
}

export default async function proxy(request: NextRequest) {
  // 1. Idioma: redirige /ruta → /es/ruta cuando falta el prefijo.
  const response = intlMiddleware(request);
  if (response.headers.has("location")) return response;

  // 2. Sesión: refresca los tokens de Supabase en cada petición.
  const { url, anonKey } = getSupabaseEnv();
  let sessionResponse = response;
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        sessionResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          sessionResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 3. Protección de rutas según el estado de la sesión.
  const { pathname } = request.nextUrl;
  const locale =
    pathname.match(/^\/([a-z]{2})(\/|$)/)?.[1] ?? routing.defaultLocale;
  const path = stripLocale(pathname);

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
  const isAuthPage = PUBLIC_AUTH_PAGES.includes(path);

  if (isProtected && !user) {
    return redirectTo(request, `/${locale}/login`);
  }
  if (isAuthPage && user) {
    return redirectTo(request, `/${locale}/app`);
  }

  return sessionResponse;
}

function redirectTo(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  return NextResponse.redirect(url);
}

export const config = {
  // Ignora API, assets estáticos y ficheros con extensión.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
