# To do

Small and near first. Take things off when they're done.

## Near

- **Bet sheet:** "Betting is closed" instead of "Sorry, betting is closed", in both languages.
- **The phone's bar at the bottom.** Move the bar with the name, horn and points from the top to the bottom, still always in view. Tapping the name opens a small pop-up menu with Settings, History and Sit out, instead
  of going straight to the name and icon sheet. To settle first:
  - "Change my name, icon or color" then needs a place: in that menu, or only in Settings, where it already is.
  - Sit out is "Leave game" or "Jump in" during a game. The buttons it replaces at the end of the page go; the host's Pause, Skip ahead and End game stay, or move to the menu too.
  - The bar must not cover the last button on a page, the joystick, the swipe pad or the slingshot, nor sit where the phone's own home gesture is, and it has to get out of the way of the on-screen keyboard.
  - Sheets leave room for the bar at the top now (`#modal` in `play.css`), and pop-up messages have their own place.
- **Installable web app.** A manifest with icons, and a service worker that keeps the pages themselves, so it opens at once and says it's disconnected instead of showing a browser error. The games need the
  server, so no offline play. To know before starting:
  - Installing and service workers need https, so this is for a hosted server. At home, on plain http, nothing changes.
  - On an iPhone an icon on the home screen gets its own storage, so whoever opens it is a new player without points or history. That needs an answer first: a safe way to bring a player over, or accounts.
  - The pages reload themselves after an update. A service worker must not keep old ones alive: ask the network first, and use the kept copy only when there's no answer.
  - It would open in full screen on Android, without the switch in the settings.
- **The last answer before the winner:** is 5 seconds enough in Fib Factory, Doodle Bluff, Odd One Out and Comeback? If not, let a game ask for more (8 was suggested).
- **Round bets:** before nearly every round, or is that too often?

## Later

- Accounts, so points and history don't live on one phone.
- A native speaker's look at the Taglish. Fib Factory first: a missing synonym lets somebody type the real answer as a fake.
- Moderation of names and drawings, before a server is open to many strangers.
- A license.
- The TV page on a screen that's taller than wide.
