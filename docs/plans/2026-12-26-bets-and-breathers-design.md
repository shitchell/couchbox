# Bets and breathers: design

**Built on 2026-12-26.** How it works now is in `docs/NOTES.md`; this keeps the reasons.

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

On phones and the TV: the time has a clock icon, the points have a dice icon, and each sits on a slightly lighter, rounded background. "the points with their gamble icon and the countdown timer with its clock icon should have a slight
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
- A host switch for round bets, next to the one for side bets.

### Secret bets

A host switch next to those two, for both kinds of bet. **On** by default (Claude: it's the fairer one, and the quote describes it as the fix).

| | While bets are open | After the round, or the game for the pregame bet |
|---|---|---|
| **On** | The TV shows dice and how many bets there are; they react to each new one. Nothing else is sent to the TV, or to any phone but the bettor's | Who bet on whom, and who won, for a moment, and only if there were bets |
| **Off** | Also who bet what, as it's placed | The same |

Rationale: "I might have a setting for anonymous bets (i.e.: it just shows some visual and maybe a counter to indicate each bet placed in a round) vs explicitly showing who bet what as each bet is placed. that should help mitigate people changing
outcomes to help / hurt people making bets. it should still show who bet/won after the round if bets were made"

With two or three people the number alone can be telling. That's fine (Claude). This replaced "at most one line on the TV" about results.

### Who may bet on what

A game opts in per round, and can also say no to one bettor, or to one bettor and target. The server checks it, the sheet leaves out what isn't possible, and the points don't light up for somebody who can't bet at all.

Rationale: "while I think games should opt in / out to betting per round, I'd ensure they also have a mechanism to prevent certain players from placing certain bets, namely the person answering the question in mind reader should probably be prohibited from
betting that round :p"

The question for each game (Claude): can this player decide the outcome, or do they know something the others don't? If saying no would itself give a secret away, that game or phase has no round bets instead.

| Game | Open until | Who can't, and why |
|---|---|---|
| Brain Freeze | Everybody has answered | You on yourself, once you've answered: first with the right answer is all but a sure win |
| Fib Factory | Everybody has voted | |
| Doodle Bluff | Everybody has voted | The artist, once their drawing is next: only they know the title. The first drawing has only the pregame bet: during the drawing nobody knows whose is first |
| Odd One Out | Everybody has written | Nobody once the answers are up: that's when the odd one out can work out who they are, and refusing only them would tell |
| Pin Drop | Everybody has pinned | |
| Mind Reader | Everybody has picked | The subject. Not with two players: the one guesser would win or get it back |
| Comeback | Everybody has written | Nobody while voting: people know which answers are theirs, and decide who wins. Round 1 too, because fast writers wait a long time |
| Bumper Brawl, Lights Out, Snake Pit, Blast Radius | The round starts | |

A bet by somebody who may no longer bet at all, for instance because the next subject left and the question is about them now, is cancelled and costs nothing.

### Settled while building (Claude)

- **The rules stay up their full 14 seconds.** They used to end early once everybody had answered "bet" or "no bet", but not betting is now just not opening the sheet. The host can still skip.
- **A stake leaves the bank when betting closes,** not when the bet is placed, so changing a bet or being too late can't cost anything.
- **A bet on somebody who leaves before that is off,** and the points light up again.
- **The sheet closes itself when something to do turns up,** keeps the draft, and ignores taps for a moment, so none lands on an answer. Opened while there was already something to do, it stays.
- **Points Poker's pause after a hand is a countdown when somebody can buy back in:** that's time they have to use.
- **What a phone brings back from another room is applied as a difference.** It used to replace the bank here, which gave back stakes that had been taken meanwhile.

## Mind Reader's categories

Chosen once, on a setup screen before the game: everything is ticked, at least one has to stay, and the room remembers. The choice in every round is gone. Brain Freeze keeps its choice by whoever is in last place.

Rationale: "on mindreader, I might only include a pregame option to select categories for that game - not per-round category selections"
