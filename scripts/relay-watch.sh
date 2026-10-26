#!/usr/bin/env bash
# Relay watcher — waits for AG to publish a report, then prints it and exits.
#
# The repository is the message bus between the Lead Architect and AG: orders
# land in docs/relay/order-NNN.md, reports in docs/relay/report-NNN.md. This
# polls the remote for a given report and exits as soon as it appears, so the
# architect side needs no human to carry the reply back.
#
#   bash scripts/relay-watch.sh 001                        # wait for report-001.md
#   bash scripts/relay-watch.sh 001 30 7200                # poll every 30s, give up after 2h
#   RELAY_KIND=order bash scripts/relay-watch.sh 002       # AG waiting for its next order
#
# Both sides use this one script; RELAY_KIND picks which file to wait for and
# defaults to "report", which is the architect's side of the exchange.
#
# Exit codes: 0 report found and printed, 1 bad usage, 2 timed out.
#
# Only the remote is read. Nothing is fetched into the working tree and no
# branch is checked out, so this is safe to run while someone edits the repo.

set -uo pipefail

SEQ="${1:-}"
INTERVAL="${2:-60}"
TIMEOUT="${3:-14400}"   # 4 hours

if [ -z "$SEQ" ]; then
  echo "usage: relay-watch.sh <report-number> [poll-seconds] [timeout-seconds]" >&2
  exit 1
fi

# Accept 1 or 001 and normalise, so the caller does not have to care.
SEQ=$(printf '%03d' "$((10#${SEQ}))" 2>/dev/null) || {
  echo "report number must be numeric, got: ${1}" >&2
  exit 1
}

BRANCH="${RELAY_BRANCH:-main}"
REMOTE="${RELAY_REMOTE:-origin}"
KIND="${RELAY_KIND:-report}"

case "$KIND" in
  order|report) ;;
  *) echo "RELAY_KIND must be 'order' or 'report', got: ${KIND}" >&2; exit 1 ;;
esac

REPORT="docs/relay/${KIND}-${SEQ}.md"

echo "watching ${REMOTE}/${BRANCH} for ${REPORT}"
echo "polling every ${INTERVAL}s, giving up after ${TIMEOUT}s"

started=$(date +%s)
last_head=""

while :; do
  git fetch --quiet "$REMOTE" "$BRANCH" 2>/dev/null

  head=$(git rev-parse "${REMOTE}/${BRANCH}" 2>/dev/null)
  if [ -n "$head" ] && [ "$head" != "$last_head" ]; then
    [ -n "$last_head" ] && echo "  remote moved to ${head:0:8}"
    last_head="$head"
  fi

  if git cat-file -e "${REMOTE}/${BRANCH}:${REPORT}" 2>/dev/null; then
    echo
    echo "======================================================="
    echo "  ${REPORT}  (at ${head:0:8})"
    echo "======================================================="
    git show "${REMOTE}/${BRANCH}:${REPORT}"
    echo
    echo "======================================================="
    echo "  commits AG pushed for this cycle"
    echo "======================================================="
    # Everything on the remote that is not yet in the local branch.
    git log --oneline "${BRANCH}..${REMOTE}/${BRANCH}" 2>/dev/null | head -20
    exit 0
  fi

  now=$(date +%s)
  if [ $((now - started)) -ge "$TIMEOUT" ]; then
    echo "timed out after ${TIMEOUT}s; ${REPORT} never appeared" >&2
    exit 2
  fi

  sleep "$INTERVAL"
done
