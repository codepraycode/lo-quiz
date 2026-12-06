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

# Git hooks that keep AI attribution out of commits.
git config core.hooksPath .githooks

if [[ ! -f apps/web/.env.local ]]; then
    (umask 077 && cp apps/web/.env.example apps/web/.env.local)
    info "Created apps/web/.env.local"
fi
if [[ ! -f apps/console/.env ]]; then
    cp apps/console/.env.example apps/console/.env
    info "Created apps/console/.env"
fi

cat <<'NEXT'

Next (details in README.md, "Quick start"):
  1. Fill in apps/web/.env.local with your Supabase project's keys
  2. bunx supabase login               (once per computer)
  3. bun run db:push --include-seed    (first time only)
  4. bun run admin:create
  5. bun run dev
NEXT
