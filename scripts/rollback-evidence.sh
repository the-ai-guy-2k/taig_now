#!/usr/bin/env bash
set -euo pipefail
target="${1:-unknown}"
mkdir -p evidence
{
  echo "target=$target"
  echo "sha=${GITHUB_SHA:-local}"
  echo "ref=${GITHUB_REF:-local}"
  echo "run_id=${GITHUB_RUN_ID:-local}"
  echo "rollback=redeploy previous known-good artifact or revert merge commit, then health-check and record result"
  date -u +"recorded_at=%Y-%m-%dT%H:%M:%SZ"
} > "evidence/rollback-${target}.txt"
cat "evidence/rollback-${target}.txt"
