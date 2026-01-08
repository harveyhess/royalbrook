# Quick Start - Push Migrations

## Fastest Method: Supabase Dashboard

1. Go to: https://supabase.com/dashboard/project/dufqdxtdsgnliplndhim/sql/new
2. Copy and paste each migration file **in order**:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_audit_triggers.sql`
   - `supabase/migrations/004_initial_data.sql`
3. Click **Run** after each file

## Using CLI (After Login)

```bash
# 1. Login (opens browser)
npx supabase login

# 2. Link project
npx supabase link --project-ref dufqdxtdsgnliplndhim

# 3. Push migrations
npx supabase db push
```

**Note**: You'll need your database password when linking. Find it in:
Supabase Dashboard → Settings → Database → Database Password

