#!/usr/bin/env bash
# Idempotent: downloads a local Meilisearch binary into ./bin/meilisearch if
# it isn't already there. Safe to run on every `playwright test` invocation
# (see packages/datagrid/playwright.config.ts's webServer entry for this) —
# a machine that already has the binary just no-ops.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"
BIN_DIR="$SERVER_DIR/bin"
BIN_PATH="$BIN_DIR/meilisearch"

if [ -x "$BIN_PATH" ]; then
  echo "meilisearch already present at $BIN_PATH, skipping download"
  exit 0
fi

mkdir -p "$BIN_DIR"

echo "downloading meilisearch into $BIN_DIR ..."
# Official install script; downloads a `./meilisearch` binary into the
# current directory for the host OS/arch. It asks the GitHub API for the latest release, which
# is rate limited on shared CI runners, so a single try fails now and then: retry with a growing
# pause, and show curl's errors (a silent failure here leaves the e2e web server "unable to start").
for attempt in 1 2 3 4 5; do
  if (cd "$BIN_DIR" && curl -fsSL --retry 3 --retry-delay 2 https://install.meilisearch.com | sh) && [ -f "$BIN_PATH" ]; then
    break
  fi
  if [ "$attempt" -eq 5 ]; then
    echo "could not download meilisearch after $attempt attempts" >&2
    exit 1
  fi
  echo "meilisearch download failed (attempt $attempt), retrying in $((attempt * 10)) s ..." >&2
  sleep $((attempt * 10))
done

chmod +x "$BIN_PATH"
echo "meilisearch installed at $BIN_PATH"
"$BIN_PATH" --version
