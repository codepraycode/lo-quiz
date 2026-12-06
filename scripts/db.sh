#!/usr/bin/env bash
# Database commands. They only ever touch the DEVELOPMENT project named in
# apps/web/.env.local. Production migrations are the maintainer's, done by hand.
#
#   bun run db:push     apply new migrations (and the seed, once)
#   bun run db:reset    wipe the development database and rebuild it
#   bun run db:types    regenerate the TypeScript types
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
ref="$(dev_project_ref)"

case "${1:-}" in
    push)
        info "Applying migrations to development project $ref"
        bunx supabase db push --remote="$ref" --include-seed
        ;;
    reset)
        warn "This DELETES every row in project $ref, for everyone who uses it."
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
