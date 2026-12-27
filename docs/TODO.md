# To do

Small and near first. Take things off when they're done.

## Near

- **Installable web app.** A manifest with icons, and a service worker that keeps the pages themselves, so it opens at once and says it's disconnected instead of showing a browser error. The games need the
  server, so no offline play. To know before starting:
  - Installing and service workers need https, so this is for a hosted server. At home, on plain http, nothing changes.
  - On an iPhone an icon on the home screen gets its own storage, so whoever opens it is a new player without points or history. That needs an answer first: a safe way to bring a player over, or accounts.
  - The pages reload themselves after an update. A service worker must not keep old ones alive: ask the network first, and use the kept copy only when there's no answer.
  - It would open in full screen on Android, without the switch in the settings.
- **The last answer before the winner:** is 5 seconds enough in Fib Factory, Doodle Bluff, Odd One Out and Comeback? If not, let a game ask for more (8 was suggested).
- **Round bets:** before nearly every round, or is that too often?

## Upkeep

From a code review on 2026-12-26, best value first.

- When next touched: tests build a game's context by hand in 16 places; code for rooms from before 2026-12-26 can go; rooms at home never expire.

## Later

- Accounts, so points and history don't live on one phone.
- A native speaker's look at the Taglish. Fib Factory first: a missing synonym lets somebody type the real answer as a fake.
- Moderation of names and drawings, before a server is open to many strangers.
- A license.
- The TV page on a screen that's taller than wide.
