-- Frontend-driven age storage
-- Adds age_years and age_months, removes server-side age trigger

ALTER TABLE students ADD COLUMN IF NOT EXISTS age_years INTEGER;
ALTER TABLE students ADD COLUMN IF NOT EXISTS age_months INTEGER;

-- Backfill existing rows
UPDATE students
SET
  age_years = EXTRACT(YEAR FROM age(date_of_birth)),
  age_months = EXTRACT(MONTH FROM age(date_of_birth)),
  age = EXTRACT(YEAR FROM age(date_of_birth));

-- Drop server-side age calculation trigger/functions
DROP TRIGGER IF EXISTS calculate_student_age ON students;
DROP FUNCTION IF EXISTS update_student_age();
DROP FUNCTION IF EXISTS calculate_age(date);

