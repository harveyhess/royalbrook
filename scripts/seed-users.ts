/**
 * Seed script to create admin and receptionist users
 * Run with: npx tsx scripts/seed-users.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing required environment variables');
  console.error('   Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env');
  process.exit(1);
}

// Create admin client (has service role key for user management)
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

interface UserToCreate {
  email: string;
  password: string;
  role: 'admin' | 'receptionist';
  displayName: string;
}

const usersToCreate: UserToCreate[] = [
  {
    email: 'admin@royalbrook.com',
    password: 'Admin@2024!',
    role: 'admin',
    displayName: 'System Administrator',
  },
  {
    email: 'receptionist@royalbrook.com',
    password: 'Receptionist@2024!',
    role: 'receptionist',
    displayName: 'Receptionist',
  },
];

async function createUser(user: UserToCreate) {
  console.log(`\n📧 Creating ${user.role}: ${user.email}...`);

  try {
    // Create user with Supabase Admin API
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        role: user.role,
        display_name: user.displayName,
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        console.log(`   ⚠️  User ${user.email} already exists. Updating metadata...`);
        
        // Update existing user's metadata
        const { data: users } = await supabaseAdmin.auth.admin.listUsers();
        const existingUser = users.users.find(u => u.email === user.email);
        
        if (existingUser) {
          const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
            existingUser.id,
            {
              user_metadata: {
                role: user.role,
                display_name: user.displayName,
              },
            }
          );

          if (updateError) {
            console.error(`   ❌ Failed to update user: ${updateError.message}`);
            return false;
          }
          console.log(`   ✅ User updated successfully`);
          console.log(`   📋 Login: ${user.email}`);
          console.log(`   🔑 Password: ${user.password}`);
          return true;
        }
      } else {
        console.error(`   ❌ Failed to create user: ${error.message}`);
        return false;
      }
    }

    if (data.user) {
      console.log(`   ✅ User created successfully`);
      console.log(`   📋 Login: ${user.email}`);
      console.log(`   🔑 Password: ${user.password}`);
      console.log(`   🆔 User ID: ${data.user.id}`);
      return true;
    }

    return false;
  } catch (error) {
    console.error(`   ❌ Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Seeding users...\n');
  console.log('=' .repeat(60));

  let successCount = 0;
  let failCount = 0;

  for (const user of usersToCreate) {
    const success = await createUser(user);
    if (success) {
      successCount++;
    } else {
      failCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log(`\n✅ Successfully created/updated: ${successCount} users`);
  if (failCount > 0) {
    console.log(`❌ Failed: ${failCount} users`);
  }

  console.log('\n📝 Login Credentials:');
  console.log('─'.repeat(60));
  usersToCreate.forEach(user => {
    console.log(`\n${user.role.toUpperCase()}:`);
    console.log(`  Email: ${user.email}`);
    console.log(`  Password: ${user.password}`);
  });
  console.log('\n' + '─'.repeat(60));
  console.log('\n⚠️  IMPORTANT: Change these passwords after first login!');
}

main().catch(console.error);

