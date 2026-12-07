#!/usr/bin/env bash
# Runs supabase/tests against a database on this computer, never your project. Needs Docker.
#
#   bun run db:test
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
require docker "https://docs.docker.com/get-docker/"
docker info >/dev/null 2>&1 || die "Docker isn't running."

# Stop the database afterwards, but only if this script is what started it.
if [[ -z $(docker ps --quiet --filter name=supabase_db_lo-quiz) ]]; then
    info "Starting a local database"
    trap 'bunx supabase stop' EXIT
    bunx supabase db start
fi

# A database kept from an earlier run may be behind.
bunx supabase migration up
bunx supabase test db
