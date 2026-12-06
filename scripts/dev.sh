#!/usr/bin/env bash
# Starts web, console and play together.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
[[ -f apps/console/.env && -f apps/web/.env.local ]] ||
    warn "Env files are missing. Run: bun run setup"

info "web http://localhost:3000 · console http://localhost:4747 · screens http://localhost:5173"
exec bun run --filter '*' dev
