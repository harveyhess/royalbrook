# Migration Guide - Pushing to Supabase

## Option 1: Using Supabase CLI (Recommended)

### Step 1: Login to Supabase CLI

Open your terminal and run:

```bash
npx supabase login
```

This will open your browser to authenticate. After logging in, you'll get an access token.

### Step 2: Link Your Project

```bash
npx supabase link --project-ref dufqdxtdsgnliplndhim
```

You'll be prompted for your database password (found in Supabase Dashboard → Settings → Database).

### Step 3: Push Migrations

```bash
npm run db:push
```

Or directly:

```bash
npx supabase db push
```

This will apply all migrations in order (001 → 002 → 003 → 004).

---

## Option 2: Using Supabase Dashboard (Manual)

If CLI doesn't work, you can run migrations manually:

### Step 1: Open SQL Editor

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **SQL Editor** in the left sidebar

### Step 2: Run Migrations in Order

Run each migration file **one at a time** in this exact order:

1. **001_initial_schema.sql** - Creates all tables and functions
2. **002_rls_policies.sql** - Sets up Row Level Security
3. **003_audit_triggers.sql** - Creates audit logging triggers
4. **004_initial_data.sql** - Inserts sample grades and fees

### Step 3: Verify

After running all migrations, verify:

```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check RLS is enabled
SELECT tablename, rowsecurity FROM pg_tables 
WHERE schemaname = 'public';

-- Check grades were created
SELECT * FROM grades;
```

---

## Option 3: Using Access Token Environment Variable

If you have your access token:

```bash
export SUPABASE_ACCESS_TOKEN=your_access_token_here
npx supabase link --project-ref dufqdxtdsgnliplndhim
npx supabase db push
```

To get your access token:
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click your profile → Access Tokens
3. Generate a new token or copy existing one

---

## Troubleshooting

### Error: "generation expression is not immutable"

✅ **FIXED** - The age column now uses a trigger instead of a generated column.

### Error: "Access token not provided"

Run `npx supabase login` first, or set `SUPABASE_ACCESS_TOKEN` environment variable.

### Error: "Database password required"

Get your database password from:
- Supabase Dashboard → Settings → Database → Database Password

### Error: "Permission denied"

Make sure you're using the correct project ref and have access to the project.

---

## Quick Commands Reference

```bash
# Login
npx supabase login

# Link project
npm run db:link

# Push migrations
npm run db:push

# Check migration status
npm run db:status
```

---

## After Migrations

1. **Set User Roles**: Go to Authentication → Users → Edit user → Add to `raw_user_meta_data`:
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

2. **Verify Setup**: 
   - Login as admin/receptionist
   - Try creating a new admission
   - Check that student IDs are auto-generated

