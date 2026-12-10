#!/bin/bash
set -euo pipefail

TITLE=$(osascript -e 'text returned of (display dialog "Quick-add to DayLoop & Apple Reminders:" default answer "" with title "DayLoop Quick Add" buttons {"Cancel", "Add"} default button "Add")' 2>/dev/null || true)

if [ -z "$TITLE" ]; then
  exit 0
fi

MINS=$(osascript -e 'text returned of (display dialog "Planned minutes:" default answer "30" with title "DayLoop Quick Add" buttons {"Cancel", "Save"} default button "Save")' 2>/dev/null || echo "30")

/Users/apple/.local/node/bin/node /Users/apple/.gemini/antigravity/scratch/dayloop/scripts/mac-reminders-sync.mjs add "$TITLE" "${MINS:-30}"

osascript -e 'on run argv' -e 'display notification ((item 1 of argv) & " added to DayLoop & Apple Reminders") with title "DayLoop"' -e 'end run' "$TITLE"
