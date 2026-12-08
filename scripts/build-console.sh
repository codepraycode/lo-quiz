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

# cloudflared carries online joining (spec §4.5). Pinned, with the checksums GitHub lists.
cloudflared_version="2026.12.0"

# add_cloudflared <name> <folder>
add_cloudflared() {
    local asset sum file
    case "$1" in
        windows-x64)
            asset=cloudflared-windows-amd64.exe
            sum=d0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba
            ;;
        macos-arm64)
            asset=cloudflared-darwin-arm64.tgz
            sum=898c3fbb9660b56c1badc03e9cb978e9c503c206dc9ce611126da681de726d60
            ;;
        macos-x64)
            asset=cloudflared-darwin-amd64.tgz
            sum=09d1bf18ac1659e14d008e4111be2e312b0227173ace39f96219c8e1fa3bf5a7
            ;;
        linux-x64)
            asset=cloudflared-linux-amd64
            sum=55a73f40dfac9bee4a3bde83d8e8ff9364ba35816c4921adca949dc4fb9ba3ef
            ;;
        *) die "No cloudflared for $1" ;;
    esac
    file="dist/.build/$asset"
    curl -fsSL --retry 3 -o "$file" \
        "https://github.com/cloudflare/cloudflared/releases/download/$cloudflared_version/$asset"
    echo "$sum  $file" | sha256sum --check --quiet || die "$asset isn't the expected file."
    case "$asset" in
        *.tgz) tar -xzf "$file" -C "$2" cloudflared ;;
        *.exe) cp "$file" "$2/cloudflared.exe" ;;
        *) cp "$file" "$2/cloudflared" ;;
    esac
    [[ $asset == *.exe ]] || chmod +x "$2/cloudflared"
    cp dist/.build/cloudflared-licence.txt "$2/CLOUDFLARED-LICENSE.txt"
}

# compile <outfile> [bun target]
compile() {
    bun build --compile --minify ${2:+--target="$2"} "$entry" --outfile "$1"
}

if $all; then
    bun scripts/third-party-notices.ts dist/.build/third-party-notices.txt
    require curl "Needed to fetch cloudflared."
    curl -fsSL --retry 3 -o dist/.build/cloudflared-licence.txt \
        "https://raw.githubusercontent.com/cloudflare/cloudflared/$cloudflared_version/LICENSE"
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
        add_cloudflared "$name" "$folder"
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
