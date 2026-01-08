import { createClient } from "@/lib/supabase/server";
import { getUserRole, type UserRole } from "./roles";

export interface AuthenticatedUser {
  id: string;
  email: string | undefined;
  role: UserRole | null;
}

/**
 * Get authenticated user with role information
 * Server-side only
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const role = getUserRole(user);

  return {
    id: user.id,
    email: user.email,
    role,
  };
}

