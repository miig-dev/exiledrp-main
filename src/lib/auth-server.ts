import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * Récupère la session utilisateur côté serveur
 * À utiliser UNIQUEMENT dans les Server Components et Server Actions
 */
export const getServerSession = async () => {
  const headersList = await headers();
  const session = await auth.api.getSession({
    headers: headersList,
  });
  return session;
};

/**
 * Récupère l'utilisateur authentifié ou redirige vers la page de connexion
 * À utiliser UNIQUEMENT dans les Server Components et Server Actions
 */
export const getAuthenticatedUser = async () => {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/auth/signin");
  }

  return session.user;
};

/**
 * Vérifie si l'utilisateur a au moins un des rôles requis
 */
export const hasRequiredRole = (
  userRoles: string[],
  requiredRoles: string[]
): boolean => {
  const normalizedUserRoles = userRoles.map((r) => r.toLowerCase());
  return requiredRoles.some((role) =>
    normalizedUserRoles.includes(role.toLowerCase())
  );
};

/**
 * Vérifie les rôles de l'utilisateur et redirige si non autorisé
 * À utiliser dans les layouts/pages protégées par rôle
 */
export const requireRole = async (requiredRoles: string[]) => {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/auth/signin");
  }

  const userRoles = (session.user as { roles?: string[] }).roles ?? [];

  if (!hasRequiredRole(userRoles, requiredRoles)) {
    redirect("/ios");
  }

  return session.user;
};

