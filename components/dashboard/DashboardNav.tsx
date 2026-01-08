"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { AuthenticatedUser } from "@/lib/auth/get-user";
import { ROLES } from "@/lib/auth/roles";

interface DashboardNavProps {
  user: AuthenticatedUser;
}

export default function DashboardNav({ user }: DashboardNavProps) {
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  const getDashboardTitle = () => {
    if (user.role === ROLES.ADMIN) return "Admin Dashboard";
    if (user.role === ROLES.RECEPTIONIST) return "Receptionist Dashboard";
    return "Dashboard";
  };

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-6">
            <h1 className="text-xl font-bold text-gray-900">
              {getDashboardTitle()}
            </h1>
            <div className="hidden md:flex items-center space-x-4">
              <Link
                href="/dashboard/admissions"
                className="text-sm text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md hover:bg-gray-100"
              >
                Admissions
              </Link>
              {user.role === ROLES.RECEPTIONIST && (
                <Link
                  href="/dashboard/receptionist/admissions/new"
                  className="text-sm text-gray-700 hover:text-gray-900 px-3 py-2 rounded-md hover:bg-gray-100"
                >
                  New Admission
                </Link>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">{user.email}</span>
            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

