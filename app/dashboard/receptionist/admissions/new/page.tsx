"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createAdmission, getGrades, type AdmissionInput, type GuardianInput } from "@/app/actions/admissions";

interface Grade {
  id: string;
  name: string;
  capacity: number;
  current_enrollment: number;
  available_spots: number;
  is_full: boolean;
}

export default function NewAdmissionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [capacityWarning, setCapacityWarning] = useState(false);

  // Student form state
  const [student, setStudent] = useState({
    first_name: "",
    last_name: "",
    middle_name: "",
    date_of_birth: "",
    gender: "male" as "male" | "female" | "other",
    medical_conditions: "",
    allergies: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  });
  const [ageYears, setAgeYears] = useState<number | null>(null);
  const [ageMonths, setAgeMonths] = useState<number | null>(null);
  const [ageLabel, setAgeLabel] = useState<string>("");

  // Guardian form state
  const [guardians, setGuardians] = useState<GuardianInput[]>([
    {
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      phone_alt: "",
      relationship: "parent" as const,
      address: "",
      id_number: "",
      is_primary: true,
    },
  ]);

  // Admission form state
  const [admission, setAdmission] = useState({
    grade_id: "",
    admission_term: "Term 1",
    admission_year: new Date().getFullYear(),
    notes: "",
  });

  useEffect(() => {
    loadGrades();
  }, []);

  useEffect(() => {
    if (student.date_of_birth) {
      const { years, months, label } = computeAge(student.date_of_birth);
      setAgeYears(years);
      setAgeMonths(months);
      setAgeLabel(label);
    } else {
      setAgeYears(null);
      setAgeMonths(null);
      setAgeLabel("");
    }
  }, [student.date_of_birth]);

  const computeAge = (dob: string) => {
    const birth = new Date(dob);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const labelParts: string[] = [];
    if (years > 0) labelParts.push(`${years} year${years === 1 ? "" : "s"}`);
    if (months > 0) labelParts.push(`${months} month${months === 1 ? "" : "s"}`);
    const label = labelParts.length ? labelParts.join(" ") : "0 months";
    return { years, months, label };
  };

  const loadGrades = async () => {
    const result = await getGrades();
    if (result.success && result.data) {
      setGrades(result.data);
    }
  };

  const addGuardian = () => {
    setGuardians([
      ...guardians,
      {
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        phone_alt: "",
        relationship: "parent",
        address: "",
        id_number: "",
        is_primary: false,
      },
    ]);
  };

  const removeGuardian = (index: number) => {
    if (guardians.length > 1) {
      setGuardians(guardians.filter((_, i) => i !== index));
    }
  };

  const updateGuardian = (index: number, field: keyof GuardianInput, value: string | boolean) => {
    const updated = [...guardians];
    updated[index] = { ...updated[index], [field]: value };
    setGuardians(updated);
  };

  const setPrimaryGuardian = (index: number) => {
    const updated = guardians.map((g, i) => ({
      ...g,
      is_primary: i === index,
    }));
    setGuardians(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Validation
    if (!student.first_name || !student.last_name || !student.date_of_birth) {
      setError("Please fill in all required student fields");
      setLoading(false);
      return;
    }

    if (!admission.grade_id) {
      setError("Please select a grade");
      setLoading(false);
      return;
    }

    const validGuardians = guardians.filter(
      (g) => g.first_name && g.last_name && g.phone
    );

    if (validGuardians.length === 0) {
      setError("Please add at least one guardian with name and phone");
      setLoading(false);
      return;
    }

    const hasPrimary = validGuardians.some((g) => g.is_primary);
    if (!hasPrimary) {
      setError("Please mark at least one guardian as primary");
      setLoading(false);
      return;
    }

    // Check capacity
    const selectedGrade = grades.find((g) => g.id === admission.grade_id);
    if (selectedGrade?.is_full) {
      setCapacityWarning(true);
      const proceed = window.confirm(
        `Warning: ${selectedGrade.name} is at full capacity (${selectedGrade.current_enrollment}/${selectedGrade.capacity}). Do you want to proceed anyway?`
      );
      if (!proceed) {
        setLoading(false);
        return;
      }
    }

    // Validate age calculation
    if (ageYears === null || ageMonths === null) {
      setError("Please enter a valid date of birth");
      setLoading(false);
      return;
    }

    const admissionData: AdmissionInput = {
      student: {
        first_name: student.first_name.trim(),
        last_name: student.last_name.trim(),
        middle_name: student.middle_name?.trim() || undefined,
        date_of_birth: new Date(student.date_of_birth).toISOString().split("T")[0],
        gender: student.gender,
        age_years: ageYears,
        age_months: ageMonths,
        medical_conditions: student.medical_conditions?.trim() || undefined,
        allergies: student.allergies?.trim() || undefined,
        emergency_contact_name: student.emergency_contact_name?.trim() || undefined,
        emergency_contact_phone: student.emergency_contact_phone?.trim() || undefined,
      },
      guardians: validGuardians.map(g => ({
        ...g,
        first_name: g.first_name.trim(),
        last_name: g.last_name.trim(),
        email: g.email?.trim() || undefined,
        phone: g.phone.trim(),
        phone_alt: g.phone_alt?.trim() || undefined,
        address: g.address?.trim() || undefined,
        id_number: g.id_number?.trim() || undefined,
      })),
      grade_id: admission.grade_id,
      admission_term: admission.admission_term,
      admission_year: admission.admission_year,
      notes: admission.notes && admission.notes.trim() ? admission.notes.trim() : undefined,
    };

    try {
      const result = await createAdmission(admissionData);

      if (result.success) {
        setSuccess(true);
        setLoading(false);
        if (result.capacity_warning) {
          setCapacityWarning(true);
        }
        setTimeout(() => {
          router.push("/dashboard/receptionist");
          router.refresh();
        }, 2000);
      } else {
        const errorMsg = result.error || "Failed to create admission";
        console.error("Admission creation failed:", { result, admissionData: { grade_id: admissionData.grade_id, student_name: `${admissionData.student.first_name} ${admissionData.student.last_name}` } });
        setError(errorMsg);
        setLoading(false);
      }
    } catch (err) {
      console.error("Admission submission error:", err);
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-green-50 border border-green-200 text-green-800 px-6 py-4 rounded-lg">
          <h2 className="text-xl font-bold mb-2">Admission Successful!</h2>
          <p>Student has been successfully admitted.</p>
          {capacityWarning && (
            <p className="mt-2 text-yellow-700">
              ⚠ Note: The selected grade is at full capacity.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">New Admission</h1>
        <p className="text-gray-600 mt-2">Register a new student</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Student Information */}
        <section className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Student Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.first_name}
                onChange={(e) =>
                  setStudent({ ...student, first_name: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.last_name}
                onChange={(e) =>
                  setStudent({ ...student, last_name: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Middle Name
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.middle_name}
                onChange={(e) =>
                  setStudent({ ...student, middle_name: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                max={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.date_of_birth}
                onChange={(e) =>
                  setStudent({ ...student, date_of_birth: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Age (calculated)
              </label>
              <input
                type="text"
                readOnly
                value={ageLabel || "Select date of birth"}
                className="w-full px-3 py-2 border border-gray-200 rounded-md bg-gray-50 text-gray-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.gender}
                onChange={(e) =>
                  setStudent({
                    ...student,
                    gender: e.target.value as "male" | "female" | "other",
                  })
                }
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Medical Conditions
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.medical_conditions}
                onChange={(e) =>
                  setStudent({ ...student, medical_conditions: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Allergies
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.allergies}
                onChange={(e) =>
                  setStudent({ ...student, allergies: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Emergency Contact Name
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.emergency_contact_name}
                onChange={(e) =>
                  setStudent({
                    ...student,
                    emergency_contact_name: e.target.value,
                  })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Emergency Contact Phone
              </label>
              <input
                type="tel"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={student.emergency_contact_phone}
                onChange={(e) =>
                  setStudent({
                    ...student,
                    emergency_contact_phone: e.target.value,
                  })
                }
              />
            </div>
          </div>
        </section>

        {/* Guardians */}
        <section className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Guardians</h2>
            <button
              type="button"
              onClick={addGuardian}
              className="text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              + Add Guardian
            </button>
          </div>
          {guardians.map((guardian, index) => (
            <div key={index} className="mb-6 p-4 border border-gray-200 rounded">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-medium">Guardian {index + 1}</h3>
                <div className="flex gap-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={guardian.is_primary}
                      onChange={() => setPrimaryGuardian(index)}
                      className="mr-2"
                    />
                    <span className="text-sm">Primary</span>
                  </label>
                  {guardians.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeGuardian(index)}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required={index === 0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.first_name}
                    onChange={(e) =>
                      updateGuardian(index, "first_name", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Last Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required={index === 0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.last_name}
                    onChange={(e) =>
                      updateGuardian(index, "last_name", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required={index === 0}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.phone}
                    onChange={(e) =>
                      updateGuardian(index, "phone", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.email}
                    onChange={(e) =>
                      updateGuardian(index, "email", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Relationship <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.relationship}
                    onChange={(e) =>
                      updateGuardian(
                        index,
                        "relationship",
                        e.target.value as GuardianInput["relationship"]
                      )
                    }
                  >
                    <option value="parent">Parent</option>
                    <option value="guardian">Guardian</option>
                    <option value="relative">Relative</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ID Number
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={guardian.id_number}
                    onChange={(e) =>
                      updateGuardian(index, "id_number", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Admission Details */}
        <section className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Admission Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Grade <span className="text-red-500">*</span>
              </label>
              <select
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={admission.grade_id}
                onChange={(e) =>
                  setAdmission({ ...admission, grade_id: e.target.value })
                }
              >
                <option value="">Select Grade</option>
                {grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>
                    {grade.name} (
                    {grade.is_full
                      ? `Full - ${grade.current_enrollment}/${grade.capacity}`
                      : `${grade.available_spots} spots available`}
                    )
                  </option>
                ))}
              </select>
              {admission.grade_id && (
                <p className="mt-1 text-sm text-gray-600">
                  {(() => {
                    const selected = grades.find(
                      (g) => g.id === admission.grade_id
                    );
                    return selected
                      ? `${selected.current_enrollment}/${selected.capacity} enrolled`
                      : "";
                  })()}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Term <span className="text-red-500">*</span>
              </label>
              <select
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={admission.admission_term}
                onChange={(e) =>
                  setAdmission({ ...admission, admission_term: e.target.value })
                }
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min={2020}
                max={2100}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={admission.admission_year}
                onChange={(e) =>
                  setAdmission({
                    ...admission,
                    admission_year: parseInt(e.target.value),
                  })
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={admission.notes}
                onChange={(e) =>
                  setAdmission({ ...admission, notes: e.target.value })
                }
              />
            </div>
          </div>
        </section>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Processing..." : "Submit Admission"}
            </button>
        </div>
      </form>
    </div>
  );
}

