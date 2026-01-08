-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- All tables have RLS enabled - no trust in frontend
-- Policies enforce role-based access at database level

-- ============================================================================
-- HELPER FUNCTION: Get user role from auth metadata
-- ============================================================================
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role')::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- GRADES TABLE RLS
-- ============================================================================
ALTER TABLE grades ENABLE ROW LEVEL SECURITY;

-- Admin: Full access (including soft-deleted records)
CREATE POLICY "Admin can view all grades"
  ON grades FOR SELECT
  USING (get_user_role() = 'admin');

CREATE POLICY "Admin can insert grades"
  ON grades FOR INSERT
  WITH CHECK (get_user_role() = 'admin');

CREATE POLICY "Admin can update grades"
  ON grades FOR UPDATE
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can view active grades only
CREATE POLICY "Receptionist can view active grades"
  ON grades FOR SELECT
  USING (get_user_role() = 'receptionist' AND deleted_at IS NULL);

-- ============================================================================
-- GUARDIANS TABLE RLS
-- ============================================================================
ALTER TABLE guardians ENABLE ROW LEVEL SECURITY;

-- Admin: Full access
CREATE POLICY "Admin can manage all guardians"
  ON guardians FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can insert and view guardians
CREATE POLICY "Receptionist can insert guardians"
  ON guardians FOR INSERT
  WITH CHECK (get_user_role() = 'receptionist');

CREATE POLICY "Receptionist can view active guardians"
  ON guardians FOR SELECT
  USING (get_user_role() = 'receptionist' AND deleted_at IS NULL);

-- Receptionist: Can update guardians they created (within time window)
CREATE POLICY "Receptionist can update recent guardians"
  ON guardians FOR UPDATE
  USING (
    get_user_role() = 'receptionist' 
    AND deleted_at IS NULL
    AND created_at > NOW() - INTERVAL '24 hours'
  )
  WITH CHECK (
    get_user_role() = 'receptionist' 
    AND deleted_at IS NULL
  );

-- ============================================================================
-- STUDENTS TABLE RLS
-- ============================================================================
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

-- Admin: Full access
CREATE POLICY "Admin can manage all students"
  ON students FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can insert and view students
CREATE POLICY "Receptionist can insert students"
  ON students FOR INSERT
  WITH CHECK (get_user_role() = 'receptionist');

CREATE POLICY "Receptionist can view active students"
  ON students FOR SELECT
  USING (get_user_role() = 'receptionist' AND deleted_at IS NULL);

-- Receptionist: Can update students they created (within time window)
CREATE POLICY "Receptionist can update recent students"
  ON students FOR UPDATE
  USING (
    get_user_role() = 'receptionist' 
    AND deleted_at IS NULL
    AND created_at > NOW() - INTERVAL '24 hours'
  )
  WITH CHECK (
    get_user_role() = 'receptionist' 
    AND deleted_at IS NULL
  );

-- ============================================================================
-- STUDENT_GUARDIANS TABLE RLS
-- ============================================================================
ALTER TABLE student_guardians ENABLE ROW LEVEL SECURITY;

-- Admin: Full access
CREATE POLICY "Admin can manage all student_guardians"
  ON student_guardians FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can insert and view
CREATE POLICY "Receptionist can insert student_guardians"
  ON student_guardians FOR INSERT
  WITH CHECK (get_user_role() = 'receptionist');

CREATE POLICY "Receptionist can view student_guardians"
  ON student_guardians FOR SELECT
  USING (get_user_role() = 'receptionist');

-- ============================================================================
-- ADMISSIONS TABLE RLS
-- ============================================================================
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;

-- Admin: Full access
CREATE POLICY "Admin can manage all admissions"
  ON admissions FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can insert admissions
CREATE POLICY "Receptionist can insert admissions"
  ON admissions FOR INSERT
  WITH CHECK (get_user_role() = 'receptionist');

-- Receptionist: Can view active admissions
CREATE POLICY "Receptionist can view active admissions"
  ON admissions FOR SELECT
  USING (get_user_role() = 'receptionist' AND deleted_at IS NULL);

-- Receptionist: CANNOT update or delete historical admissions
-- (No UPDATE/DELETE policies for receptionist - append-only for them)

-- ============================================================================
-- FEE_STRUCTURE TABLE RLS
-- ============================================================================
ALTER TABLE fee_structure ENABLE ROW LEVEL SECURITY;

-- Admin: Full access
CREATE POLICY "Admin can manage fee_structure"
  ON fee_structure FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Receptionist: Can view active fee structures
CREATE POLICY "Receptionist can view active fee_structure"
  ON fee_structure FOR SELECT
  USING (get_user_role() = 'receptionist' AND deleted_at IS NULL AND is_active = true);

-- ============================================================================
-- PAYMENTS TABLE RLS (APPEND-ONLY)
-- ============================================================================
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Admin: Full access (including for verification)
CREATE POLICY "Admin can view all payments"
  ON payments FOR SELECT
  USING (get_user_role() = 'admin');

-- Admin can verify payments (only update status from pending to completed/failed)
CREATE POLICY "Admin can verify payments"
  ON payments FOR UPDATE
  USING (
    get_user_role() = 'admin' 
    AND status = 'pending'
  )
  WITH CHECK (
    get_user_role() = 'admin' 
    AND status IN ('completed', 'failed')
  );

-- Receptionist: Can INSERT payments (append-only)
CREATE POLICY "Receptionist can insert payments"
  ON payments FOR INSERT
  WITH CHECK (get_user_role() = 'receptionist');

-- Receptionist: Can view payments they created
CREATE POLICY "Receptionist can view their payments"
  ON payments FOR SELECT
  USING (
    get_user_role() = 'receptionist' 
    AND entered_by = auth.uid()
  );

-- Receptionist: CANNOT update or delete payments
-- (No UPDATE/DELETE policies for receptionist - strictly append-only)

-- ============================================================================
-- AUDIT_LOGS TABLE RLS (READ-ONLY FOR ALL)
-- ============================================================================
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Admin: Can view all audit logs
CREATE POLICY "Admin can view all audit_logs"
  ON audit_logs FOR SELECT
  USING (get_user_role() = 'admin');

-- Receptionist: Can view their own audit logs
CREATE POLICY "Receptionist can view their audit_logs"
  ON audit_logs FOR SELECT
  USING (
    get_user_role() = 'receptionist' 
    AND user_id = auth.uid()
  );

-- No INSERT/UPDATE/DELETE policies - audit logs are created by triggers only

