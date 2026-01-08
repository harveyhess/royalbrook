#!/bin/bash

# Script to push Supabase migrations
# Usage: ./scripts/push-migrations.sh

set -e

echo "🚀 Pushing Supabase migrations..."

# Check if Supabase CLI is available
if ! command -v supabase &> /dev/null && ! command -v npx &> /dev/null; then
    echo "❌ Supabase CLI not found. Install it or use npx."
    exit 1
fi

# Project reference (extracted from your .env)
PROJECT_REF="dufqdxtdsgnliplndhim"

# Check if project is already linked
if [ ! -f ".supabase/config.toml" ]; then
    echo "📎 Linking to Supabase project..."
    if command -v npx &> /dev/null; then
        npx supabase link --project-ref "$PROJECT_REF"
    else
        supabase link --project-ref "$PROJECT_REF"
    fi
else
    echo "✅ Project already linked"
fi

# Push migrations
echo "📤 Pushing migrations to Supabase..."
if command -v npx &> /dev/null; then
    npx supabase db push
else
    supabase db push
fi

echo "✅ Migrations pushed successfully!"

