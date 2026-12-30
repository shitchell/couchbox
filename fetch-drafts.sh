#!/usr/bin/env bash
# Keeps a folder of draft games the same as the "drafts" branch on GitHub, so a game made while people are playing shows up on a
# server that's running, without a restart. Usage: fetch-drafts.sh FOLDER [seconds between looks, 20]. The server needs DRAFTS=FOLDER.
# Only ever that branch, and only its .js files: main isn't touched. Whoever can push there decides what runs here, as with main.
# No internet, or no such branch? Then nothing changes, and it tries again.
into=${1:?which folder?} every=${2:-20}
from=${DRAFTS_REPO:-$(git -C "$(dirname "$0")" remote get-url origin)} || exit 1
mkdir -p "$into" && into=$(cd "$into" && pwd) || exit 1
work=$(mktemp -d) && trap 'rm -rf "$work"' EXIT
trap 'exit 0' INT TERM
git init -q --bare "$work/git" || exit 1
have=
look() {
  # A bad connection can hang for minutes otherwise.
  GIT_TERMINAL_PROMPT=0 timeout 30 git --git-dir="$work/git" fetch -q --depth 1 "$from" refs/heads/drafts 2>/dev/null || return
  local now f name
  now=$(git --git-dir="$work/git" rev-parse FETCH_HEAD) && [ "$now" != "$have" ] || return
  rm -rf "$work/new" && mkdir "$work/new"
  git --git-dir="$work/git" archive FETCH_HEAD | tar -x -C "$work/new" || return
  for f in "$work"/new/*.js; do
    [ -f "$f" ] && [ ! -L "$f" ] || continue
    name=$(basename "$f")
    cmp -s "$f" "$into/$name" && continue
    # Copied beside it first and then renamed, so the server never reads half a file.
    cp "$f" "$into/.$name.new" && mv "$into/.$name.new" "$into/$name" && echo "new game: $name"
  done
  for f in "$into"/*.js; do
    [ -f "$f" ] && [ ! -f "$work/new/$(basename "$f")" ] && rm "$f" && echo "taken away: $(basename "$f")"
  done
  have=$now
}
while true; do
  look
  sleep "$every" & wait $!
done
