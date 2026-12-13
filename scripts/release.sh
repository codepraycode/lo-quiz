#!/usr/bin/env bash
# Releases the console: commits what is waiting (if you agree), runs the checks, dates the
# changelog, sets the version, commits, tags and pushes. The pushed tag makes GitHub Actions
# build and publish the release. It asks before committing and before publishing.
#
#   bun run release              suggests the next version
#   bun run release 0.3.0
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

repo="${RELEASE_DIR:-$ROOT}" # another repository, for the tests
cd "$repo"
changelog="CHANGELOG.md"
versions="apps/web/src/lib/console-versions.ts"

answer="" message="" # filled in by ask, which ShellCheck can't see

# ask <question> <variable>: an empty answer if there is no one to ask.
ask() {
    printf '%s ' "$1"
    read -r "${2?}" || printf -v "$2" ''
}

branch="$(git symbolic-ref --short HEAD 2>/dev/null || true)"
[[ $branch == main ]] || die "Releases are made from main, and this is '${branch:-no branch}'."
info "Checking GitHub for newer commits"
git fetch --quiet --tags origin main || die "Couldn't reach GitHub."
git merge-base --is-ancestor origin/main HEAD || die "main is behind GitHub. Run: git pull"

current="$(sed -n 's/^ *latest: "\([0-9.]*\)",$/\1/p' "$versions")"
[[ -n $current ]] || die "Couldn't find 'latest' in $versions"
IFS=. read -r was_major was_minor was_patch <<<"$current"

version="${1:-}"
if [[ -z $version ]]; then
    suggested="$was_major.$was_minor.$((was_patch + 1))"
    [[ $current != 0.0.0 ]] || suggested="0.1.0"
    ask "Version to release [$suggested]:" version
    version="${version:-$suggested}"
fi
[[ $version =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]] ||
    die "A version looks like 0.3.0, not '$version'."
major="${BASH_REMATCH[1]}" minor="${BASH_REMATCH[2]}" patch="${BASH_REMATCH[3]}"
((major > was_major ||
    (major == was_major && minor > was_minor) ||
    (major == was_major && minor == was_minor && patch > was_patch))) ||
    die "$version is not newer than $current."
! git rev-parse -q --verify "refs/tags/v$version" >/dev/null ||
    die "The tag v$version already exists."

notes() { bash "$ROOT/scripts/release-notes.sh" Unreleased "$changelog" 2>/dev/null; }
notes >/dev/null || die "Nothing is listed under 'Unreleased' in $changelog."

if [[ -n $(git status --porcelain) ]]; then
    info "This work is not committed yet:"
    git status --short
    ask "Commit all of it into this release? [y/N]" answer
    [[ $answer == [yY] ]] || die "Nothing was changed. Commit or stash it, then run this again."
    ask "Commit message [chore: changes for v$version]:" message
    git add --all
    git commit --quiet -m "${message:-chore: changes for v$version}"
fi

info "Running the checks"
bun run check || die "The checks failed, so nothing was released."

while true; do
    info "Release notes for v$version"
    notes || die "Nothing is listed under 'Unreleased' in $changelog."
    printf '\n'
    ask "Publish v$version? y = yes, e = edit the notes first, N = stop [y/e/N]" answer
    case "$answer" in
        [yY]) break ;;
        # Word splitting is wanted: EDITOR may carry options, such as "code --wait".
        [eE]) ${EDITOR:-nano} "$changelog" ;;
        *) die "Not published. Run this again when you are ready." ;;
    esac
done

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
awk -v heading="## [$version] - $(date +%F)" '
    $0 == "## [Unreleased]" { print; print ""; print heading; next }
    { print }
' "$changelog" >"$work/changelog"
sed "s/^\( *latest: \"\)[0-9.]*\",\$/\1$version\",/" "$versions" >"$work/versions"
# Written into the existing files, so their permissions stay as they were.
cat "$work/changelog" >"$changelog"
cat "$work/versions" >"$versions"

git add "$changelog" "$versions"
git commit --quiet -m "chore(release): v$version"
git tag "v$version"

info "Pushing to GitHub"
# Both or neither, so a tag never arrives without its commit.
git push --atomic origin main "v$version" ||
    die "The push failed. v$version is committed and tagged here. Once the cause is fixed, run:
    git push --atomic origin main v$version"

info "Done. GitHub is now building v$version. It takes a few minutes:"
printf '    https://github.com/codepraycode/lo-quiz/actions\n'
