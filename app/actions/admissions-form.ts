"use server";

import { createAdmission, type AdmissionInput } from "./admissions";

/**
 * Wrapper server action for form submission
 * This ensures the server action is called correctly
 */
export async function submitAdmissionForm(input: AdmissionInput) {
  return await createAdmission(input);
}

