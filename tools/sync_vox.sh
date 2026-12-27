#!/bin/sh
# Copies the game's voxel kit, the model files the site uses and the app icon into this site
# (public/assets/).
#
#   tools/sync_vox.sh                 # reads ../mini-clash (the game repo next to this one)
#   tools/sync_vox.sh /path/to/game   # or any other checkout of the game
#
# Re-run it whenever the game's characters or environments change; it overwrites the copies
# and writes public/assets/vox/SOURCE.txt (when, from which game commit, a checksum per file).
# It only reads the game repo: nothing there is ever changed. Afterwards, look at the page
# (README.md, "Preview") and retake the pictures (node tools/shoot.js).
#
# Copied:
#   design/roster/vox/vox.js          -> public/assets/vox/vox.js   (the kit, unmodified)
#   design/roster/vox/models/<MODELS> -> public/assets/vox/models/  (characters; env.js = hero dioramas)
#   design/icon/icon.png              -> public/assets/img/icon-*.png, public/apple-touch-icon.png (resized)
#   design/icon/favicon.png           -> public/favicon.png
set -eu

# The model files index.html loads (the heroes are in core.js and v3.js, the twelve minis in core.js,
# v2.js and v3.js). To show a mini from another file, add the file here and a <script> in index.html.
MODELS="core v2 v3 env"

HERE=$(cd "$(dirname "$0")/.." && pwd)
GAME=${1:-"$HERE/../mini-clash"}
GAME=$(cd "$GAME" && pwd)
KIT="$GAME/design/roster/vox"
OUT="$HERE/public/assets/vox"
IMG="$HERE/public/assets/img"

if [ ! -f "$KIT/vox.js" ]; then
  echo "No voxel kit at $KIT/vox.js: pass the game repo path as the first argument." >&2
  exit 1
fi

mkdir -p "$OUT/models" "$IMG"

# 1. the kit and the model files (old copies removed first)
rm -f "$OUT"/models/*.js
cp "$KIT/vox.js" "$OUT/vox.js"
for m in $MODELS; do cp "$KIT/models/$m.js" "$OUT/models/"; done

# 2. icons: favicon as is, the 1024 px icon resized (sips is built into macOS; ImageMagick
#    works too)
resize() { # resize <size> <src> <dst>
  if command -v sips >/dev/null 2>&1; then
    sips -s format png -z "$1" "$1" "$2" --out "$3" >/dev/null
  elif command -v magick >/dev/null 2>&1; then
    magick "$2" -resize "$1x$1" "$3"
  else
    echo "Neither sips nor ImageMagick found: copy and resize $2 by hand." >&2; return 1
  fi
}
cp "$GAME/design/icon/favicon.png" "$HERE/public/favicon.png"
resize 180 "$GAME/design/icon/icon.png" "$HERE/public/apple-touch-icon.png"
resize 96 "$GAME/design/icon/icon.png" "$IMG/icon-96.png"
resize 192 "$GAME/design/icon/icon.png" "$IMG/icon-192.png"

# 3. provenance
{
  echo "Synced by tools/sync_vox.sh on $(date -u '+%Y-%m-%d %H:%M UTC')"
  echo "from the game repo's design/roster/vox/ (models: $MODELS)"
  if git -C "$GAME" rev-parse --short HEAD >/dev/null 2>&1; then
    echo "game commit $(git -C "$GAME" rev-parse --short HEAD)$(git -C "$GAME" diff --quiet -- design/roster/vox design/icon 2>/dev/null || echo ' (with uncommitted changes)')"
  else
    echo "game commit: none (no commits yet)"
  fi
  echo
  echo "sha256 of the copies:"
  (cd "$HERE/public" && shasum -a 256 assets/vox/vox.js assets/vox/models/*.js)
} > "$OUT/SOURCE.txt"

echo "Copied the kit, $(ls "$OUT"/models/*.js | wc -l | tr -d ' ') model files and the icons from $GAME"
echo "Models: $(cd "$OUT/models" && ls *.js | tr '\n' ' ')"
