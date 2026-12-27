# Bets and breathers: design

The owner decided what's quoted. The rest is Claude's, with Claude's reasons, and open to change.

## Breathers

**Breather** (new glossary word): a timed pause with nothing to do, such as the answer after a round or the scores in between. A **countdown** is the opposite: time you have to use.

| Topic | Decision | Rationale |
|---|---|---|
| Clock during a breather | Hidden, with a server setting to bring it back | "I think the ~5s pause countdown can hide the actual countdown text? makes it feel just a little more longer somehow haha. I'd make that a server setting so we can put it back if we want" |
| Breather after the last round | Shortened, with a server setting | "it feels unnecessary after the last round and before the win screen". He chose about 5 seconds over none, so the last answer is still seen; 0 skips it |
| The 3-2-1 before a round starts | Stays (Claude) | It tells you when to move |
| "Paused" | Still shown in a breather (Claude) | Otherwise a pause looks like a hang |

- Games say it where they start one: `breathe(c, phase, secs, last)` next to `enter()` in `games/lib.js`. The view carries `breather`, and both kinds of screen hide the clock.
- **Server settings** in `config.json`, with their defaults in one place in the code, because a hosted server's file may not have them: `breatherClock: false`, `lastBreather: 5`, `betsClosedSecs: 1.5`, and the existing `heartCount`.

## The clock and the points

On phones and the TV: the time has a clock icon, the points have a chip icon, and each sits on a slightly lighter, rounded background. "the points with their gamble icon and the countdown timer with its clock icon should have a slight
background with rounded corners to help distinguish / separate them". The horn stays in the exact middle of the phone's bar.

## Bets

| Topic | Decision | Rationale |
|---|---|---|
| Where | A sheet that opens from the points in the phone's top bar, for every kind of bet | "I might use this instead for pregame bets and for in-game bets" |
| When you can bet | The points light up, with a transition | "have it highlighted (with a css transition) when you can place bets" |
| How much | A slider instead of buttons | "right now it's almost overwhelming how much you have to read/parse in a limited time for a super simple party game" |
| "No bet" button | Removed | Same. Not betting is just not opening it |
| Bets on a round | On who scores the most in it, yourself included | Chosen by the owner over "whether I get it right": the same idea as the pregame bet, in nearly every game |
| Time runs out with the sheet open | It says "Sorry, betting is closed" and closes itself after `betsClosedSecs` | "default 1.5s" |

- **The sheet:** who (one tap), how much (a slider, starting at a small amount, showing the points and what it could win), Place bet. Nothing else. A placed bet is shown instead, and can be changed until betting closes.
- **It never opens by itself,** and the rules screen on the phone goes back to being just the rules, with one short line about betting.
- **When a round's bets are open:** from the breather before the round until everyone has locked in ("before everyone is locked in"). In games that move (Bumper Brawl, Lights Out, Snake Pit, Blast Radius) there's nothing to lock in, so until the round
  starts. The first round has the pregame bet instead, unless the game has time to spare. Points Poker has its own bets, and Doodle Telephone has no rounds, so neither has them.
- **Who won the round:** the most points gained since it began. A tie splits the winnings. Nobody scored, or the game was ended: everybody gets their stake back.
- **The money:** from and to the bank, never the score, so bets can't decide the game. The same odds as before, and a lower limit than the pregame bet, because there are many rounds.
- Games with bots stay practice: the bank is restored afterwards, as now.
- Results are short: your own on your phone, and at most one line on the TV.
- A host switch for round bets, next to the one for side bets.
