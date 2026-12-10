#!/bin/bash
set -euo pipefail

TITLE="${1:-}"
MINS="${2:-30}"

if [ -z "$TITLE" ]; then
  echo "Usage: mac-quick-add.sh \"Habit title\" [minutes]"
  exit 1
fi

/Users/apple/.local/node/bin/node /Users/apple/.gemini/antigravity/scratch/dayloop/scripts/mac-reminders-sync.mjs add "$TITLE" "$MINS"
osascript -e 'on run argv' -e 'display notification ((item 1 of argv) & " added to DayLoop & Apple Reminders") with title "DayLoop"' -e 'end run' "$TITLE"
