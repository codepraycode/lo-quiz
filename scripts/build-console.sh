#!/usr/bin/env bash
# Builds the console as a single executable with the game screens inside.
#
#   bun run build:console          for this computer
#   bun run build:console --all    every release target, zipped
#
# Set LOQUIZ_VERSION to stamp a version (the release workflow does).
# Set LOQUIZ_CLOUD_URL to build for another cloud, such as your own deployment.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

version="${LOQUIZ_VERSION:-0.0.0-dev}"
[[ $version =~ ^[0-9A-Za-z.+-]+$ ]] || die "Bad version: $version"

cloud="${LOQUIZ_CLOUD_URL:-https://loquiz-web.vercel.app}"
[[ $cloud =~ ^https?://[0-9A-Za-z.:/-]+$ ]] || die "Bad cloud address: $cloud"

all=false
case "${1:-}" in
    "") ;;
    --all) all=true ;;
    *) die "Unknown option: $1" ;;
esac

require bun "https://bun.sh"
if $all; then require zip "Needed to package the release."; fi

info "Building the game screens"
bun run --filter @lo-quiz/play build

rm -rf dist
mkdir -p dist/.build
entry=dist/.build/entry.ts

# An entry file that imports every screen file, so Bun embeds them.
info "Embedding the screens"
{
    i=0
    map=""
    while IFS= read -r file; do
        path="${file#apps/play/dist}"
        printf 'import a%s from "../../%s" with { type: "file" };\n' "$i" "$file"
        map="$map    [\"$path\", a$i as unknown as string],"$'\n'
        i=$((i + 1))
    done < <(find apps/play/dist -type f | LC_ALL=C sort)
    printf 'import { start } from "../../apps/console/src/start";\n'
    printf 'const assets = new Map<string, string>([\n%s]);\n' "$map"
    printf 'start({ assets, version: "%s", cloudUrl: "%s", open: true });\n' "$version" "$cloud"
} >"$entry"

# compile <outfile> [bun target]
compile() {
    bun build --compile --minify ${2:+--target="$2"} "$entry" --outfile "$1"
}

if $all; then
    bun scripts/third-party-notices.ts dist/.build/third-party-notices.txt
    # name:target:binary. "baseline" x64 builds also run on older CPUs without AVX2.
    for spec in \
        windows-x64:bun-windows-x64-baseline:lo-quiz.exe \
        macos-arm64:bun-darwin-arm64:lo-quiz \
        macos-x64:bun-darwin-x64-baseline:lo-quiz \
        linux-x64:bun-linux-x64-baseline:lo-quiz; do
        IFS=: read -r name target binary <<<"$spec"
        info "Compiling $name"
        folder="dist/.build/$name"
        mkdir -p "$folder"
        compile "$folder/$binary" "$target"
        cp release/how-to-start.txt "$folder/How to start.txt"
        cp LICENSE "$folder/LICENSE.txt"
        cp dist/.build/third-party-notices.txt "$folder/THIRD-PARTY-NOTICES.txt"
        # zip keeps the executable permission for macOS and Linux.
        (cd "$folder" && zip -q -r "$ROOT/dist/lo-quiz-$version-$name.zip" .)
    done
else
    compile dist/lo-quiz
fi

rm -rf dist/.build
info "Built into dist/"
