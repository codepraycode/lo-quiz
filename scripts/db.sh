#!/usr/bin/env bash
# Database commands for the project named in apps/web/.env.local.
# For the maintainer that is the LIVE project: there is only one for now.
#
#   bun run db:push [--dry-run] [--include-seed]   apply new migrations
#   bun run db:reset                               delete everything and rebuild
#   bun run db:types                               regenerate the TypeScript types
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
ref="$(project_ref)"

case "${1:-}" in
    push)
        info "Applying migrations to project $ref"
        bunx supabase db push --remote="$ref" "${@:2}"
        ;;
    reset)
        warn "This DELETES every row in project $ref, including any real quiz results."
        read -r -p "Type the project ref to continue: " answer
        [[ $answer == "$ref" ]] || die "Not confirmed. Nothing changed."
        bunx supabase db reset --remote="$ref"
        ;;
    types)
        out=apps/web/src/lib/database.types.ts
        # Write to a temporary file first, so a failure keeps the old types.
        tmp="$(mktemp)"
        trap 'rm -f "$tmp"' EXIT
        bunx supabase gen types --remote="$ref" --schema public >"$tmp"
        [[ -s $tmp ]] || die "No types were generated."
        cp "$tmp" "$out"
        info "Wrote $out"
        ;;
    *)
        die "Usage: db.sh push|reset|types"
        ;;
esac
