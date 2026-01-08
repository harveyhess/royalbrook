# System Credentials

## Default Login Credentials

### Admin Account
- **Email**: `admin@royalbrook.com`
- **Password**: `Admin@2024!`
- **Role**: Admin (Full system access)

### Receptionist Account
- **Email**: `receptionist@royalbrook.com`
- **Password**: `Receptionist@2024!`
- **Role**: Receptionist (Can create admissions and payments)

---

## ⚠️ Security Notice

**IMPORTANT**: These are default credentials. Please change passwords immediately after first login!

### To Change Passwords:

1. Login to the application
2. Go to your profile/settings (if available)
3. Or use Supabase Dashboard → Authentication → Users → Reset Password

---

## Testing the System

1. **Login as Admin**:
   - Navigate to: http://localhost:3000/auth/login
   - Use admin credentials above
   - You'll be redirected to `/dashboard/admin`

2. **Login as Receptionist**:
   - Navigate to: http://localhost:3000/auth/login
   - Use receptionist credentials above
   - You'll be redirected to `/dashboard/receptionist`

3. **Test Admission**:
   - Login as receptionist
   - Click "New Admission"
   - Fill out the form and submit
   - Verify student ID is auto-generated

---

## Creating Additional Users

To create more users, you can:

1. **Use the seed script** (modify `scripts/seed-users.js`):
   ```bash
   npm run seed:users
   ```

2. **Use Supabase Dashboard**:
   - Go to Authentication → Users
   - Click "Add User" → "Create new user"
   - Set email and password
   - Add role to `raw_user_meta_data`:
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

3. **Use the application** (if user management UI is built):
   - Login as admin
   - Navigate to Users section
   - Create new users

---

## User Roles Explained

### Admin
- ✅ Full system access
- ✅ Can manage grades, capacity, fees
- ✅ Can view all records
- ✅ Can verify payments
- ✅ Can toggle edit permissions

### Receptionist
- ✅ Can INSERT admissions and payments
- ✅ Can VIEW active records
- ❌ CANNOT update/delete historical payments
- ❌ CANNOT modify grades or fee structures
- ❌ CANNOT access admin functions

---

**Last Updated**: January 8, 2024

