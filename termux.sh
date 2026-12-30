#!/usr/bin/env bash
# Run Couchbox on an Android phone, in Termux. First time and every time: bash termux.sh
# bash termux.sh dev        the newest of the "dev" branch, where things are tried first. It stays on that, with the same rooms, until...
# bash termux.sh main       ...this, which goes back to the newest of the usual one.
# bash termux.sh new-games  also picks up draft games while it runs, a minute at most after they're pushed (fetch-drafts.sh). Goes with the others.
# Works on wifi or as a hotspot. Set Termux's battery use to "Unrestricted" in Android settings, or Android may stop it.
cd "$(dirname "$0")" || exit 1
branch='' new_games=''
for word; do
  case $word in
    dev | main) branch=$word ;;
    new-games) new_games=$word ;;
    *) echo "It knows: dev, main, new-games. Not: $word"; exit 1 ;;
  esac
done
rooms=${ROOMS:-rooms}
# Without internet it takes what this phone already has of that branch. Rooms aren't part of a branch, so they stay; a copy of them is
# in rooms-before-switch, in case a newer version saved something the older one can't read.
switch() {
  local was=$(git rev-parse HEAD) from=$(git branch --show-current)
  # Said in full: a clone with only main doesn't fetch the others by itself.
  GIT_TERMINAL_PROMPT=0 timeout 60 git fetch -q origin "+refs/heads/$1:refs/remotes/origin/$1" || echo "Couldn't get the newest $1: using what's on this phone."
  if [ "$from" != "$1" ]; then
    if [ -d "$rooms" ]; then rm -rf rooms-before-switch && cp -r "$rooms" rooms-before-switch || return; fi
    if git show-ref -q --verify "refs/heads/$1"; then git checkout -q "$1"; else git checkout -q -b "$1" "refs/remotes/origin/$1"; fi || return
  fi
  git merge -q --ff-only "refs/remotes/origin/$1" || return
  [ ! -d node_modules ] || git diff --quiet "$was" HEAD -- package-lock.json || npm install --omit=dev --no-audit --no-fund ||
    echo "Couldn't download its libraries. If it doesn't start: bash termux.sh ${from:-main}"
}
if [ -n "$branch" ]; then
  switch "$branch" || { echo "Couldn't switch to $branch. Nothing is lost; without that word it starts what's here."; exit 1; }
  exec bash termux.sh $new_games # this file may be another one now
fi
command -v node >/dev/null || pkg install -y nodejs-lts || { echo "Couldn't install Node. Try: pkg install nodejs-lts"; exit 1; }
[ -d node_modules/ws ] && [ -d node_modules/qrcode ] || npm install --omit=dev --no-audit --no-fund || { echo "Couldn't download the two libraries it needs (internet is only needed for this once)."; exit 1; }
command -v termux-wake-lock >/dev/null && termux-wake-lock
stop() { trap - INT TERM EXIT; [ -n "$pid" ] && kill "$pid" 2>/dev/null; [ -n "$fetcher" ] && kill "$fetcher" 2>/dev/null; command -v termux-wake-unlock >/dev/null && termux-wake-unlock; echo; echo "Stopped. Scores are saved."; exit 0; }
trap stop INT TERM EXIT
export PORT="${PORT:-8080}" RESTARTS=1 # the loop below starts it again, so it can end by itself after an update
if [ "$(git branch --show-current 2>/dev/null)" = dev ]; then
  export SITE_LABEL="${SITE_LABEL-dev}"
  echo "This is dev. Back to the usual one: bash termux.sh main"
fi
if [ -n "$new_games" ]; then
  export DRAFTS="${DRAFTS:-$HOME/.couchbox-drafts}"
  bash fetch-drafts.sh "$DRAFTS" & fetcher=$!
  echo "New games show up by themselves while there's internet."
fi
echo "Starting… open the address below, plus /tv, on the big screen. Ctrl+C stops it."
while true; do node server.js & pid=$!; wait "$pid"; echo "It stopped; starting again…"; sleep 1; done
