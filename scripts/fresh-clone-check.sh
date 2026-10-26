#!/usr/bin/env bash
# Proves a fresh clone installs, tests, rebuilds the derived data byte for byte and builds, with
# no node_modules, .next or data/local carried over from a working copy.
#
#   scripts/fresh-clone-check.sh            clone this repository's HEAD
#   scripts/fresh-clone-check.sh <git-url>  clone another remote, such as the GitHub one
#
# Network: pnpm install reads the npm registry and pnpm build fetches the Google fonts.
# The tests and `pnpm engine derive` run offline from the committed data/derived files.
# The embedding model is never downloaded, because only `pnpm engine build` and `match` need it.
set -euo pipefail

src="${1:-$(git -C "$(dirname "$0")/.." rev-parse --show-toplevel)}"
dir="$(mktemp -d "${TMPDIR:-/tmp}/specsieve-fresh.XXXXXX")"
trap 'rm -rf "$dir"' EXIT

step() { printf '\n== %s\n' "$1"; }

step "clone $src"
git clone --quiet --depth 1 "$( [ -d "$src" ] && echo "file://$src" || echo "$src")" "$dir/repo"
cd "$dir/repo"

step "install"
export ONNXRUNTIME_NODE_INSTALL_CUDA=skip
corepack enable
pnpm install --frozen-lockfile

step "test"
pnpm test

step "derive, which must reproduce the committed data/derived"
pnpm engine derive
git diff --exit-code --stat data/derived

step "build"
pnpm build

step "fresh clone passed"
