# Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Project Settings > API
3. Copy your project URL and anon key

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

**Important**: Never commit `.env.local` to version control. It's already in `.gitignore`.

### 4. Set Up Database Schema

The database schema and RLS policies will be created in the next phase. For now, you need to:

1. Create users in Supabase Auth
2. Assign roles via user metadata:
   - Go to Authentication > Users
   - Edit a user
   - Add to `raw_user_meta_data`:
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

### 5. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Creating Test Users

### Via Supabase Dashboard

1. Go to Authentication > Users
2. Click "Add User" > "Create new user"
3. Enter email and password
4. In `raw_user_meta_data`, add:
   ```json
   {
     "role": "admin"
   }
   ```

### Via Supabase SQL Editor

```sql
-- Create a user (you'll need to use Supabase Auth API or Dashboard for actual user creation)
-- Then update metadata:
UPDATE auth.users 
SET raw_user_meta_data = jsonb_build_object('role', 'admin')
WHERE email = 'admin@example.com';
```

## Testing Authentication

1. Start the dev server: `npm run dev`
2. Navigate to `/auth/login`
3. Login with your test user credentials
4. You should be redirected to:
   - `/dashboard/admin` if role is "admin"
   - `/dashboard/receptionist` if role is "receptionist"

## Next Steps

- [ ] Create database schema (students, guardians, grades, admissions, payments)
- [ ] Implement RLS policies
- [ ] Build admission forms
- [ ] Implement payment processing
- [ ] Add offline support with IndexedDB

