# shellcheck shell=bash
# shellcheck disable=SC2034 # ROOT is used by the scripts that source this
# Shared helpers. Source this file; don't run it.
# Kept compatible with the old bash on macOS and with Git Bash on Windows.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

info() { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33mwarning:\033[0m %s\n' "$*" >&2; }
die() {
    printf '\033[1;31merror:\033[0m %s\n' "$*" >&2
    exit 1
}

require() {
    command -v "$1" >/dev/null 2>&1 || die "$1 is not installed. $2"
}

# The development project ref, read from apps/web/.env.local (nothing else is read).
dev_project_ref() {
    local env_file="$ROOT/apps/web/.env.local" ref=""
    [[ -f $env_file ]] || die "apps/web/.env.local is missing. Run: bun run setup"
    ref="$(sed -n 's#^NEXT_PUBLIC_SUPABASE_URL=https://\([a-z0-9]*\)\.supabase\.co/*$#\1#p' "$env_file")"
    [[ -n $ref && $ref != yourprojectref ]] ||
        die "Set NEXT_PUBLIC_SUPABASE_URL in apps/web/.env.local to your development project."
    printf '%s\n' "$ref"
}
