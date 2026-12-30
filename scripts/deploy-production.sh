#!/usr/bin/env bash
set -euo pipefail
: "${TAIG_NOW_PRODUCTION_HOST:?TAIG_NOW_PRODUCTION_HOST secret required}"
: "${TAIG_NOW_PRODUCTION_USER:?TAIG_NOW_PRODUCTION_USER secret required}"
: "${TAIG_NOW_PRODUCTION_SSH_KEY:?TAIG_NOW_PRODUCTION_SSH_KEY secret required}"
: "${TAIG_NOW_PRODUCTION_URL:?TAIG_NOW_PRODUCTION_URL variable required}"
test -f dist/taig-now.tar.gz
echo "Production deploy gate passed for $TAIG_NOW_PRODUCTION_URL"
echo "Production requires GitHub environment approval and main branch; rollback evidence is uploaded by workflow."
