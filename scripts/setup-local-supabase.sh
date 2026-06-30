#!/usr/bin/env bash
# Idempotent helper to prepare the LOCAL Supabase database for development.
#
# Prereqs (run first, see AGENTS.md):
#   - Docker daemon running
#   - `supabase start` has completed (local stack is up)
#
# What it does:
#   1. Applies supabase/schema.sql (tables, RLS policies, storage buckets).
#   2. Grants the anon/authenticated/service_role roles privileges on the
#      public schema. Hosted Supabase does this automatically via default
#      privileges, but a fresh local DB seeded by `psql -U postgres` does not,
#      which otherwise causes "permission denied for table ..." at runtime.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SCHEMA_FILE="$REPO_ROOT/supabase/schema.sql"

DB_CONTAINER="$(docker ps --filter name=supabase_db --format '{{.Names}}' | head -n1)"
if [ -z "$DB_CONTAINER" ]; then
  echo "ERROR: No running supabase_db container found. Run 'supabase start' first." >&2
  exit 1
fi

echo "Applying schema to $DB_CONTAINER ..."
docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres < "$SCHEMA_FILE"

echo "Granting role privileges on public schema ..."
docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres <<'SQL'
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
grant all privileges on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
SQL

echo "Local Supabase database is ready."
