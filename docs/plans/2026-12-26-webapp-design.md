# Installable web app, and moving a player

Status: agreed, not built. Comes after the phone's bar at the bottom, as both change the same pages.

## Decided

Shaun, 2026-12-26, on an app on an iPhone's home screen starting as a new player:

> 1, but detect if it's an iPhone and only offer the move code on those devices. androids could still get there through the settings menu with an import/export code (tied to the user id and/or private key), but we will outright show a modal to offer it to iPhone users the first time they open a newly installed version of the webapp

("1" was: a short one-time code, shown in the browser and typed in the installed app, brings the player over.)

- **iPhone:** the first time the installed app opens, a sheet offers to bring the player over.
- **Every phone:** Settings has "Move my player", to show a code or to type one. Nothing pops up on Android.

## Proposed by Claude, with its reasons

- **What moves:** the id, the private key, name, icon, color, points, history, hearts and settings. The id and key make it the same player in every room; the rest only lives on the phone.
- **The code is a ticket, not the key itself.** The old phone hands the server what moves, the server keeps it in memory under a short code, for one use and 10 minutes. A key is too long to type, and one that's written in a
  code would work forever for whoever sees it.
- **Longer than a room code, with a limit on wrong tries,** because it's worth more than a room code: whoever types it becomes that player.
- **Typing a code on a phone that already has a player** asks first, as it replaces that player.
- **Which phones:** `navigator.standalone` only exists on iPhones and iPads, and is true in an installed app. That also catches an iPad that says it's a Mac.
- **The sheet comes once.** "Start fresh" is as easy to tap as typing a code, and Settings still has it later.
- **Pages:** ask the network first and use the kept copy only without an answer, so an update is never held back.
