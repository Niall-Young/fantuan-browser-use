#!/usr/bin/env sh
set -eu

REPO="${QUICK_BU_REPO:-Niall-Young/fantuan-browser-use}"
VERSION="${QUICK_BU_VERSION:-latest}"
STATE_DIR="${QUICK_BU_STATE_DIR:-$HOME/.quick-bu}"
INSTALL_DIR="${QUICK_BU_APP_DIR:-$STATE_DIR/app}"
BIN_DIR="$HOME/.local/bin"
SKIP_SKILL="${QUICK_BU_SKIP_SKILL:-0}"
TOKEN="${GITHUB_TOKEN:-${GH_TOKEN:-}}"

need_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Error: required command '$1' not found." >&2
    exit 1
  fi
}

need_cmd node
need_cmd curl
need_cmd tar

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js >= 20 is required (found $(node -v))." >&2
  exit 1
fi

if [ "$VERSION" = "latest" ]; then
  API_URL="https://api.github.com/repos/$REPO/releases/latest"
else
  API_URL="https://api.github.com/repos/$REPO/releases/tags/$VERSION"
fi

TMP_DIR="$(mktemp -d "${TMPDIR:-/tmp}/quick-bu-install.XXXXXX")"
STAGING_DIR="${INSTALL_DIR}.staging.$$"
BACKUP_DIR="${INSTALL_DIR}.bak.$$"

cleanup() {
  rm -rf "$TMP_DIR" "$STAGING_DIR"
}
trap cleanup EXIT INT TERM

echo "Fetching release metadata from $REPO ($VERSION)..."
RELEASE_JSON="$TMP_DIR/release.json"
if [ -n "$TOKEN" ]; then
  curl -fsSL \
    -H "Accept: application/vnd.github+json" \
    -H "User-Agent: quick-bu-installer" \
    -H "Authorization: Bearer $TOKEN" \
    "$API_URL" -o "$RELEASE_JSON"
else
  curl -fsSL \
    -H "Accept: application/vnd.github+json" \
    -H "User-Agent: quick-bu-installer" \
    "$API_URL" -o "$RELEASE_JSON"
fi

TAG_NAME="$(node -e "const d = JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8')); console.log(d.tag_name || '');" "$RELEASE_JSON")"
TARBALL_URL="$(node -e "const d = JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8')); console.log(d.tarball_url || '');" "$RELEASE_JSON")"

if [ -z "$TAG_NAME" ] || [ -z "$TARBALL_URL" ]; then
  echo "Error: invalid GitHub Release response from $API_URL" >&2
  exit 1
fi

echo "Downloading Quick BU $TAG_NAME..."
TARBALL_PATH="$TMP_DIR/release.tar.gz"
if [ -n "$TOKEN" ]; then
  curl -fsSL \
    -H "Accept: application/vnd.github+json" \
    -H "User-Agent: quick-bu-installer" \
    -H "Authorization: Bearer $TOKEN" \
    "$TARBALL_URL" -o "$TARBALL_PATH"
else
  curl -fsSL \
    -H "Accept: application/vnd.github+json" \
    -H "User-Agent: quick-bu-installer" \
    "$TARBALL_URL" -o "$TARBALL_PATH"
fi

EXTRACT_DIR="$TMP_DIR/extract"
mkdir -p "$EXTRACT_DIR"
tar -xzf "$TARBALL_PATH" -C "$EXTRACT_DIR"

EXTRACTED_ROOT="$(node -e "
const fs = require('fs');
const path = require('path');
const root = process.argv[1];
const isRoot = (dir) =>
  fs.existsSync(path.join(dir, 'package.json')) &&
  fs.existsSync(path.join(dir, 'bin', 'quick-bu')) &&
  fs.existsSync(path.join(dir, 'src', 'cli.mjs'));
if (isRoot(root)) {
  console.log(root);
  process.exit(0);
}
for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const candidate = path.join(root, entry.name);
  if (isRoot(candidate)) {
    console.log(candidate);
    process.exit(0);
  }
}
process.exit(1);
" "$EXTRACT_DIR")"

if [ -z "$EXTRACTED_ROOT" ]; then
  echo "Error: release archive is missing expected CLI files." >&2
  exit 1
fi

mkdir -p "$(dirname "$INSTALL_DIR")" "$STAGING_DIR"
cp "$EXTRACTED_ROOT/package.json" "$STAGING_DIR/package.json"
cp -R "$EXTRACTED_ROOT/bin" "$STAGING_DIR/bin"
cp -R "$EXTRACTED_ROOT/src" "$STAGING_DIR/src"
if [ -d "$EXTRACTED_ROOT/skill" ]; then
  cp -R "$EXTRACTED_ROOT/skill" "$STAGING_DIR/skill"
fi
chmod +x "$STAGING_DIR/bin/quick-bu"

if [ -e "$INSTALL_DIR" ]; then
  mv "$INSTALL_DIR" "$BACKUP_DIR"
fi
if mv "$STAGING_DIR" "$INSTALL_DIR"; then
  rm -rf "$BACKUP_DIR"
else
  if [ -e "$BACKUP_DIR" ] && [ ! -e "$INSTALL_DIR" ]; then
    mv "$BACKUP_DIR" "$INSTALL_DIR"
  fi
  exit 1
fi

mkdir -p "$BIN_DIR"
ln -sfn "$INSTALL_DIR/bin/quick-bu" "$BIN_DIR/quick-bu"
echo "Installed CLI: $BIN_DIR/quick-bu -> $INSTALL_DIR/bin/quick-bu ($TAG_NAME)"

if [ "$SKIP_SKILL" != "1" ] && [ -f "$INSTALL_DIR/skill/quick-bu/SKILL.md" ]; then
  "$INSTALL_DIR/bin/quick-bu" skill install
fi

case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *)
    echo ""
    echo "Note: $BIN_DIR is not in your PATH. Add this to your shell profile:"
    echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
    ;;
esac

echo ""
echo "Done! Next steps:"
echo "  1. Install the Quick BU Chrome extension (or load unpacked from extension/)"
echo "  2. Run: quick-bu status"
echo "  3. Upgrade both CLI and Skill anytime with: quick-bu update"
