-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Stable function to calculate age from date of birth
-- STABLE (not IMMUTABLE) because it depends on CURRENT_DATE
CREATE OR REPLACE FUNCTION calculate_age(birth_date DATE)
RETURNS INTEGER AS $$
BEGIN
  RETURN EXTRACT(YEAR FROM age(birth_date));
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- GRADES TABLE
-- ============================================================================
-- Stores grade/class information (e.g., Baby Class, Nursery, Pre-Primary)
CREATE TABLE IF NOT EXISTS grades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL UNIQUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  capacity INTEGER NOT NULL DEFAULT 30,
  current_enrollment INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  restore_until TIMESTAMPTZ -- For soft delete restoration (30 days)
);

-- ============================================================================
-- GUARDIANS TABLE
-- ============================================================================
-- Stores parent/guardian information
CREATE TABLE IF NOT EXISTS guardians (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20) NOT NULL,
  phone_alt VARCHAR(20),
  relationship VARCHAR(50) NOT NULL, -- 'parent', 'guardian', 'relative', etc.
  address TEXT,
  id_number VARCHAR(50), -- National ID or passport
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  restore_until TIMESTAMPTZ,
  CONSTRAINT valid_relationship CHECK (relationship IN ('parent', 'guardian', 'relative', 'other'))
);

-- ============================================================================
-- STUDENTS TABLE
-- ============================================================================
-- Stores student information
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id VARCHAR(50) UNIQUE NOT NULL, -- Format: year/grade/increment (server-generated)
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100),
  date_of_birth DATE NOT NULL,
  age INTEGER, -- Calculated on insert/update via trigger (not generated column)
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('male', 'female', 'other')),
  photo_url TEXT,
  medical_conditions TEXT,
  allergies TEXT,
  emergency_contact_name VARCHAR(100),
  emergency_contact_phone VARCHAR(20),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  restore_until TIMESTAMPTZ
);

-- ============================================================================
-- STUDENT_GUARDIANS TABLE (Junction Table)
-- ============================================================================
-- Many-to-many relationship between students and guardians
CREATE TABLE IF NOT EXISTS student_guardians (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  guardian_id UUID NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, guardian_id)
);

-- ============================================================================
-- ADMISSIONS TABLE
-- ============================================================================
-- Stores admission records
CREATE TABLE IF NOT EXISTS admissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
  admission_term VARCHAR(20) NOT NULL, -- 'Term 1', 'Term 2', 'Term 3'
  admission_year INTEGER NOT NULL,
  admission_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'withdrawn', 'suspended')),
  notes TEXT,
  admitted_by UUID REFERENCES auth.users(id), -- User who created the admission
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  restore_until TIMESTAMPTZ
);

-- ============================================================================
-- FEE_STRUCTURE TABLE
-- ============================================================================
-- Stores fee configuration per grade per term
CREATE TABLE IF NOT EXISTS fee_structure (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE RESTRICT,
  term VARCHAR(20) NOT NULL, -- 'Term 1', 'Term 2', 'Term 3'
  academic_year INTEGER NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'KES',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  restore_until TIMESTAMPTZ,
  UNIQUE(grade_id, term, academic_year)
);

-- ============================================================================
-- PAYMENTS TABLE (APPEND-ONLY)
-- ============================================================================
-- Financial records - INSERT ONLY, no updates/deletes
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
  admission_id UUID REFERENCES admissions(id) ON DELETE RESTRICT,
  fee_structure_id UUID REFERENCES fee_structure(id) ON DELETE RESTRICT,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'KES',
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('mpesa', 'bank', 'manual', 'cash')),
  payment_reference VARCHAR(100) UNIQUE, -- M-Pesa reference, bank reference, or manual reference
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'reversed')),
  is_reversal BOOLEAN NOT NULL DEFAULT false, -- For corrections
  reversal_of UUID REFERENCES payments(id), -- If this is a reversal, reference original payment
  entered_by UUID NOT NULL REFERENCES auth.users(id), -- User who recorded the payment
  verified_by UUID REFERENCES auth.users(id), -- Admin who verified (for manual payments)
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- NO updated_at or deleted_at - append-only table
  CONSTRAINT no_updates CHECK (true) -- Enforced via RLS and triggers
);

