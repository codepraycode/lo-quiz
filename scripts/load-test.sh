#!/usr/bin/env bash
# Plays a whole game with simulated phones against a console of its own (spec §8).
# Usage: bun run load-test [phones]     (150 by default)
#
# It uses a temporary data folder and its own port, so it never touches a real game.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"

phones="${1:-150}"
port="${LOQUIZ_LOAD_TEST_PORT:-4799}"
url="http://localhost:$port"

# Another console on this port would be tested instead of ours.
if bun -e "fetch('$url/health').then(() => process.exit(0), () => process.exit(1))" 2>/dev/null; then
    die "Something is already answering on port $port. Set LOQUIZ_LOAD_TEST_PORT to a free port."
fi

data_dir="$(mktemp -d)"
console_pid=""
cleanup() {
    if [[ -n $console_pid ]]; then
        kill "$console_pid" 2>/dev/null || true
        wait "$console_pid" 2>/dev/null || true
    fi
    rm -rf "$data_dir"
}
trap cleanup EXIT

mkdir -p "$data_dir/exercises"
cp apps/console/sample/sample-exercise.json "$data_dir/exercises/"

info "Starting a console on port $port"
LOQUIZ_PORT="$port" LOQUIZ_DATA_DIR="$data_dir" bun apps/console/src/main.ts >"$data_dir/console.log" 2>&1 &
console_pid=$!

info "Load test with $phones phones"
if ! LOQUIZ_URL="$url" bun apps/console/src/load-test.ts "$phones"; then
    warn "The console said:"
    sed 's/^/    /' "$data_dir/console.log" >&2
    exit 1
fi
