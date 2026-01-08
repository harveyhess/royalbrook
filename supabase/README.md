# Supabase Database Migrations

This directory contains SQL migrations for setting up the Royalbrook Kindergarten School Management System database.

## Migration Files

1. **001_initial_schema.sql** - Creates all database tables
2. **002_rls_policies.sql** - Sets up Row Level Security (RLS) policies
3. **003_audit_triggers.sql** - Implements audit logging triggers

## Running Migrations

### Option 1: Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Open each migration file in order (001, 002, 003)
4. Copy and paste the SQL into the editor
5. Click **Run** to execute

**Important**: Run migrations in order (001 → 002 → 003)

### Option 2: Supabase CLI

If you have Supabase CLI installed:

```bash
# Link your project
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

## Database Schema Overview

### Core Tables

- **grades** - Grade/class information with capacity tracking
- **students** - Student records with auto-generated student IDs
- **guardians** - Parent/guardian information
- **student_guardians** - Junction table linking students to guardians
- **admissions** - Admission records linking students to grades
- **fee_structure** - Fee configuration per grade per term
- **payments** - Financial records (append-only)
- **audit_logs** - Immutable audit trail

### Key Features

- **Soft Deletes**: All tables support soft deletion with `deleted_at` and `restore_until`
- **Auto-generated Student IDs**: Format `YY/GRADE/001` (e.g., `24/BAB/001`)
- **Capacity Tracking**: Grades automatically track enrollment
- **Append-Only Payments**: Payments table prevents updates/deletes
- **Audit Logging**: All changes are automatically logged

## Security

All tables have Row Level Security (RLS) enabled:

- **Admin**: Full access to all tables
- **Receptionist**: 
  - Can INSERT admissions and payments
  - Can VIEW active records
  - CANNOT update/delete historical payments
  - CANNOT modify grades or fee structures

## Initial Setup

After running migrations, you need to:

1. **Create Grades**: Insert initial grade records
   ```sql
   INSERT INTO grades (name, display_order, capacity) VALUES
   ('Baby Class', 1, 30),
   ('Nursery', 2, 30),
   ('Pre-Primary 1', 3, 30),
   ('Pre-Primary 2', 4, 30);
   ```

2. **Create Fee Structure**: Set up fees for each grade/term
   ```sql
   INSERT INTO fee_structure (grade_id, term, academic_year, amount) 
   SELECT id, 'Term 1', 2024, 50000 FROM grades WHERE name = 'Baby Class';
   ```

3. **Set User Roles**: Ensure users have role metadata in Supabase Auth
   - Go to Authentication > Users
   - Edit user > Add to `raw_user_meta_data`:
     ```json
     {
       "role": "admin"
     }
     ```
     or
     ```json
     {
       "role": "receptionist"
     }
     ```

## Testing

After setup, test the system:

1. Login as a receptionist
2. Navigate to "New Admission"
3. Fill out the form and submit
4. Verify the student ID is auto-generated
5. Check capacity warnings if grade is full

## Troubleshooting

### RLS Policy Errors

If you get permission errors, check:
- User has role metadata set correctly
- RLS policies are enabled on tables
- User is authenticated

### Student ID Generation Errors

The `generate_student_id` function requires:
- Valid grade_id
- Valid admission_year
- No duplicate student_ids (enforced by unique constraint)

### Capacity Warnings

Capacity warnings appear when `current_enrollment >= capacity`. The system allows over-capacity admissions but warns the user.

