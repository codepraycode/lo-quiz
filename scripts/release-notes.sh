#!/usr/bin/env bash
# Prints one version's section of the changelog, for the release notes.
#   scripts/release-notes.sh 0.3.0 [changelog file]
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

version="${1:-}"
[[ -n $version ]] || die "Usage: release-notes.sh <version> [changelog file]"
file="${2:-$ROOT/CHANGELOG.md}"

notes="$(awk -v heading="## [$version]" '
    index($0, "## [") == 1 { inside = (index($0, heading) == 1); next }
    inside
' "$file")"

[[ $notes =~ [^[:space:]] ]] ||
    die "CHANGELOG.md has no notes for $version. Add a '## [$version] - date' section first."
printf '%s\n' "$notes"
