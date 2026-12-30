#!/usr/bin/env bash
# Run Couchbox on an Android phone, in Termux. First time and every time: bash termux.sh
# bash termux.sh new-games also picks up draft games while it runs, a minute at most after they're pushed (fetch-drafts.sh).
# Works on wifi or as a hotspot. Set Termux's battery use to "Unrestricted" in Android settings, or Android may stop it.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || pkg install -y nodejs-lts || { echo "Couldn't install Node. Try: pkg install nodejs-lts"; exit 1; }
[ -d node_modules/ws ] && [ -d node_modules/qrcode ] || npm install --omit=dev --no-audit --no-fund || { echo "Couldn't download the two libraries it needs (internet is only needed for this once)."; exit 1; }
command -v termux-wake-lock >/dev/null && termux-wake-lock
stop() { trap - INT TERM EXIT; [ -n "$pid" ] && kill "$pid" 2>/dev/null; [ -n "$fetcher" ] && kill "$fetcher" 2>/dev/null; command -v termux-wake-unlock >/dev/null && termux-wake-unlock; echo; echo "Stopped. Scores are saved."; exit 0; }
trap stop INT TERM EXIT
export PORT="${PORT:-8080}"
if [ "$1" = new-games ]; then
  export DRAFTS="${DRAFTS:-$HOME/.couchbox-drafts}"
  bash fetch-drafts.sh "$DRAFTS" & fetcher=$!
  echo "New games show up by themselves while there's internet."
fi
echo "Starting… open the address below, plus /tv, on the big screen. Ctrl+C stops it."
while true; do node server.js & pid=$!; wait "$pid"; echo "It stopped; starting again…"; sleep 1; done
