-- Fix audit_logs user_id to be nullable for system operations
ALTER TABLE audit_logs ALTER COLUMN user_id DROP NOT NULL;

