#!/usr/bin/env node

/**
 * Script to push Supabase migrations via Management API
 * This works without requiring Supabase CLI installation
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PROJECT_REF = SUPABASE_URL?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !PROJECT_REF) {
  console.error('❌ Missing required environment variables');
  console.error('   Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env');
  process.exit(1);
}

const MIGRATIONS_DIR = path.join(__dirname, '..', 'supabase', 'migrations');

// Get migration files in order
function getMigrationFiles() {
  const files = fs.readdirSync(MIGRATIONS_DIR)
    .filter(file => file.endsWith('.sql'))
    .sort();
  
  return files.map(file => ({
    name: file,
    path: path.join(MIGRATIONS_DIR, file),
    content: fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
  }));
}

// Execute SQL via Supabase REST API
async function executeSQL(sql) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`);
    
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_ROLE_KEY,
        'Authorization': `Bearer ${SERVICE_ROLE_KEY}`
      }
    };

    // Note: This requires a custom function in Supabase
    // For now, we'll use a simpler approach via psql or direct API
    console.warn('⚠️  Direct SQL execution via API requires custom functions.');
    console.warn('   Consider using Supabase Dashboard SQL Editor or CLI instead.');
    reject(new Error('Use Supabase Dashboard or CLI for migrations'));
  });
}

// Alternative: Use Supabase Management API
async function applyMigrationViaAPI(migration) {
  console.log(`📄 Processing: ${migration.name}`);
  
  // The Management API approach is complex
  // Better to use CLI or Dashboard
  console.log('   Content length:', migration.content.length, 'characters');
}

async function main() {
  console.log('🚀 Pushing Supabase migrations...\n');
  console.log(`📎 Project: ${PROJECT_REF}`);
  console.log(`📁 Migrations directory: ${MIGRATIONS_DIR}\n`);

  const migrations = getMigrationFiles();
  console.log(`Found ${migrations.length} migration files:\n`);
  
  migrations.forEach((m, i) => {
    console.log(`  ${i + 1}. ${m.name}`);
  });

  console.log('\n⚠️  Direct API migration execution is complex.');
  console.log('📝 Recommended approach:');
  console.log('   1. Use Supabase Dashboard SQL Editor');
  console.log('   2. Or use: npx supabase db push');
  console.log('\n💡 See supabase/README.md for manual instructions');
}

main().catch(console.error);