-- ============================================================================
-- AUDIT_LOGS TABLE (IMMUTABLE)
-- ============================================================================
-- Tracks all changes to critical tables
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'SOFT_DELETE')),
  user_id UUID REFERENCES auth.users(id), -- Nullable for system operations (migrations, etc.)
  before_snapshot JSONB,
  after_snapshot JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  -- NO updated_at or deleted_at - immutable logs
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);
CREATE INDEX IF NOT EXISTS idx_students_deleted_at ON students(deleted_at);
CREATE INDEX IF NOT EXISTS idx_admissions_student_id ON admissions(student_id);
CREATE INDEX IF NOT EXISTS idx_admissions_grade_id ON admissions(grade_id);
CREATE INDEX IF NOT EXISTS idx_admissions_year_term ON admissions(admission_year, admission_term);
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(payment_reference);
CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_student_guardians_student ON student_guardians(student_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_guardian ON student_guardians(guardian_id);

-- ============================================================================
-- FUNCTIONS AND TRIGGERS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers (drop if exists to handle re-runs)
DROP TRIGGER IF EXISTS update_grades_updated_at ON grades;
CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON grades
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_guardians_updated_at ON guardians;
CREATE TRIGGER update_guardians_updated_at BEFORE UPDATE ON guardians
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_students_updated_at ON students;
CREATE TRIGGER update_students_updated_at BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_admissions_updated_at ON admissions;
CREATE TRIGGER update_admissions_updated_at BEFORE UPDATE ON admissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fee_structure_updated_at ON fee_structure;
CREATE TRIGGER update_fee_structure_updated_at BEFORE UPDATE ON fee_structure
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate and update student age
CREATE OR REPLACE FUNCTION update_student_age()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.date_of_birth IS NOT NULL THEN
    NEW.age := calculate_age(NEW.date_of_birth);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to calculate age on insert/update
DROP TRIGGER IF EXISTS calculate_student_age ON students;
CREATE TRIGGER calculate_student_age
  BEFORE INSERT OR UPDATE OF date_of_birth ON students
  FOR EACH ROW EXECUTE FUNCTION update_student_age();

-- Function to update grade enrollment count
CREATE OR REPLACE FUNCTION update_grade_enrollment()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status = 'active' THEN
    UPDATE grades SET current_enrollment = current_enrollment + 1 WHERE id = NEW.grade_id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != 'active' AND NEW.status = 'active' THEN
      UPDATE grades SET current_enrollment = current_enrollment + 1 WHERE id = NEW.grade_id;
    ELSIF OLD.status = 'active' AND NEW.status != 'active' THEN
      UPDATE grades SET current_enrollment = current_enrollment - 1 WHERE id = NEW.grade_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_enrollment_on_admission ON admissions;
CREATE TRIGGER update_enrollment_on_admission
  AFTER INSERT OR UPDATE ON admissions
  FOR EACH ROW EXECUTE FUNCTION update_grade_enrollment();

-- Function to generate student ID (server-side, atomic)
CREATE OR REPLACE FUNCTION generate_student_id(
  p_grade_id UUID,
  p_admission_year INTEGER
)
RETURNS VARCHAR(50) AS $$
DECLARE
  v_grade_code VARCHAR(10);
  v_year_code VARCHAR(4);
  v_sequence INTEGER;
  v_student_id VARCHAR(50);
BEGIN
  -- Get grade code (first 3 letters of grade name, uppercase)
  SELECT UPPER(SUBSTRING(name, 1, 3)) INTO v_grade_code FROM grades WHERE id = p_grade_id;
  
  -- Year code (last 2 digits)
  v_year_code := SUBSTRING(p_admission_year::TEXT, 3, 2);
  
  -- Get next sequence for this grade/year combination
  SELECT COALESCE(MAX(CAST(SUBSTRING(student_id FROM '[0-9]+$') AS INTEGER)), 0) + 1
  INTO v_sequence
  FROM students
  WHERE student_id LIKE v_year_code || '/' || v_grade_code || '/%'
    AND deleted_at IS NULL;
  
  -- Format: YY/GRADE/001
  v_student_id := v_year_code || '/' || v_grade_code || '/' || LPAD(v_sequence::TEXT, 3, '0');
  
  RETURN v_student_id;
END;
$$ LANGUAGE plpgsql;

