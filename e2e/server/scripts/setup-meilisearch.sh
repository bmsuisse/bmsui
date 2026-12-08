#!/usr/bin/env bash
# Idempotent: downloads a pinned local Meilisearch binary into ./bin/meilisearch if
# it isn't already there at that version. Safe to run on every `playwright test` invocation
# (see packages/datagrid/playwright.config.ts's webServer entry for this) —
# a machine that already has the binary just no-ops.
#
# The version and the sha256 of each platform's release asset are pinned: bump MEILI_VERSION
# and the checksums together (`gh api repos/meilisearch/meilisearch/releases/tags/vX.Y.Z
# --jq '.assets[] | [.name, .digest]'`). The CI cache key hashes this file.
set -euo pipefail

MEILI_VERSION="1.60.0"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(dirname "$SCRIPT_DIR")"
BIN_DIR="$SERVER_DIR/bin"
BIN_PATH="$BIN_DIR/meilisearch"

if [ -x "$BIN_PATH" ] && "$BIN_PATH" --version 2>/dev/null | grep -qF "$MEILI_VERSION"; then
  echo "meilisearch $MEILI_VERSION already present at $BIN_PATH, skipping download"
  exit 0
fi

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)
    ASSET="meilisearch-linux-amd64"
    SHA256="6aa190953325972b0b443927c906273db5a8600566c24771664d930765b575c4" ;;
  Linux-aarch64 | Linux-arm64)
    ASSET="meilisearch-linux-aarch64"
    SHA256="262ad9ec1ce5d0b6d80252aab6b154952273eb812174c4fd57908a3049c16c17" ;;
  Darwin-x86_64)
    ASSET="meilisearch-macos-amd64"
    SHA256="6f9d0703a73cdfee42699cbd310d615ccf9dae14d3e6260a0db573c79df3c9af" ;;
  Darwin-arm64)
    ASSET="meilisearch-macos-apple-silicon"
    SHA256="1b1664460d4b8889ff007155142cf321d33fe4a4f93793f635115d5601a41591" ;;
  *)
    echo "unsupported platform $(uname -s)-$(uname -m); download Meilisearch $MEILI_VERSION manually to $BIN_PATH" >&2
    exit 1 ;;
esac

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then sha256sum "$1" | cut -d' ' -f1; else shasum -a 256 "$1" | cut -d' ' -f1; fi
}

mkdir -p "$BIN_DIR"
TMP_PATH="$BIN_PATH.download"
URL="https://github.com/meilisearch/meilisearch/releases/download/v$MEILI_VERSION/$ASSET"

echo "downloading meilisearch $MEILI_VERSION ($ASSET) into $BIN_DIR ..."
# GitHub release downloads fail now and then on shared CI runners: retry with a growing pause
# and show curl's errors (a silent failure here leaves the e2e web server "unable to start").
for attempt in 1 2 3 4 5; do
  if curl -fsSL --retry 3 --retry-delay 2 -o "$TMP_PATH" "$URL" && [ "$(sha256_of "$TMP_PATH")" = "$SHA256" ]; then
    break
  fi
  rm -f "$TMP_PATH"
  if [ "$attempt" -eq 5 ]; then
    echo "could not download a checksum-verified meilisearch after $attempt attempts" >&2
    exit 1
  fi
  echo "meilisearch download or checksum failed (attempt $attempt), retrying in $((attempt * 10)) s ..." >&2
  sleep $((attempt * 10))
done

chmod +x "$TMP_PATH"
mv "$TMP_PATH" "$BIN_PATH"
echo "meilisearch installed at $BIN_PATH"
"$BIN_PATH" --version
