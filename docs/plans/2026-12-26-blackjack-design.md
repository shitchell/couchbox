# Blackjack: design

How it works for somebody working on it is in `docs/NOTES.md`; this keeps the reasons. The owner decided what's in the first table. The rest is Claude's, with
Claude's reasons, and open to change.

## Decided by the owner

| Topic | Decision |
|---|---|
| Where | A choice inside Points Poker, beside Hold'em and Five-Card Draw. The game keeps its name |
| Turns | Everybody decides at the same time on their own phone; then the dealer plays on the TV |
| Omaha and "Draw, 2s Wild" | Gone |
| Rules | Simple, for people who don't know card games: the dealer stands on every 17, blackjack pays 3 to 2, hit, stand or double, no splitting, no insurance, a set number of hands |
| How much you can bet | Everything you have at the table, in every kind. "Bring it all" was the default buy-in at first; since 2026-12-27 a table starts on "Bring 1,000", so nobody risks everything without choosing to. (This replaced a maximum bet, while it was being built) |

Rationale for these: TBD, except what's in the table.

## The money

Winnings from the dealer are new points, unlike in poker, so the question is what a game can give.

| Topic | Decision | Claude's reason |
|---|---|---|
| Bets | From 50 to your whole stack. With less than 50 left, the whole stack is the bet | What the owner asked for. A smallest bet keeps the slider simple |
| Against farming | 6 or 12 hands, new cards every hand, and rules that favor the dealer | Nobody can wait for a good moment or count cards. Good play loses 1% of every bet, so more playing never means more points |
| Doubling | On the first two cards, if you have as much again | Going all in is a choice against doubling |
| Few points | The house **lends** up to 500, once per game: to whoever sits down with less, or loses everything. It goes back out of what you win; if you lose it, you owe nothing | In poker it's a gift, which is fine there because others have to be at the table. Alone, a gift every game would be free points |
| More from the bank | With "Bring 1,000" or "3,000" you can bring that again when you're out, between hands | The same as in poker |
| Ending the game or leaving in the middle of a hand | The hand counts: you stand with what you have. Before the cards are dealt, bets go back | Otherwise somebody alone could look at their cards and end the game whenever they're bad |
| Winning | Most points won in the game, if that's above 0. If everybody lost, "The house wins!" | The same as everywhere |
| Bets on each other | None, on the game or on rounds, so there's nothing to keep secret either | Points Poker never had any: everybody bets every hand already, out of the same bank |

### What to expect

Measured with the game's own rules and cards; `test/blackjack.js` checks the first number. The tables are for endless decks, which are 0.1% worse for the player.

- **Good play loses 1.00% of the first bet per hand,** give or take 0.05 (20 million hands). Standard deviation: 1.1 bets. Bots lose 1.0% (hard), 1.9% (normal) and 2.5% (easy).
- A game, playing well:

| Way of betting | Hands | Brought | Average | 1 in 20 does worse than | Middle | 1 in 20 does better than | Loses everything |
|---|---|---|---|---|---|---|---|
| A tenth of what you brought | 6 | 2,000 | -14 | -800 | 0 | +900 | 0% |
| A tenth | 12 | 2,000 | -25 | -1,200 | 0 | +1,200 | 1% |
| A tenth | 12 | 50,000 | -640 | -32,500 | 0 | +30,000 | 1% |
| Half of what's left | 6 | 50,000 | -2,100 | -50,000 | -31,000 | +147,000 | 14% |
| All of it, every time | 6 | 50,000 | -7,700 | -50,000 | -50,000 | -50,000 | 98% |

- **The most a game can give:** all in 12 times and a blackjack every time is 59,605 times what you brought, which won't happen (1 in 10^16). A bank stops at 1,000,000,000, as everywhere.
  With everything on every hand, somebody with 50,000 has a 1.4% chance of over a million after 6 hands (0.04% after 12), and nearly always loses it all otherwise. It costs more
  than 1% a hand because going all in leaves nothing to double with.
- **The most you can lose** is what you brought.
- **The loan, played alone in the best possible way:** worth 420 points to somebody with nothing in a game of 6 hands, 430 in one of 12, because losing it costs nothing. (Lending again every time would make that 950 and 1,900.)
  It stops by itself: with 500 in the bank there's no loan until that's lost, and with 2,000 it's worth about 210 to 230. Bots of normal skill get 2,400 points out of Lights Out alone and 3,600 out of Snake Pit, without risking any.

## Playing

| Topic | Decision | Claude's reason |
|---|---|---|
| Bet | 25 seconds, a slider and a few steps like in poker, starting at what you bet before | One control to know. It ends as soon as everybody has bet or skipped |
| No bet in time | You skip this hand | Points shouldn't leave because somebody was in the kitchen |
| Decide | 35 seconds for the whole hand, as long as a turn in poker | Everybody plays at once, so nobody waits for more than the slowest |
| Time's up, or your phone is gone | You stand | Never costs more than you bet. With nobody's phone there, the clock runs, or a locked phone would race through the game |
| Two taps in a row | The second within 0.3 seconds is ignored | A double tap would take two cards |
| 21 | Stands by itself | There's nothing to gain |
| Dealer has blackjack | The hand is over before anybody decides | Nobody doubles into a lost hand. It's the usual rule, too |
| Nobody left (all over 21, or with blackjack) | The dealer only turns over the second card | The rest wouldn't change anything |
| Decks | 6, shuffled for every hand | 12 players can't run out: 13 hands use at most 403 of the 2,040 pips. More decks also make what's on the table say less about what's next |
| Joining | You bet in the next hand | |
| Alone | Works. A game with one player starts with blackjack, and poker kinds say how many they need | |

- **The TV:** the dealer on top with one card face down, everybody's cards, total and bet below, and a gold border around whoever is still deciding. The dealer waits a moment, turns the card over, and takes one card at a time with a sound.
  Then each player's win or loss.
- **The phone:** your cards and total, the dealer's cards, and big buttons that say what they do. Cards are open, so there's nothing to hide.

## Rooms that remember a kind that's gone

They get Hold'em. In the middle of such a hand, everybody gets back what they put in it, and the next hand is Hold'em.
(Claude: finishing it would mean keeping the rules of games nobody can choose.)

## More people than cards

Five-Card Draw has cards for 8, but anybody can jump in. From the 9th on they wait, and their phone and the TV say so. Whoever is playing keeps their seat, and the next in line gets the first that's free.
(Claude: shuffling used cards back in doesn't help, as 11 people hold more than 52 before anybody has swapped, and a second deck would allow hands like five aces.) Hold'em and blackjack have enough for all 12.

## "Bring it all" in poker

- **Blinds** were a 20th of the average stack. With 50,000 against 2,000 that's half of the small stack every hand. Now they're also at most about a tenth of the smallest stack, and come down when somebody with less joins.
  In *Last one standing* they catch up with the stacks that are left each time they go up.
- **Side pots** already gave back what nobody could match.
- **Bots** no longer bet more than anybody else at the table could call.
- Whoever loses everything has nothing left in the bank to buy back in with, and watches until the next game. The smaller buy-ins are for that.
- A room keeps the buy-in it remembers. That includes rooms that only ever changed the kind or the length: all three are remembered together.
