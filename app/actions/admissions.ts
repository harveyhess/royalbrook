"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/auth/get-user";
import { ROLES } from "@/lib/auth/roles";

export interface GuardianInput {
  first_name: string;
  last_name: string;
  email?: string;
  phone: string;
  phone_alt?: string;
  relationship: "parent" | "guardian" | "relative" | "other";
  address?: string;
  id_number?: string;
  is_primary: boolean;
}

export interface AdmissionInput {
  student: {
    first_name: string;
    last_name: string;
    middle_name?: string;
    date_of_birth: string; // ISO date string
    gender: "male" | "female" | "other";
    age_years: number;
    age_months: number;
    medical_conditions?: string;
    allergies?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
  };
  guardians: GuardianInput[];
  grade_id: string;
  admission_term: string;
  admission_year: number;
  notes?: string;
}

export interface AdmissionResult {
  success: boolean;
  student_id?: string;
  admission_id?: string;
  error?: string;
  capacity_warning?: boolean;
  current_enrollment?: number;
  capacity?: number;
}

/**
 * Create a new admission
 * Server-side action with role enforcement
 */
export async function createAdmission(
  input: AdmissionInput
): Promise<AdmissionResult> {
  try {
    const user = await getAuthenticatedUser();

    if (!user || user.role !== ROLES.RECEPTIONIST && user.role !== ROLES.ADMIN) {
      return {
        success: false,
        error: "Unauthorized: Only receptionists and admins can create admissions",
      };
    }

    const supabase = await createClient();
    const adminClient = createAdminClient();

    // Validate grade exists and check capacity
    const { data: grade, error: gradeError } = await supabase
      .from("grades")
      .select("id, name, capacity, current_enrollment")
      .eq("id", input.grade_id)
      .is("deleted_at", null)
      .single();

    if (gradeError || !grade) {
      console.error("Grade validation error:", gradeError);
      return {
        success: false,
        error: `Invalid grade selected${gradeError ? `: ${gradeError.message} (Code: ${gradeError.code})` : ". Grade may not exist or you may not have permission to access it."}`,
      };
    }

    const capacityWarning =
      grade.current_enrollment >= grade.capacity;

    // Generate student ID server-side (atomic)
    const { data: studentIdData, error: studentIdError } = await adminClient.rpc(
      "generate_student_id",
      {
        p_grade_id: input.grade_id,
        p_admission_year: input.admission_year,
      }
    );

    if (studentIdError || !studentIdData) {
      return {
        success: false,
        error: "Failed to generate student ID",
      };
    }

    const studentId = studentIdData as string;

    // Create student record
    const { data: student, error: studentError } = await supabase
      .from("students")
      .insert({
        student_id: studentId,
        first_name: input.student.first_name,
        last_name: input.student.last_name,
        middle_name: input.student.middle_name,
        date_of_birth: input.student.date_of_birth,
        gender: input.student.gender,
        age_years: input.student.age_years,
        age_months: input.student.age_months,
        medical_conditions: input.student.medical_conditions,
        allergies: input.student.allergies,
        emergency_contact_name: input.student.emergency_contact_name,
        emergency_contact_phone: input.student.emergency_contact_phone,
      })
      .select()
      .single();

    if (studentError || !student) {
      return {
        success: false,
        error: `Failed to create student: ${studentError?.message}`,
      };
    }

    // Create guardians
    const guardianIds: string[] = [];
    for (const guardianInput of input.guardians) {
      const { data: guardian, error: guardianError } = await supabase
        .from("guardians")
        .insert({
          first_name: guardianInput.first_name,
          last_name: guardianInput.last_name,
          email: guardianInput.email,
          phone: guardianInput.phone,
          phone_alt: guardianInput.phone_alt,
          relationship: guardianInput.relationship,
          address: guardianInput.address,
          id_number: guardianInput.id_number,
        })
        .select()
        .single();

      if (guardianError || !guardian) {
        // Rollback: delete student if guardian creation fails
        await supabase.from("students").delete().eq("id", student.id);
        return {
          success: false,
          error: `Failed to create guardian: ${guardianError?.message}`,
        };
      }

      guardianIds.push(guardian.id);
    }

    // Link students to guardians
    for (let i = 0; i < input.guardians.length; i++) {
      const { error: linkError } = await supabase
        .from("student_guardians")
        .insert({
          student_id: student.id,
          guardian_id: guardianIds[i],
          is_primary: input.guardians[i].is_primary,
        });

      if (linkError) {
        // Rollback: delete student and guardians
        await supabase.from("students").delete().eq("id", student.id);
        await supabase.from("guardians").delete().in("id", guardianIds);
        return {
          success: false,
          error: `Failed to link guardian: ${linkError.message}`,
        };
      }
    }

    // Create admission record
    const { data: admission, error: admissionError } = await supabase
      .from("admissions")
      .insert({
        student_id: student.id,
        grade_id: input.grade_id,
        admission_term: input.admission_term,
        admission_year: input.admission_year,
        notes: input.notes,
        admitted_by: user.id,
      })
      .select()
      .single();

    if (admissionError || !admission) {
      // Rollback: delete student, guardians, and links
      await supabase.from("students").delete().eq("id", student.id);
      await supabase.from("guardians").delete().in("id", guardianIds);
      await supabase
        .from("student_guardians")
        .delete()
        .eq("student_id", student.id);
      return {
        success: false,
        error: `Failed to create admission: ${admissionError?.message}`,
      };
    }

    return {
      success: true,
      student_id: studentId,
      admission_id: admission.id,
      capacity_warning: capacityWarning,
      current_enrollment: grade.current_enrollment + 1,
      capacity: grade.capacity,
    };
  } catch (error) {
    console.error("Admission creation error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Get available grades with capacity info
 */
export async function getGrades() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("grades")
      .select("id, name, capacity, current_enrollment, display_order")
      .is("deleted_at", null)
      .order("display_order", { ascending: true });

    if (error) {
      return { success: false, error: error.message, data: null };
    }

    return {
      success: true,
      data: data?.map((grade) => ({
        ...grade,
        available_spots: grade.capacity - grade.current_enrollment,
        is_full: grade.current_enrollment >= grade.capacity,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      data: null,
    };
  }
}

export interface AdmissionListItem {
  id: string;
  student_id: string;
  student_name: string;
  grade_name: string;
  admission_term: string;
  admission_year: number;
  admission_date: string;
  status: string;
  created_at: string;
  student_age_years?: number | null;
  student_age_months?: number | null;
  student_age_label?: string | null;
}

export interface GetAdmissionsParams {
  search?: string;
  grade_id?: string;
  status?: string;
  year?: number;
  term?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get list of admissions with filters
 * Role-based: Admin sees all, Receptionist sees active only
 */
export async function getAdmissions(params: GetAdmissionsParams = {}) {
  try {
    const user = await getAuthenticatedUser();

    if (!user || (user.role !== ROLES.RECEPTIONIST && user.role !== ROLES.ADMIN)) {
      return {
        success: false,
        error: "Unauthorized",
        data: null,
        count: 0,
      };
    }

    const supabase = await createClient();
    let query = supabase
      .from("admissions")
      .select(
        `
        id,
        student_id,
        admission_term,
        admission_year,
        admission_date,
        status,
        created_at,
        students!inner(
          id,
          student_id,
          first_name,
          last_name,
          middle_name,
          age_years,
          age_months
        ),
        grades!inner(
          id,
          name
        )
      `,
        { count: "exact" }
      )
      .is("deleted_at", null);

    // Apply filters
    if (params.search) {
      query = query.or(
        `students.first_name.ilike.%${params.search}%,students.last_name.ilike.%${params.search}%,students.student_id.ilike.%${params.search}%`
      );
    }

    if (params.grade_id) {
      query = query.eq("grade_id", params.grade_id);
    }

    if (params.status) {
      query = query.eq("status", params.status);
    }

    if (params.year) {
      query = query.eq("admission_year", params.year);
    }

    if (params.term) {
      query = query.eq("admission_term", params.term);
    }

    // Receptionist can only see active admissions
    if (user.role === ROLES.RECEPTIONIST) {
      query = (query as any).eq("status", "active");
    }

    // Ordering
    query = query.order("created_at", { ascending: false });

    // Pagination
    if (params.limit) {
      query = query.limit(params.limit);
    }
    if (params.offset) {
      query = query.range(params.offset, params.offset + (params.limit || 50) - 1);
    }

    const { data, error, count } = await query;

    if (error) {
      return {
        success: false,
        error: error.message,
        data: null,
        count: 0,
      };
    }

    const admissions: AdmissionListItem[] =
      data?.map((admission: any) => {
        const student = admission.students;
        const grade = admission.grades;
        const studentName = [
          student.first_name,
          student.middle_name,
          student.last_name,
        ]
          .filter(Boolean)
          .join(" ");

        return {
          id: admission.id,
          student_id: student.student_id,
          student_name: studentName,
          grade_name: grade.name,
          admission_term: admission.admission_term,
          admission_year: admission.admission_year,
          admission_date: admission.admission_date,
          status: admission.status,
          created_at: admission.created_at,
          student_age_years: student.age_years ?? null,
          student_age_months: student.age_months ?? null,
          student_age_label:
            student.age_years != null && student.age_months != null
              ? `${student.age_years}y ${student.age_months}m`
              : null,
        };
      }) || [];

    return {
      success: true,
      data: admissions,
      count: count || 0,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      data: null,
      count: 0,
    };
  }
}

export interface AdmissionDetail {
  id: string;
  student_id: string;
  student: {
    id: string;
    student_id: string;
    first_name: string;
    last_name: string;
    middle_name?: string;
    date_of_birth: string;
    age?: number;
    age_years?: number | null;
    age_months?: number | null;
    gender: string;
    medical_conditions?: string;
    allergies?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
  };
  grade: {
    id: string;
    name: string;
  };
  admission_term: string;
  admission_year: number;
  admission_date: string;
  status: string;
  notes?: string;
  admitted_by?: string;
  created_at: string;
  guardians: Array<{
    id: string;
    first_name: string;
    last_name: string;
    email?: string;
    phone: string;
    phone_alt?: string;
    relationship: string;
    address?: string;
    id_number?: string;
    is_primary: boolean;
  }>;
}

/**
 * Get single admission by ID with full details
 */
export async function getAdmissionById(admissionId: string) {
  try {
    const user = await getAuthenticatedUser();

    if (!user || (user.role !== ROLES.RECEPTIONIST && user.role !== ROLES.ADMIN)) {
      return {
        success: false,
        error: "Unauthorized",
        data: null,
      };
    }

    const supabase = await createClient();
    let query = supabase
      .from("admissions")
      .select(
        `
        id,
        student_id,
        admission_term,
        admission_year,
        admission_date,
        status,
        notes,
        admitted_by,
        created_at,
        students!inner(*),
        grades!inner(*)
      `
      )
      .eq("id", admissionId)
      .is("deleted_at", null);

    // Receptionist can only see active admissions
    if (user.role === ROLES.RECEPTIONIST) {
      query = query.eq("status", "active");
    }

    const { data: admission, error } = await query.single();

    if (error || !admission) {
      return {
        success: false,
        error: error?.message || "Admission not found",
        data: null,
      };
    }

    // Get guardians for this student
    const admissionStudent: any = admission.students;
    const admissionGrade: any = admission.grades;

    const { data: guardiansData, error: guardiansError } = await supabase
      .from("student_guardians")
      .select(
        `
        is_primary,
        guardians(*)
      `
      )
      .eq("student_id", admissionStudent.id);

    if (guardiansError) {
      return {
        success: false,
        error: "Failed to fetch guardians",
        data: null,
      };
    }

    const guardians = guardiansData?.map((sg: any) => ({
      ...sg.guardians,
      is_primary: sg.is_primary,
    })) || [];

    const detail: AdmissionDetail = {
      id: admission.id,
      student_id: admissionStudent.student_id,
      student: {
        id: admissionStudent.id,
        student_id: admissionStudent.student_id,
        first_name: admissionStudent.first_name,
        last_name: admissionStudent.last_name,
        middle_name: admissionStudent.middle_name,
        date_of_birth: admissionStudent.date_of_birth,
        age: admissionStudent.age,
        age_years: admissionStudent.age_years,
        age_months: admissionStudent.age_months,
        gender: admissionStudent.gender,
        medical_conditions: admissionStudent.medical_conditions,
        allergies: admissionStudent.allergies,
        emergency_contact_name: admissionStudent.emergency_contact_name,
        emergency_contact_phone: admissionStudent.emergency_contact_phone,
      },
      grade: {
        id: admissionGrade.id,
        name: admissionGrade.name,
      },
      admission_term: admission.admission_term,
      admission_year: admission.admission_year,
      admission_date: admission.admission_date,
      status: admission.status,
      notes: admission.notes,
      admitted_by: admission.admitted_by,
      created_at: admission.created_at,
      guardians: guardians as AdmissionDetail["guardians"],
    };

    return {
      success: true,
      data: detail,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      data: null,
    };
  }
}

