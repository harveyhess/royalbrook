"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getAdmissionById, type AdmissionDetail } from "@/app/actions/admissions";

export default function AdmissionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const admissionId = params.id as string;

  const [admission, setAdmission] = useState<AdmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatAge = (detail: AdmissionDetail) => {
    const y = detail.student.age_years ?? null;
    const m = detail.student.age_months ?? null;
    if (y === null || m === null) return null;
    const parts: string[] = [];
    if (y > 0) parts.push(`${y} year${y === 1 ? "" : "s"}`);
    if (m > 0) parts.push(`${m} month${m === 1 ? "" : "s"}`);
    return parts.length ? parts.join(" ") : "0 months";
  };

  useEffect(() => {
    if (admissionId) {
      loadAdmission();
    }
  }, [admissionId]);

  const loadAdmission = async () => {
    setLoading(true);
    setError(null);

    const result = await getAdmissionById(admissionId);

    if (result.success && result.data) {
      setAdmission(result.data);
    } else {
      setError(result.error || "Failed to load admission");
    }

    setLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      case "withdrawn":
        return "bg-red-100 text-red-800";
      case "suspended":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <p className="text-gray-600">Loading admission details...</p>
        </div>
      </div>
    );
  }

  if (error || !admission) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error || "Admission not found"}
        </div>
        <Link
          href="/dashboard/admissions"
          className="text-blue-600 hover:text-blue-800"
        >
          ← Back to Admissions
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <Link
            href="/dashboard/admissions"
            className="text-blue-600 hover:text-blue-800 mb-2 inline-block"
          >
            ← Back to Admissions
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            Admission Details
          </h1>
          <p className="text-gray-600 mt-2">Student ID: {admission.student_id}</p>
        </div>
        <span
          className={`px-3 py-1 text-sm font-semibold rounded-full ${getStatusColor(
            admission.status
          )}`}
        >
          {admission.status.toUpperCase()}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Student Information */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Student Information</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm font-medium text-gray-500">Student ID</dt>
              <dd className="mt-1 text-sm text-gray-900 font-mono">
                {admission.student_id}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Full Name</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {[
                  admission.student.first_name,
                  admission.student.middle_name,
                  admission.student.last_name,
                ]
                  .filter(Boolean)
                  .join(" ")}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Date of Birth</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(admission.student.date_of_birth).toLocaleDateString()}
                {formatAge(admission) && (
                  <span className="text-gray-500 ml-2">
                    ({formatAge(admission)})
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Gender</dt>
              <dd className="mt-1 text-sm text-gray-900 capitalize">
                {admission.student.gender}
              </dd>
            </div>
            {admission.student.medical_conditions && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Medical Conditions
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {admission.student.medical_conditions}
                </dd>
              </div>
            )}
            {admission.student.allergies && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Allergies</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {admission.student.allergies}
                </dd>
              </div>
            )}
            {admission.student.emergency_contact_name && (
              <div>
                <dt className="text-sm font-medium text-gray-500">
                  Emergency Contact
                </dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {admission.student.emergency_contact_name}
                  {admission.student.emergency_contact_phone && (
                    <span className="text-gray-500 ml-2">
                      - {admission.student.emergency_contact_phone}
                    </span>
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {/* Admission Information */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Admission Information</h2>
          <dl className="space-y-3">
            <div>
              <dt className="text-sm font-medium text-gray-500">Grade</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {admission.grade.name}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Term</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {admission.admission_term}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Academic Year
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {admission.admission_year}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Admission Date
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {new Date(admission.admission_date).toLocaleDateString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Status</dt>
              <dd className="mt-1">
                <span
                  className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                    admission.status
                  )}`}
                >
                  {admission.status}
                </span>
              </dd>
            </div>
            {admission.notes && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Notes</dt>
                <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">
                  {admission.notes}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">Created</dt>
              <dd className="mt-1 text-sm text-gray-500">
                {new Date(admission.created_at).toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>

        {/* Guardians */}
        <div className="bg-white p-6 rounded-lg shadow lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Guardians</h2>
          {admission.guardians.length === 0 ? (
            <p className="text-gray-500 text-sm">No guardians registered</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {admission.guardians.map((guardian, index) => (
                <div
                  key={guardian.id || index}
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-medium text-gray-900">
                      {guardian.first_name} {guardian.last_name}
                    </h3>
                    {guardian.is_primary && (
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        Primary
                      </span>
                    )}
                  </div>
                  <dl className="space-y-1 text-sm">
                    <div>
                      <dt className="text-gray-500">Relationship</dt>
                      <dd className="text-gray-900 capitalize">
                        {guardian.relationship}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Phone</dt>
                      <dd className="text-gray-900">{guardian.phone}</dd>
                    </div>
                    {guardian.phone_alt && (
                      <div>
                        <dt className="text-gray-500">Alternate Phone</dt>
                        <dd className="text-gray-900">{guardian.phone_alt}</dd>
                      </div>
                    )}
                    {guardian.email && (
                      <div>
                        <dt className="text-gray-500">Email</dt>
                        <dd className="text-gray-900">{guardian.email}</dd>
                      </div>
                    )}
                    {guardian.id_number && (
                      <div>
                        <dt className="text-gray-500">ID Number</dt>
                        <dd className="text-gray-900">{guardian.id_number}</dd>
                      </div>
                    )}
                    {guardian.address && (
                      <div>
                        <dt className="text-gray-500">Address</dt>
                        <dd className="text-gray-900">{guardian.address}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

