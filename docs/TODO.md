# To do

Small and near first. Take things off when they're done.

## Near

- **Points to bet and spend.** Bets and the shop use the whole bank, on purpose, but during a game the phone's bar only shows the score. So somebody with 50,000 sees "0" and thinks there's nothing to bet with; "From your bank of
  50,000" is only in the bet sheet.
  - The bar shows one number, your total, during games too. Shaun: "I would just show your total, not your total and in-game separately". The score in this game is on the TV.
  - Proposed by Claude: the total is the bank plus what you've won in this game so far, so it goes up as you play, and all of it can be bet or spent, so the number is never more than you can use. To solve: the score only
    reaches the bank at the end, and can still go down until then (the wager in Brain Freeze). With "Only from this game", the bar shows what's left of that instead.
  - A setting for the host, "Points to bet and spend": "All your points" (as it is now, the default) or "Only from this game". Shaun: "it can be a way to prevent people from exponentially crushing the game if your in-game
    gamble or spending points are based on your performance in the game" and "make it a host setting".
  - Proposed by Claude for "Only from this game": it's a limit, and the points still go from and to the bank, so a bet can't decide who wins the game. Everybody starts with the same small amount (500), or nobody could bet on who
    wins or buy anything before the first points.
  - Points Poker ignores it. Shaun: "in either case, all points should be available for betting in the poker game".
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
