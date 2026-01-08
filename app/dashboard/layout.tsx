import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth/get-user";
import { ROLES } from "@/lib/auth/roles";
import DashboardNav from "@/components/dashboard/DashboardNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/auth/login");
  }

  if (!user.role) {
    redirect("/auth/login");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNav user={user} />
      <main className="p-4 md:p-6 lg:p-8">{children}</main>
    </div>
  );
}

