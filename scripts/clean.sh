#!/usr/bin/env bash
# Removes build output. Pass --deps to remove node_modules too.
# Never touches env files, console data (.data) or the database.
set -euo pipefail
# shellcheck source=scripts/lib.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
cd "$ROOT"

rm -rf dist apps/play/dist apps/web/.next
if [[ ${1:-} == "--deps" ]]; then
    rm -rf node_modules apps/*/node_modules packages/*/node_modules
fi
info "Clean"
