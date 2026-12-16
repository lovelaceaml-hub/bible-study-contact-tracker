#!/bin/sh
# Builds a throwaway local database and runs the RLS checks. Never point this at
# the live Supabase project: it drops and recreates the database "rlstest".
# Needs a local Postgres you can reach with psql (set PGHOST/PGPORT/PGUSER).
# Usage: sh supabase/tests/run-local.sh
set -eu
cd "$(dirname "$0")/../.."
case "${PGHOST:-localhost}" in
  localhost|127.0.0.1|::1|/*) ;;
  *) echo "Refusing to run: PGHOST must be a local Postgres." >&2; exit 1 ;;
esac
export PGOPTIONS='-c client_min_messages=error'
psql -q -v ON_ERROR_STOP=1 < supabase/tests/local-auth-stub.sql
psql -q -v ON_ERROR_STOP=1 -d rlstest < supabase/schema.sql
for f in supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d rlstest < "$f"
done
# The checks print "ok - ..." as notices.
export PGOPTIONS='-c client_min_messages=notice'
if out=$(psql -X -q -o /dev/null -d rlstest -f supabase/tests/first-use-check.sql 2>&1); then rc=0; else rc=$?; fi
printf '%s\n' "$out" | sed 's/^psql:[^ ]* NOTICE:  //; s/^NOTICE:  //; s/^psql:[^ ]* ERROR:  /ERROR: /'
exit $rc
