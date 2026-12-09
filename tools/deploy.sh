#!/usr/bin/env bash
# Uploads the game to https://game.caughtstudiobangla.com/ (cPanel hosting, no rsync there).
# Only tracked runtime files go up (commit first: new files must be tracked): index.html, css/, js/, assets/, icons/, sw.js, the manifest.
# Docs, tools, art sources, .env and reference photos never leave this machine.
# The server's own .htaccess (HTTPS redirect, no-cache for code; see docs/ARCHITECTURE.md) is not touched.
# The SSH host (an alias from ~/.ssh/config) is kept out of this public repo:
#   git config deploy.host <alias>      (once per checkout), or DEPLOY_HOST=<alias> tools/deploy.sh
set -euo pipefail

HOST="${DEPLOY_HOST:-$(git config deploy.host || true)}"
[ -n "$HOST" ] || { echo "no deploy host: git config deploy.host <ssh alias>" >&2; exit 1; }
DIR="${DEPLOY_DIR:-game.caughtstudiobangla.com}"        # document root, relative to the home folder

cd "$(dirname "$0")/.."

# Cache busting only works if every release has a new build name (js/version.js): refuse to
# upload over a live site that already has this one. FORCE=1 skips the check.
BUILD="$(sed -n "s/^export const BUILD = '\(.*\)';/\1/p" js/version.js)"
LIVE="$(curl -fsS -m 20 "https://${DIR}/js/version.js" 2>/dev/null | sed -n "s/^export const BUILD = '\(.*\)';/\1/p" || true)"
if [ -z "${FORCE:-}" ] && [ "$BUILD" = "$LIVE" ]; then
  echo "build $BUILD is already live: run node tools/set-version.mjs first (or FORCE=1)" >&2
  exit 1
fi
git ls-files index.html kick catch css js assets icons sw.js manifest.webmanifest \
  | grep -v '^assets/README' \
  | tar -czf - -T - \
  | ssh -o BatchMode=yes "$HOST" "cd ~/'$DIR' && tar -xzf - && find assets css icons js -type d -exec chmod 755 {} + && find assets css icons js index.html sw.js manifest.webmanifest -type f -exec chmod 644 {} +"
echo "uploaded build $BUILD (live was ${LIVE:-unknown})"
