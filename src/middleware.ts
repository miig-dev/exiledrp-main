import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Middleware Next.js - Edge Runtime
 *
 * IMPORTANT: Ce middleware s'exécute dans l'Edge Runtime.
 * Prisma Client n'est PAS compatible avec l'Edge Runtime.
 * On utilise donc une validation basée sur les cookies de session.
 */

const PROTECTED_ROUTES = ["/ios", "/dashboard", "/profile", "/staff"];

const ROLE_ROUTES: Record<string, string[]> = {
  "/ios/direction": ["direction"],
  "/ios/gestion": ["gestion", "direction"],
  "/ios/staff-center": ["staff", "gestion", "direction"],
};

const addSecurityHeaders = (response: NextResponse): void => {
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://cdn.discordapp.com; connect-src 'self'; font-src 'self' https://fonts.gstatic.com; frame-ancestors 'none';"
  );
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "geolocation=(), microphone=(), camera=()"
  );
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
};

const isProtectedRoute = (pathname: string): boolean => {
  return PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
};

const getRequiredRoles = (pathname: string): string[] | null => {
  for (const [route, roles] of Object.entries(ROLE_ROUTES)) {
    if (pathname.startsWith(route)) {
      return roles;
    }
  }
  return null;
};

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const { pathname } = request.nextUrl;

  // Ajouter les headers de sécurité à toutes les réponses
  addSecurityHeaders(response);

  // Vérifier si la route est protégée
  if (!isProtectedRoute(pathname)) {
    return response;
  }

  // Vérifier la présence du cookie de session Better Auth
  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  if (!sessionToken) {
    return NextResponse.redirect(new URL("/auth/signin", request.url));
  }

  // Pour les routes avec restriction de rôles, on délègue la vérification
  // aux Server Components/Server Actions qui ont accès à Prisma
  const requiredRoles = getRequiredRoles(pathname);

  if (requiredRoles) {
    // On ajoute un header pour indiquer les rôles requis
    // La vérification complète se fera côté serveur dans le layout/page
    response.headers.set("x-required-roles", requiredRoles.join(","));
  }

  return response;
}

export const config = {
  matcher: [
    // Routes protégées
    "/dashboard/:path*",
    "/ios/:path*",
    "/profile/:path*",
    "/staff/:path*",
    // Exclure les routes d'authentification et les assets
    "/((?!api|auth/callback|auth/signin|_next/static|_next/image|favicon.ico|.*\\..*$).*)",
  ],
};
