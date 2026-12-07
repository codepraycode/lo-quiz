#!/usr/bin/env bash
# The maintainer's release steps (docs/project-setup.md, "Console releases").
#
#   bun run release prepare 0.3.0    a release branch with the changelog and version set
#   bun run release tag 0.3.0        tags main and pushes the tag, which starts the release
#
# Neither step pushes a branch or main. Only `tag` pushes, and only the tag.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

step="${1:-}"
version="${2:-}"
yes="${3:-}"
[[ $step == prepare || $step == tag ]] ||
    die "Usage: bun run release prepare <version> | tag <version>"
# A pre-release is a rehearsal, run from the Actions tab (see the guide), never from here.
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "Give a version like 0.3.0"

require git "https://git-scm.com"
versions_file="apps/web/src/lib/console-versions.ts"

# Whole numbers, so 0.10.0 is newer than 0.9.0.
is_newer() {
    local a b i
    IFS=. read -r -a a <<<"$1"
    IFS=. read -r -a b <<<"$2"
    for i in 0 1 2; do
        ((a[i] > b[i])) && return 0
        ((a[i] < b[i])) && return 1
    done
    return 1
}

# Edits a file in place the same way on macOS, Linux and Windows.
replace_in() {
    local file="$1" pattern="$2" replacement="$3"
    sed "s/$pattern/$replacement/" "$file" >"$file.tmp" && mv "$file.tmp" "$file"
}

[[ -z "$(git status --porcelain)" ]] || die "You have uncommitted changes. Commit or stash them first."
git fetch origin main --tags --quiet
[[ "$(git branch --show-current)" == "main" ]] || die "Start from the main branch."
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] ||
    die "main isn't the same as origin/main. Pull first."
# Tags were fetched just above, so one already on GitHub is found here too.
if git rev-parse -q --verify "refs/tags/v$version" >/dev/null; then
    die "The tag v$version already exists."
fi

prepare() {
    require bun "https://bun.sh"
    local latest
    latest="$(sed -n 's/.*latest: "\([^"]*\)".*/\1/p' "$versions_file")"
    is_newer "$version" "$latest" || die "$version isn't newer than the latest version, $latest."
    # Fails, saying so, if nothing is waiting to be released.
    bash scripts/release-notes.sh Unreleased >/dev/null

    git switch -c "release/v$version" --quiet
    info "Setting the changelog and the latest version"
    # A fresh empty "Unreleased" above the section that now belongs to this version.
    awk -v version="$version" -v today="$(date -u +%F)" '
        $0 == "## [Unreleased]" {
            print
            print ""
            printf "## [%s] - %s\n", version, today
            next
        }
        { print }
    ' CHANGELOG.md >CHANGELOG.md.tmp && mv CHANGELOG.md.tmp CHANGELOG.md
    replace_in "$versions_file" "latest: \"[^\"]*\"" "latest: \"$version\""

    bash scripts/release-check.sh "$version"
    info "Running the checks"
    bun run check

    git add CHANGELOG.md "$versions_file"
    git commit --quiet -m "chore(release): v$version"
    info "Done. The release commit is on the branch release/v$version"
    printf '\nNext:\n  1. git push -u origin release/v%s, and open a pull request into main\n' "$version"
    printf '  2. Merge it once it is green\n  3. git switch main && git pull\n'
    printf '  4. bun run release tag %s\n' "$version"
}

tag() {
    bash scripts/release-check.sh "$version"

    printf '\nThis tags the current main as v%s and pushes the tag.\n' "$version"
    printf 'That starts the release: the build, the tests on each system, and publishing.\n\n'
    bash scripts/release-notes.sh "$version"
    if [[ $yes != "--yes" ]]; then
        printf '\nType v%s to go ahead: ' "$version"
        read -r answer
        [[ $answer == "v$version" ]] || die "Not confirmed. Nothing was tagged."
    fi

    git tag -a "v$version" -m "Lo! Quiz v$version"
    git push origin "refs/tags/v$version"
    info "Pushed v$version. Watch it in the Actions tab on GitHub."
}

"$step"
