# To do

Small and near first. Take things off when they're done.

## Near

- **Bet sheet:** "Betting is closed" instead of "Sorry, betting is closed", in both languages.
- **The phone's bar at the bottom.** Move the bar with the name, horn and points from the top to the bottom, still always in view. Tapping the name opens a small pop-up menu with Settings, History, Sit out,
  Where I'm from and Leave room, instead of going straight to the name and icon sheet. That sheet then only has the name, icon and color: "Where I'm from" and "Leave room" move out of it. To settle first:
  - "Leave room" next to "Leave game" is easy to mix up, so keep them apart, and ask before leaving the room.
  - "Where I'm from" is in the lobby and in Settings too. It should stay easy to find for newcomers.
  - "Change my name, icon or color" then needs a place: in that menu, or only in Settings, where it already is.
  - Sit out is "Leave game" or "Jump in" during a game. The buttons it replaces at the end of the page go; the host's Pause, Skip ahead and End game stay, or move to the menu too.
  - The bar must not cover the last button on a page, the joystick, the swipe pad or the slingshot, nor sit where the phone's own home gesture is, and it has to get out of the way of the on-screen keyboard.
  - Sheets leave room for the bar at the top now (`#modal` in `play.css`), and pop-up messages have their own place.
- **Blackjack at the card table,** in place of Omaha and "Draw, 2s Wild". Hold'em and Five-Card Draw stay.
  - The taking out is small: two entries in `KINDS` in `poker.js`, then what only they used (`use` and `wild` in `cards.js`, `bots/holdings.js` and their tests). A room that remembers one of them has to fall back to Hold'em,
    and one saved in the middle of such a hand has to finish it.
  - Blackjack isn't another kind of poker hand: everybody plays the house, not each other, with no pot, and hit, stand, double and split instead of check, call and raise. So it's its own flow with the same cards, stacks
    and buy-in, and bots need to learn it. It can be played alone.
  - To settle first: is it a choice in Points Poker (then does the name still fit?) or its own card on the menu? Does everybody decide at once, which suits a party, or in turn? Points won from the house are new
    points, so check that it can't be farmed. House rules: when the dealer stands, what a blackjack pays, whether splitting is worth having.
- **The TV on top of the phone's page,** a switch in Settings under "This phone", off at first. Shaun: "for testing, I've been using Android's half-screen split-screen apps with brave and chrome, one browser opened
  to a tv url and one opened as a client. would be easier to just have an iframe in the top part of the screen with the TV url". Comes with the bar at the bottom, as both change the same page.
  - An iframe with `/tv?c=CODE`, laid out at 1280 x 720 and scaled down to the phone's width, so it looks like the real TV instead of a page squeezed onto a phone.
  - It stays in view while the page scrolls under it. The joystick, swipe pad and drawing pad have to fit in what's left.
  - Without sound, and not counted as a TV, so the room isn't listed as having one because of it.
  - It shares the browser's storage with the phone's page, so it must not change which room a TV in that browser remembers.
- **Points to bet and spend.** Bets and the shop use the whole bank, on purpose, but during a game the phone's bar only shows the score. So somebody with 50,000 sees "0" and thinks there's nothing to bet with; "From your bank of
  50,000" is only in the bet sheet.
  - The bar shows one number, your total, during games too. Shaun: "I would just show your total, not your total and in-game separately". The score in this game is on the TV.
  - Proposed by Claude: the total is the bank plus what you've won in this game so far, so it goes up as you play, and all of it can be bet or spent, so the number is never more than you can use. To solve: the score only
    reaches the bank at the end, and can still go down until then (the wager in Brain Freeze). With "Only from this game", the bar shows what's left of that instead.
  - A setting for the host, "Points to bet and spend": "All your points" (as it is now, the default) or "Only from this game". Shaun: "it can be a way to prevent people from exponentially crushing the game if your in-game
    gamble or spending points are based on your performance in the game" and "make it a host setting".
  - Proposed by Claude for "Only from this game": it's a limit, and the points still go from and to the bank, so a bet can't decide who wins the game. Everybody starts with the same small amount (500), or nobody could bet on who
    wins or buy anything before the first points.
  - Points Poker ignores it. Shaun: "in either case, all points should be available for betting in the poker game". "Bring it all" does that now, but the table starts on "Bring 1,000", so make "Bring it all" the default.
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

- **Two tests that fail by themselves,** not because the machine is busy. `maze-stick` drags the joystick's center under a spot it uses again, and can read a direction that's 200 ms old. `mixed` sends "skip" until
  the phase changes, so one too many can end the next phase: wait for each to land, in one shared helper (`regressions` and `seen` already do, `language-ui` doesn't).
- **Faster tests:** they mostly wait for game clocks. 20 at once, at most 7 of them in a browser, took 173 seconds instead of 314.
- **Holes in the checks:** a new pool isn't looked at by `test/content.js`, and a new game without a bot brain can pass because another game's brain answers for it.
- **Saving:** one safe way to write every state file. A damaged list of finished games is taken for an empty one, and then overwritten.
- **Restarts:** a new language or player icon needs one, and nothing says so.
- **Phone redraws:** `play.js` lists which fields need one, so a new control can be forgotten. List what to ignore instead.
- When next touched: the setup screens of four games share most of their code; tests build a game's context by hand in 16 places; code for rooms from before 2026-12-26 can go; rooms at home never expire.

## Later

- Accounts, so points and history don't live on one phone.
- A native speaker's look at the Taglish. Fib Factory first: a missing synonym lets somebody type the real answer as a fake.
- Moderation of names and drawings, before a server is open to many strangers.
- A license.
- The TV page on a screen that's taller than wide.
