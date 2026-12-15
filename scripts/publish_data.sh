#!/usr/bin/env bash
# SAVIMU — publish data files to the `data` branch.
# Each run rebuilds the branch as a single orphan commit and force-pushes it;
# run serialization is guaranteed by the workflow concurrency group.
set -euo pipefail
cd "$(dirname "$0")/.."

STAMP="$(date -u +'%Y-%m-%d %H:%M UTC')"

git config user.name  "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

git fetch origin data --depth 1 2>/dev/null || true

# stash published files outside the worktree before switching
TMPDIR_DATA="$(mktemp -d)"
cp publish/*.json publish/*.txt "$TMPDIR_DATA"/

# orphan branch with a clean tree — git rm clears tracked files, git clean
# clears untracked leftovers (artifacts/, publish/) that would otherwise leak in
git checkout --orphan data-tmp
git rm -rf --quiet . 2>/dev/null || true
git clean -fdx -q

cp "$TMPDIR_DATA"/* .
rm -rf "$TMPDIR_DATA"

git add -A
git commit -m "fresh proxies — ${STAMP}"
git push --force origin data-tmp:data
echo "data branch updated: $(git rev-parse --short HEAD) — ${STAMP}"
