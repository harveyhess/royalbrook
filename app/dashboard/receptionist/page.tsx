import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedUser } from "@/lib/auth/get-user";
import { ROLES } from "@/lib/auth/roles";

export default async function ReceptionistDashboardPage() {
  const user = await getAuthenticatedUser();

  if (!user || user.role !== ROLES.RECEPTIONIST) {
    redirect("/auth/login");
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Receptionist Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome, {user.email}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">New Admission</h2>
          <p className="text-gray-600 mb-4">Register a new student</p>
          <Link
            href="/dashboard/receptionist/admissions/new"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Start Admission
          </Link>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">View Admissions</h2>
          <p className="text-gray-600 mb-4">View all active admissions</p>
          <Link
            href="/dashboard/admissions"
            className="inline-block bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            View Admissions
          </Link>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Record Payment</h2>
          <p className="text-gray-600 mb-4">Process fee payments</p>
          <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
            Record Payment
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">View Students</h2>
          <p className="text-gray-600 mb-4">Search and view student records</p>
          <button className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700">
            View Students
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-2">Payment History</h2>
          <p className="text-gray-600 mb-4">View payment records</p>
          <button className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700">
            View Payments
          </button>
        </div>
      </div>
    </div>
  );
}

