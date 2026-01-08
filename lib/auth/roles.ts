/**
 * User roles in the system
 * These roles are enforced server-side via RLS policies
 */
export type UserRole = "admin" | "receptionist" | "system";

export const ROLES = {
  ADMIN: "admin" as const,
  RECEPTIONIST: "receptionist" as const,
  SYSTEM: "system" as const,
} as const;

/**
 * Check if user has required role
 * This is a client-side check for UI purposes only.
 * Actual authorization is enforced server-side via RLS.
 */
export function hasRole(userRole: string | null | undefined, requiredRole: UserRole): boolean {
  if (!userRole) return false;
  
  // Admin has access to everything
  if (userRole === ROLES.ADMIN) return true;
  
  // System role is restricted
  if (requiredRole === ROLES.SYSTEM) return userRole === ROLES.SYSTEM;
  
  // Receptionist can only access receptionist routes
  if (requiredRole === ROLES.RECEPTIONIST) {
    return userRole === ROLES.RECEPTIONIST || userRole === ROLES.ADMIN;
  }
  
  return userRole === requiredRole;
}

/**
 * Get user role from Supabase user metadata
 */
export function getUserRole(user: { user_metadata?: Record<string, unknown> } | null): UserRole | null {
  if (!user?.user_metadata?.role) return null;
  const role = user.user_metadata.role as string;
  if (role === ROLES.ADMIN || role === ROLES.RECEPTIONIST || role === ROLES.SYSTEM) {
    return role as UserRole;
  }
  return null;
}

