#!/bin/bash
set -euo pipefail

PLIST_PATH="$HOME/Library/LaunchAgents/com.dayloop.reminders-sync.plist"
mkdir -p "$HOME/Library/LaunchAgents"

cat > "$PLIST_PATH" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.dayloop.reminders-sync</string>
  <key>ProgramArguments</key>
  <array>
    <string>/Users/apple/.local/node/bin/node</string>
    <string>/Users/apple/.gemini/antigravity/scratch/dayloop/scripts/mac-reminders-sync.mjs</string>
  </array>
  <key>StartInterval</key>
  <integer>300</integer>
  <key>RunAtLoad</key>
  <true/>
  <key>StandardOutPath</key>
  <string>/tmp/dayloop-sync.log</string>
  <key>StandardErrorPath</key>
  <string>/tmp/dayloop-sync.err.log</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST_PATH" 2>/dev/null || true
launchctl load "$PLIST_PATH"
echo "DayLoop background Apple Reminders sync installed (runs every 5 minutes)."
