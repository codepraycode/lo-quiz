#!/usr/bin/env bash
# Checks that a version is ready to be released, so a forgotten step fails early.
#   scripts/release-check.sh 0.3.0            before tagging
#   scripts/release-check.sh 0.3.0 --tagged   in the release workflow: the tag must be on main
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

version="${1:-}"
mode="${2:-}"
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$ ]] ||
    die "Not a version: '$version'. Use something like 0.3.0"

# The changelog section is the release notes.
bash "$ROOT/scripts/release-notes.sh" "$version" >/dev/null

versions_file="apps/web/src/lib/console-versions.ts"
latest="$(sed -n 's/.*latest: "\([^"]*\)".*/\1/p' "$versions_file")"
[[ -n $latest ]] || die "Couldn't read 'latest' from $versions_file."
if [[ $version == *-* ]]; then
    # Laptops are told to update to `latest`: never to a pre-release.
    [[ $latest != "$version" ]] ||
        die "$versions_file offers the pre-release $version to every laptop. Keep it on a stable version."
else
    [[ $latest == "$version" ]] ||
        die "$versions_file says the latest version is $latest. Set it to $version."
fi

if [[ $mode == "--tagged" ]]; then
    # A tag on a branch that never reached main would release unreviewed work.
    git merge-base --is-ancestor HEAD origin/main ||
        die "This tag isn't on main. Merge the release pull request first, then tag main."
fi
[[ -z $mode || $mode == "--tagged" ]] || die "Unknown option: $mode"

info "Version $version is ready to release"
