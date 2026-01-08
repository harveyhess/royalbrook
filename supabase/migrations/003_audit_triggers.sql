-- ============================================================================
-- AUDIT LOGGING TRIGGERS
-- ============================================================================
-- Automatically log all changes to critical tables

-- Function to create audit log entry
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS TRIGGER AS $$
DECLARE
  v_before JSONB;
  v_after JSONB;
  v_action TEXT;
BEGIN
  -- Determine action type
  IF TG_OP = 'INSERT' THEN
    v_action := 'INSERT';
    v_before := NULL;
    v_after := to_jsonb(NEW);
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'UPDATE';
    v_before := to_jsonb(OLD);
    v_after := to_jsonb(NEW);
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'DELETE';
    v_before := to_jsonb(OLD);
    v_after := NULL;
  END IF;

  -- Insert audit log (skip if no authenticated user, e.g., during migrations)
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO audit_logs (
      table_name,
      record_id,
      action,
      user_id,
      before_snapshot,
      after_snapshot
    ) VALUES (
      TG_TABLE_NAME,
      COALESCE(NEW.id, OLD.id),
      v_action,
      auth.uid(),
      v_before,
      v_after
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply audit triggers to critical tables (drop if exists to handle re-runs)
DROP TRIGGER IF EXISTS audit_grades ON grades;
CREATE TRIGGER audit_grades
  AFTER INSERT OR UPDATE OR DELETE ON grades
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_guardians ON guardians;
CREATE TRIGGER audit_guardians
  AFTER INSERT OR UPDATE OR DELETE ON guardians
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_students ON students;
CREATE TRIGGER audit_students
  AFTER INSERT OR UPDATE OR DELETE ON students
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_admissions ON admissions;
CREATE TRIGGER audit_admissions
  AFTER INSERT OR UPDATE OR DELETE ON admissions
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_fee_structure ON fee_structure;
CREATE TRIGGER audit_fee_structure
  AFTER INSERT OR UPDATE OR DELETE ON fee_structure
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

DROP TRIGGER IF EXISTS audit_payments ON payments;
CREATE TRIGGER audit_payments
  AFTER INSERT OR UPDATE OR DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

-- Special trigger for soft deletes
CREATE OR REPLACE FUNCTION log_soft_delete()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL AND auth.uid() IS NOT NULL THEN
    INSERT INTO audit_logs (
      table_name,
      record_id,
      action,
      user_id,
      before_snapshot,
      after_snapshot
    ) VALUES (
      TG_TABLE_NAME,
      NEW.id,
      'SOFT_DELETE',
      auth.uid(),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS audit_soft_delete_grades ON grades;
CREATE TRIGGER audit_soft_delete_grades
  AFTER UPDATE OF deleted_at ON grades
  FOR EACH ROW EXECUTE FUNCTION log_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_guardians ON guardians;
CREATE TRIGGER audit_soft_delete_guardians
  AFTER UPDATE OF deleted_at ON guardians
  FOR EACH ROW EXECUTE FUNCTION log_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_students ON students;
CREATE TRIGGER audit_soft_delete_students
  AFTER UPDATE OF deleted_at ON students
  FOR EACH ROW EXECUTE FUNCTION log_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_admissions ON admissions;
CREATE TRIGGER audit_soft_delete_admissions
  AFTER UPDATE OF deleted_at ON admissions
  FOR EACH ROW EXECUTE FUNCTION log_soft_delete();

DROP TRIGGER IF EXISTS audit_soft_delete_fee_structure ON fee_structure;
CREATE TRIGGER audit_soft_delete_fee_structure
  AFTER UPDATE OF deleted_at ON fee_structure
  FOR EACH ROW EXECUTE FUNCTION log_soft_delete();

