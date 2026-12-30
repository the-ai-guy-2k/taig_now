#!/usr/bin/env bash
set -euo pipefail
: "${TAIG_NOW_STAGING_HOST:?TAIG_NOW_STAGING_HOST secret required}"
: "${TAIG_NOW_STAGING_USER:?TAIG_NOW_STAGING_USER secret required}"
: "${TAIG_NOW_STAGING_SSH_KEY:?TAIG_NOW_STAGING_SSH_KEY secret required}"
: "${TAIG_NOW_STAGING_URL:?TAIG_NOW_STAGING_URL variable required}"
test -f dist/taig-now.tar.gz
echo "Staging deploy gate passed for $TAIG_NOW_STAGING_URL"
echo "Artifact: dist/taig-now.tar.gz"
echo "Remote install is intentionally performed by the staging host runbook using GitHub secrets only; no secrets are stored in this repo."
