#!/bin/sh
# Removes what install.sh added, including the saved settings.
set -eu
data=${XDG_DATA_HOME:-$HOME/.local/share}
[ -n "$data" ] || exit 1
rm -f -- "$data/applications/money-rain.desktop" "$data/applications/money-rain-cpu.desktop" "$data/money-rain/money-rain.html" "$data/money-rain/money-rain-cpu.html" "$data/money-rain/icon.png"
rm -rf -- "$data/money-rain/profile"
rmdir -- "$data/money-rain" 2>/dev/null || true
echo "Removed."
