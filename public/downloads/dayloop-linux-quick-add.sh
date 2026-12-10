#!/usr/bin/env bash
# DayLoop Linux / macOS Terminal Quick-Add
# Usage: ./dayloop-linux-quick-add.sh "Read 20 pages" 20
set -euo pipefail

SUPABASE_URL="https://jpepebrcggascmsmckao.supabase.co"
ANON_KEY="sb_publishable_J0Ee6fDf8PKS-fEh0Qtehg_0839CBcT"
SESSION_FILE="$HOME/.dayloop-cli-session.json"

if [ ! -f "$SESSION_FILE" ]; then
  read -rp "DayLoop Email: " EMAIL
  read -rsp "DayLoop Password: " PASSWORD
  echo ""
  curl -fsSL -X POST "$SUPABASE_URL/auth/v1/token?grant_type=password" \
    -H "apikey: $ANON_KEY" -H "Content-Type: application/json" \
    -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" > "$SESSION_FILE"
  chmod 600 "$SESSION_FILE"
fi

TITLE="${1:-}"
MINS="${2:-30}"
if [ -z "$TITLE" ]; then
  read -rp "Habit Title: " TITLE
fi
[ -z "$TITLE" ] && exit 0

TOKEN=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$SESSION_FILE','utf8')).access_token)")
USER_ID=$(node -e "console.log(JSON.parse(require('fs').readFileSync('$SESSION_FILE','utf8')).user.id)")
TODAY=$(date +%Y-%m-%d)

curl -fsSL -X POST "$SUPABASE_URL/rest/v1/habits" \
  -H "apikey: $ANON_KEY" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "Prefer: return=minimal" \
  -d "{\"user_id\":\"$USER_ID\",\"title\":$(node -e "console.log(JSON.stringify(process.argv[1]))" "$TITLE"),\"planned_minutes\":$MINS,\"recurrence_type\":\"once\",\"start_date\":\"$TODAY\",\"end_date\":\"$TODAY\"}"

echo "Added '$TITLE' ($MINS mins) to DayLoop for $TODAY!"
