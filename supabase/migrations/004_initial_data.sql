-- ============================================================================
-- INITIAL DATA SETUP
-- ============================================================================
-- Run this after migrations 001, 002, and 003
-- This creates sample grades and fee structures

-- Temporarily disable audit triggers for initial data insertion
ALTER TABLE grades DISABLE TRIGGER audit_grades;
ALTER TABLE fee_structure DISABLE TRIGGER audit_fee_structure;

-- Insert initial grades
INSERT INTO grades (name, display_order, capacity) VALUES
  ('Baby Class', 1, 30),
  ('Nursery', 2, 30),
  ('Pre-Primary 1', 3, 30),
  ('Pre-Primary 2', 4, 30)
ON CONFLICT (name) DO NOTHING;

-- Insert fee structure for current year (2024)
-- Adjust academic_year as needed
DO $$
DECLARE
  v_year INTEGER := 2024;
  v_grade RECORD;
BEGIN
  FOR v_grade IN SELECT id, name FROM grades WHERE deleted_at IS NULL LOOP
    -- Term 1
    INSERT INTO fee_structure (grade_id, term, academic_year, amount, description)
    VALUES (v_grade.id, 'Term 1', v_year, 50000.00, 'Term 1 Fees for ' || v_grade.name)
    ON CONFLICT (grade_id, term, academic_year) DO NOTHING;
    
    -- Term 2
    INSERT INTO fee_structure (grade_id, term, academic_year, amount, description)
    VALUES (v_grade.id, 'Term 2', v_year, 50000.00, 'Term 2 Fees for ' || v_grade.name)
    ON CONFLICT (grade_id, term, academic_year) DO NOTHING;
    
    -- Term 3
    INSERT INTO fee_structure (grade_id, term, academic_year, amount, description)
    VALUES (v_grade.id, 'Term 3', v_year, 50000.00, 'Term 3 Fees for ' || v_grade.name)
    ON CONFLICT (grade_id, term, academic_year) DO NOTHING;
  END LOOP;
END $$;

-- Re-enable audit triggers
ALTER TABLE grades ENABLE TRIGGER audit_grades;
ALTER TABLE fee_structure ENABLE TRIGGER audit_fee_structure;

-- Note: Update the academic_year and amounts as needed for your school

