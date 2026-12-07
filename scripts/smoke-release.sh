#!/usr/bin/env bash
# Tries a built console the way a host would: starts it, checks the screens it serves, and
# plays a whole game against it with simulated phones.
#
#   bun run smoke-release dist/lo-quiz-0.3.0-linux-x64.zip [phones]    a release download
#   bun run smoke-release dist/lo-quiz [phones]                        a build for this computer
#
# It uses a temporary data folder and its own port, so it never touches a real game.
# The release workflow runs it on Windows, macOS and Linux before anything is published.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

require bun "https://bun.sh"
target="${1:-}"
phones="${2:-50}"
port="${LOQUIZ_SMOKE_PORT:-4798}"
[[ -n $target && -e $target ]] || die "Usage: bun run smoke-release <release zip or program> [phones]"

work="$(mktemp -d)"
console_pid=""
cleanup() {
    if [[ -n $console_pid ]]; then
        kill "$console_pid" 2>/dev/null || true
        wait "$console_pid" 2>/dev/null || true
    fi
    # Windows keeps a running program's folder locked a moment: not worth failing over.
    rm -rf "$work" 2>/dev/null || true
}
trap cleanup EXIT

program="$target"
if [[ $target == *.zip ]]; then
    info "Unpacking $(basename "$target")"
    mkdir -p "$work/release"
    if command -v unzip >/dev/null 2>&1; then
        unzip -q "$target" -d "$work/release"
    else
        # Windows has no unzip, but has PowerShell.
        powershell -NoProfile -Command \
            "Expand-Archive -LiteralPath '$(cygpath -w "$target")' -DestinationPath '$(cygpath -w "$work/release")'"
    fi

    # What a host is promised to get in the download.
    for file in "How to start.txt" LICENSE.txt THIRD-PARTY-NOTICES.txt; do
        [[ -f "$work/release/$file" ]] || die "The download has no '$file'."
    done
    if [[ -f "$work/release/lo-quiz.exe" ]]; then
        program="$work/release/lo-quiz.exe"
    else
        program="$work/release/lo-quiz"
    fi
    [[ -f $program ]] || die "The download has no program in it."
    chmod +x "$program"
fi

# A program built for Windows reads a path its own way, not as bash does.
native() {
    if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi
}

mkdir -p "$work/data/exercises"
cp apps/console/sample/sample-exercise.json "$work/data/exercises/"

url="http://localhost:$port"
if bun -e "fetch('$url/health').then(() => process.exit(0), () => process.exit(1))" 2>/dev/null; then
    die "Something is already answering on port $port. Set LOQUIZ_SMOKE_PORT to a free port."
fi

info "Starting the program on port $port"
LOQUIZ_PORT="$port" LOQUIZ_DATA_DIR="$(native "$work/data")" LOQUIZ_NO_BROWSER=1 \
    "$program" >"$work/console.log" 2>&1 &
console_pid=$!

if ! LOQUIZ_URL="$url" bun apps/console/src/smoke.ts "$phones"; then
    warn "The program said:"
    sed 's/^/    /' "$work/console.log" >&2
    exit 1
fi

# The first line it prints names its version: the one the release was stamped with.
if [[ -n ${LOQUIZ_VERSION:-} ]]; then
    grep -q "Lo! Quiz $LOQUIZ_VERSION is running" "$work/console.log" ||
        die "The program doesn't say it is version $LOQUIZ_VERSION."
    info "The program reports version $LOQUIZ_VERSION"
fi
