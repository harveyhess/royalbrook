import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/get-user";
import { ROLES } from "@/lib/auth/roles";

export default async function DashboardPage() {
  const user = await getAuthenticatedUser();

  if (!user || !user.role) {
    redirect("/auth/login");
  }

  // Redirect based on role
  if (user.role === ROLES.ADMIN) {
    redirect("/dashboard/admin");
  } else if (user.role === ROLES.RECEPTIONIST) {
    redirect("/dashboard/receptionist");
  }

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
      <p>Loading...</p>
    </div>
  );
}

