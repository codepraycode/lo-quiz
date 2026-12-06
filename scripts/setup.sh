#!/usr/bin/env bash
# First-time setup. Safe to run again: existing env files are never overwritten.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
require node "Install the current LTS from https://nodejs.org"

info "Installing dependencies"
bun install

if [[ ! -f apps/web/.env.local ]]; then
    (umask 077 && cp apps/web/.env.example apps/web/.env.local)
    info "Created apps/web/.env.local"
fi
if [[ ! -f apps/console/.env ]]; then
    cp apps/console/.env.example apps/console/.env
    info "Created apps/console/.env"
fi

cat <<'NEXT'

Next, using your DEVELOPMENT project on supabase.com:
  1. Fill in apps/web/.env.local
  2. bunx supabase login     (once per computer)
  3. bun run db:push         create the tables and sample data
  4. bun run admin:create    your sign-in for the dashboard
  5. bun run dev
NEXT
