#!/bin/sh
# Adds Money Rain to the app launcher of the current user. No administrator rights, no downloads.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
data=${XDG_DATA_HOME:-$HOME/.local/share}
dir=$data/money-rain
case $dir in *[!A-Za-z0-9/._-]*) echo "The path $dir has characters a launcher entry cannot hold safely. Open money-rain.html directly instead." >&2; exit 1 ;; esac
if command -v sha256sum >/dev/null 2>&1; then (cd "$here" && sha256sum --quiet -c SHA256SUMS) || { echo "The files are damaged or were changed. Please download them again." >&2; exit 1; }; fi

page="file://$dir/money-rain.html"
run=
for b in google-chrome-stable google-chrome chromium chromium-browser brave-browser microsoft-edge-stable; do
  if command -v "$b" >/dev/null 2>&1; then run="$b --user-data-dir=$dir/profile --no-first-run --start-fullscreen --app=$page"; break; fi
done
if [ -z "$run" ] && command -v firefox >/dev/null 2>&1; then run="firefox --new-window $page"; fi
[ -n "$run" ] || run="xdg-open $page"

mkdir -p "$dir" "$data/applications"
install -m 644 "$here/money-rain.html" "$here/icon.png" "$dir/"
cat > "$data/applications/money-rain.desktop" <<ENTRY
[Desktop Entry]
Type=Application
Name=Money Rain
Comment=3D money screensaver
Exec=$run
Icon=$dir/icon.png
Terminal=false
Categories=Graphics;
Keywords=money;gold;screensaver;
ENTRY
echo "Installed. Look for Money Rain in your app launcher."
