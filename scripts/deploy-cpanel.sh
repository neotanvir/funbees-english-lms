#!/usr/bin/env bash
# FunBees English LMS — cPanel staging deploy (runs ON the cPanel host, via SSH or Terminal).
#
# Idempotent: safe to re-run for every milestone build. Does not touch the database.
# Usage:
#   bash deploy-cpanel.sh                     # full deploy
#   bash deploy-cpanel.sh --preflight-only    # just report host capability, change nothing

set -euo pipefail

APP_ROOT="${APP_ROOT:-$HOME/funbees-lms}"
BUNDLE="${BUNDLE:-$HOME/funbees-lms-cpanel-staging.zip}"
SITE_URL="${SITE_URL:-https://radiant-charcoal-camel.103-161-46-28.cpanel.site}"
PRISMA_VERSION="${PRISMA_VERSION:-5.22.0}"

PREFLIGHT_ONLY=0
[ "${1:-}" = "--preflight-only" ] && PREFLIGHT_ONLY=1

hr() { printf '%s\n' "-------------------------------------------------------"; }

# ---------------------------------------------------------------
# 1. Preflight: confirm the host can actually build/run this app.
# ---------------------------------------------------------------
hr
echo "PREFLIGHT — host capability"
hr

echo "whoami         : $(whoami)"
echo "home           : $HOME"
echo "node           : $(command -v node >/dev/null 2>&1 && node -v || echo 'NOT ON PATH — enter the Node app venv first')"
echo "npm            : $(command -v npm >/dev/null 2>&1 && npm -v || echo 'NOT ON PATH')"
echo "unzip          : $(command -v unzip >/dev/null 2>&1 && echo yes || echo 'MISSING — extract via cPanel File Manager instead')"

# Process limits matter more than RAM on shared cPanel/CloudLinux hosts:
# `npm install` fans out worker processes and is the usual cause of a silent
# mid-install kill. Entry Processes (LVE EP) is the ceiling cPanel enforces.
echo
echo "PROCESS / RESOURCE LIMITS"
echo "max user processes (ulimit -u) : $(ulimit -u)"
echo "max open files    (ulimit -n) : $(ulimit -n)"
echo "virtual memory    (ulimit -v) : $(ulimit -v)"
echo "cpu cores visible (nproc)     : $(nproc 2>/dev/null || echo '?')"
echo "current process count          : $(ps -u "$(whoami)" --no-headers 2>/dev/null | wc -l)"

if [ -r /proc/self/limits ]; then
  echo
  echo "kernel-reported limits:"
  grep -E 'Max processes|Max open files|Max address space' /proc/self/limits || true
fi

# CloudLinux exposes per-account LVE faults here when present.
if [ -r /proc/user_beancounters ]; then
  echo
  echo "user_beancounters (watch the 'failcnt' column — any non-zero means you hit a cap):"
  head -20 /proc/user_beancounters || true
fi

echo
echo "MEMORY / DISK"
free -m 2>/dev/null || echo "free: unavailable (normal on CloudLinux)"
df -h "$HOME" | tail -1
if command -v quota >/dev/null 2>&1; then quota -s 2>/dev/null || true; fi

echo
echo "NOTE: cPanel UI → Resource Usage shows the authoritative Entry Processes /"
echo "      Number of Processes caps and whether this account has been throttled."

if [ "$PREFLIGHT_ONLY" -eq 1 ]; then
  echo
  echo "Preflight only — nothing deployed."
  exit 0
fi

# ---------------------------------------------------------------
# 2. Extract the prebuilt bundle.
# ---------------------------------------------------------------
hr
echo "DEPLOY — extracting bundle"
hr

if [ ! -f "$BUNDLE" ]; then
  echo "ERROR: bundle not found at $BUNDLE" >&2
  exit 1
fi

mkdir -p "$APP_ROOT"
cd "$APP_ROOT"

# Replace the build output wholesale so stale chunks can never be served.
# public/ goes too: unzip overwrites but never deletes, so a static file removed
# from the repository would otherwise live on the host forever. That is not
# hypothetical — a deleted public/robots.txt kept shadowing the robots.ts route
# through two deploys, so the generated file never reached a crawler.
# node_modules is deliberately preserved to keep the npm step cheap.
rm -rf .next public
unzip -oq "$BUNDLE" -d "$APP_ROOT"

# Guard against the Windows-packaged archive defect: entries written with
# backslash separators extract as literal flat filenames on Linux.
if ls -1 "$APP_ROOT" | grep -q '\\'; then
  echo "ERROR: bundle extracted flat filenames containing backslashes." >&2
  echo "       Repackage on Windows with scripts/package-cpanel.ps1 and redeploy." >&2
  exit 1
fi

if [ ! -f "$APP_ROOT/.next/BUILD_ID" ]; then
  echo "ERROR: .next/BUILD_ID missing after extraction — bundle is incomplete." >&2
  exit 1
fi
echo "extracted build id: $(cat "$APP_ROOT/.next/BUILD_ID")"

# ---------------------------------------------------------------
# 3. Install runtime dependencies only.
# ---------------------------------------------------------------
hr
echo "DEPLOY — installing production dependencies"
hr

# Single-threaded install keeps the process count under the LVE entry-process cap.
npm install --omit=dev --no-audit --no-fund --maxsockets=3

# ---------------------------------------------------------------
# 4. Generate the Prisma client for THIS platform.
# ---------------------------------------------------------------
hr
echo "DEPLOY — generating Prisma client"
hr

# src/lib/prisma.ts instantiates PrismaClient at module load, so a missing or
# Windows-built client crashes the app on first request. The engine binary is
# platform-specific, so it must be generated here on Linux and never shipped.
#
# The `prisma` CLI lives in devDependencies, which --omit=dev skips, so install
# it transiently without writing it into package.json.
if [ ! -x node_modules/.bin/prisma ]; then
  echo "prisma CLI absent (devDependency); installing transiently..."
  npm install "prisma@${PRISMA_VERSION}" --no-save --no-audit --no-fund --maxsockets=3
fi

./node_modules/.bin/prisma generate

# ---------------------------------------------------------------
# 5. Restart Passenger.
# ---------------------------------------------------------------
hr
echo "DEPLOY — restarting application"
hr

mkdir -p "$APP_ROOT/tmp"
touch "$APP_ROOT/tmp/restart.txt"
echo "touched $APP_ROOT/tmp/restart.txt"

# ---------------------------------------------------------------
# 6. Verify.
# ---------------------------------------------------------------
hr
echo "VERIFY — health endpoint"
hr

# Passenger spawns the worker lazily on the first request, so poll rather than
# judging the deploy on a single cold-start call.
for attempt in 1 2 3 4 5 6; do
  code=$(curl -s -o /tmp/funbees-health.$$ -w '%{http_code}' --max-time 30 "$SITE_URL/api/health" || echo "000")
  if [ "$code" = "200" ]; then
    echo "health: HTTP 200"
    cat /tmp/funbees-health.$$; echo
    rm -f /tmp/funbees-health.$$
    echo
    echo "DEPLOY OK — $SITE_URL"
    exit 0
  fi
  echo "attempt $attempt: HTTP $code (waiting for Passenger to spawn...)"
  sleep 5
done

rm -f /tmp/funbees-health.$$
echo
echo "ERROR: health check did not return 200." >&2
echo "Check the Node app's stderr log in cPanel → Setup Node.js App, and confirm:" >&2
echo "  - Application root  = $APP_ROOT" >&2
echo "  - Startup file      = server.js" >&2
echo "  - Application mode  = production" >&2
exit 1
