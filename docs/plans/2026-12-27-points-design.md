# Points to bet and spend: design

The owner decided what's quoted. The rest is Claude's, with Claude's reasons, and open to change.

**The problem.** Bets and the shop used the whole bank, but during a game the phone's bar showed only the score. Somebody with 50,000 saw "0" and thought there was nothing to bet with.

| Topic | Decision | Rationale |
|---|---|---|
| The number in the phone's bar | One, always: your total | "I would just show your total, not your total and in-game separately". The score is on the TV |
| Which points can be bet and spent | A setting for the host: all of them (the default), or only what comes from this game | "it can be a way to prevent people from exponentially crushing the game if your in-game gamble or spending points are based on your performance in the game" and "make it a host setting" |
| Points Poker | Ignores that setting | "in either case, all points should be available for betting in the poker game" |

## The rules

**One place says how much somebody can use now:** `usable(c, player)` in `games/points.js`. The bar, bets, and the shop all ask it, so the bar can't show more than there is.

- **Total** = the bank + the score in this game − what of that score was already spent − what's in a wager right now.
- **All your points:** usable is the total.
- **Only from this game:** usable is 500 + the score + what bets paid out − what went into bets and the shop − what's in a wager right now. Never more than the total, and never less than 0.

It's only a limit. In both cases points go from and to the bank, never the score, so a bet can't decide who wins.

### Spending the score before it's in the bank

The bank pays first. Only when it's empty, a part of the score moves to the bank early and is spent there. The room remembers how much (`early`), and at the end only the rest is added. The score itself, on the TV and for
winning, stays what it is. Points that come in (a payout, a returned stake) first make up for what moved early.

So two things always hold: the bank is never below 0, and nobody has spent more of their score than they have.

## Every case

| Case | What happens | Why |
|---|---|---|
| The score goes down | Only the wager in Brain Freeze does that; every other game only adds. (Points Poker's score can be negative, but it's worked out at the end and settles the bank itself.) From the moment it's chosen, what a wager can lose can't be spent, and leaves the bar like a stake does. The game says how much with `atRisk` | Otherwise somebody bets the points and then loses them in the question too |
| A wager by somebody who spent part of their score | They can risk what's left of it, or 1,000 as everybody can. A wrong answer takes no more than what's left | Points that are gone can't be lost again: that would leave a debt, or have to be forgiven, which makes points out of nothing. It touches the score, but only for somebody whose whole bank is gone, and only by what they already paid |
| A bet that's still open, and then the points for it are gone | The bet shrinks to what's left, on the phone too, and is off at 0 | It's not paid yet, so it can't hold up anything. What the sheet says has to be true |
| A round's bets close in the same moment as its points are given, and a wager is lost in it | The stake is paid as if it closed just before | What a wager can lose couldn't be bet to begin with, so losing it changes nothing about what's left. Nobody's bet is off for free because their wager failed |
| A game ends early, by the host or because too few people are left | Stakes go back, and **the score so far goes to the bank. That's a change:** it used to be lost. No win and no history, as before | The bar counts those points as yours, and they may be spent already. Taking them back would need undoing purchases, and everybody's number would drop because the host stopped. Nobody gets points they didn't win |
| A game with a bot (practice) | The bar and the limits work as always. At the end, also an early one, every bank is what it was | As before. All of this is in the game's own state and goes away with it |
| A phone comes back from another room | The difference is added to or taken from the bank, and if the bank is short, from what's left of the score. It doesn't count for "only from this game" | It was won or spent elsewhere. Taking it from the score too means that points spent in two rooms are paid twice, as far as there are any |
| While part of the score is spent, the phone goes to another room | It brings a bank of 0 | The score isn't in the bank yet, so it can't be spent in two places |
| The same person on two phones | One player, so one number, and both show it | |
| The setting changes in the middle | It counts at once, for open bets too. What's already paid stays | What went out and came in is counted in every game, whatever the setting. So switching back and forth gives nobody a fresh 500 |
| Bet winnings, with "only from this game" | They can be used again, and a returned stake too | They come from this game, and from the same start as everybody's |
| Somebody with less than 500 in the bank | Can use what they have, not 500. As they score, more | It's a limit and not a gift. Making up the rest would make points, or a debt |
| Somebody who jumps in late, or watches | Also starts with 500 to use | The same as everybody. Those who were there from the start have had time to win more |
| Leaving a game and coming back | Goes on where it was | Or getting up would be a way to a fresh 500 |
| A wager is lost after most of it was used from the bank ("only from this game") | Usable stops at 0 until something comes in | It's a limit, so being over it isn't a debt: the bank paid |
| Shop prices | 5% of what you can use, at least 50, and never more than all of it. Free only for somebody who has nothing at all; if you have points but can use none now, it isn't for sale | 5% of a bank of 50,000 is more than the 500 that somebody can use. And free for people who used up their limit, or put everything in a wager, would reward that |
| Bet sizes | The same parts as before (half on the game, a tenth on a round), of what you can use | One number to understand |
| A restart in the middle | Nothing changes | It's all in the room's state |
| A room saved by the code from before, in the middle of a game | What was bet and bought until then came from the bank, so nothing of the score is spent. "Only from this game" doesn't count what was used before the update | It was never written down, and the setting is new, so it's off |
| Points Poker | The bar shows the bank and your chips together, without what's in the pot. When that's more than your chips, your phone also says how many are on the table. Chips lent by the house in blackjack count, as you can bet them | One number, always. With "Bring 1,000" the rest can still be brought to the table later |

