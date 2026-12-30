# Glossary

What we call things, so "round" means the same to everyone, in conversation, on screen, in the docs and in code.
When a word has a plain everyday meaning and a Couchbox meaning, this is the Couchbox one.

## Playing, from biggest to smallest

| Word | Means | Example |
|---|---|---|
| **Session** | Everyone sitting down to play for a while: one or more games, back to back, in one room. It starts when people join and ends when they drift off. Nothing in the code tracks it yet | "Last night's session was nine games" |
| **Game** | One play-through, from the rules screen to the winner. Playing Brain Freeze twice is two games | "We got the same question twice in one game" |
| **Round** | The biggest numbered part of a game. Every game has them, though some give them their own name (below) | "Round 2 of 5" |
| **Turn** | One player's go, while others wait or go at the same time | Poker, Blast Radius |
| **Phase** | A timed step inside a round: answering, voting, the reveal. For code and bug reports, not for players | "It froze in the voting phase" |
| **Countdown** | A phase with time you have to use. The clock shows | Answering, voting, the 3-2-1 before a round |
| **Breather** | A phase with nothing to do but look. The clock is hidden | The answer after a round, the scores in between |

**"Game" can also mean Pin Drop or Snake Pit as such.** Usually it's obvious ("pick a game"). When it isn't, say **game type** for the kind of game
and keep **game** for one play-through: "15 game types", "we played 9 games".

### What each game type calls its rounds

| Game type | A round is | Good to know |
|---|---|---|
| Brain Freeze | a question | 10 of them; the last can have a **wager** |
| Fib Factory | a fact | 6 |
| Pin Drop | a pin | 8 |
| Mind Reader | a question | About one player, the **subject** |
| Odd One Out | a round | 6 |
| Bumper Brawl, Snake Pit | a round | 5 and 2 |
| Lights Out | a maze | 3 |
| Hay Hop | a ride | 3 |
| Tag, Catch It, Leap Frog | a round | 3, 3 and 5. In Tag, whoever has to catch the others is **it** |
| Jeepney Crew | a round | 3, each at another **place** of one trip. An **order** is what a phone says the jeepney needs, a **piece** is what falls off, and a **group thing** (`events` in code) is what everybody does at once |
| Tractor Time | a harvest | 3. A new **field** comes up whenever everything has been harvested, so one can have several |
| Blast Radius | a battle | 2, each made of turns |
| Paper Army | a round | Every army has had one turn. One battle is the whole game, so there's nothing to bet on per round |
| Points Poker | a hand | 6 or 12. Made of turns in Hold'em and Five-Card Draw; in blackjack everybody goes at once |
| Doodle Bluff | a drawing | One per player |
| Comeback | a round | 3. Rounds 1 and 2 are made of **matchups**: two people, one prompt (`matches` in code) |
| Scribble Swap | a round | As many as there are players, or fewer. Everybody draws a **start**, and makes something out of somebody else's |
| Doodle Telephone | a step | 5 steps build the **chains**, then we look at each chain |

## People

| Word | Means |
|---|---|
| **Player** | A person and their phone. The same player in every room and session, as long as it's the same phone and web address, or they **moved** |
| **Moving a player** | Bringing a player to another phone or browser, with a code of nine letters that works once. Both are the same player then |
| **Host** | The player who runs the room: starts, pauses, skips, removes people, and changes room settings. If they drop out, someone else stands in |
| **Lead** | Whoever makes a game's choices, such as the map or the speed. The host, unless they're sitting out. Only a code word: screens say "the host" |
| **Bot** | A computer player, added by the host in the settings, or with `npm run bots`. A game with a bot in it is **practice**: no points, wins or history |
| **Sitting out** | In the room but not playing. You can still bet, honk and heckle |
| **Jumping in** | Joining a game that has already started |
| **Leaving a game** | Going from playing to sitting out. You're still in the room |
| **Where I'm from** | The countries someone picked for themselves, so questions suit them. Several are fine. Until they do, we **guess** one from their internet address. Where they grew up, not where they are |
| **Away** | The phone has been disconnected for a bit (15 seconds or so). It may well come back, so nobody is ever "gone". Dimmed on the TV for 5 minutes, then not listed, but the seat stays theirs |

## Places

| Word | Means |
|---|---|
| **Room** | Where a group plays. Belongs to a TV, and lasts across sessions until unused for 30 days |
| **Code** | The room's four letters. The nine for moving a player are "a code from the other phone". (For the other kind, say "the source") |
| **TV** | The shared screen, whatever it really is: a laptop on `/tv` is a TV |
| **The app** | Couchbox put on a phone's home screen. The same pages, without the browser around them |
| **Lobby** | The room's first screen, before the first menu |
| **Menu** | Where everyone votes for the next game. The one that opens from your name on the phone is **your menu** |
| **Bar** | The strip along the bottom of the phone: your name, the horn, the clock and your points |
| **TV on top** | The TV above the controls on a phone, for testing. Not a TV: it doesn't count as one. A `peek` in code |
| **Rules** | The "How to play" screen that starts a game (`intro` in code). The bet on the whole game happens here |
| **Results** | The screen with the winner, after a game (`final` in code) |

## Questions

| Word | Means |
|---|---|
| **Prompt** | Any one thing a game asks or hands out: a trivia question, a fact with a blank, a doodle idea, a Comeback line. "Question" is fine where it is one |
| **Pool** | All the prompts a game can draw from. Doodle Bluff and Doodle Telephone share one. Not "bank": that's for points |
| **Category** | A topic within a pool, such as Animals. In Brain Freeze whoever is in last place picks one each round, in Mind Reader the host ticks them before the game |
| **Seen** | A player was in the game when the prompt was shown to them |
| **Repeat** | A prompt that comes up again for someone who has seen it. Two in one game is a bug; one from an old session is just unlucky |
| **Lookalike** | Two different prompts that are too similar |
| **Decoy** | A wrong answer the game adds itself |
| **Label** | Where a question makes sense: countries, or languages. And its **rating** if it isn't G: PG, PG-13, R or NC-17. Most have none |
| **Fake** or **fib** | A wrong answer a player made up to fool the others |

## Drawings

| Word | Means |
|---|---|
| **Pad** | Where you draw on the phone |
| **Start** | In Scribble Swap, the little something that somebody else drew. It stays visible in a color of its own |
| **Super heart** | What three quick taps by one person on a drawing make. Counts once per person and drawing, instead of an ordinary heart |
| **Turning the page** | A quarter turn of everything drawn so far |

## Languages

| Word | Means |
|---|---|
| **Taglish** | Tagalog the way people speak it, with plenty of English words. What the menus call our Tagalog, code `tl` |
| **Simplified Chinese** | Mandarin, written the way mainland China and Singapore do. The menus call it 简体中文, code `zh` |
| **Text** | Something people read. In code it goes through `say()` or `T()` |
| **Pretend language** | English in brackets, for finding text nobody can translate |

## Points

| Word | Means |
|---|---|
| **Points** | The unit. Scores, banks, bets and prices are all in points |
| **Score** | What you've earned in this game. Starts at 0 every game, and is on the TV |
| **Bank** | What you've kept from other games. Each game's score is added at the end, also when the host ends it early. Starts at 2,000 and follows you between rooms |
| **Total** | Your bank and your score together: what's on your phone, and what you can bet and spend. The host can limit that to **points from this game**: 500 to start with, and what you win in it |
| **Ledger** | Which room added how many points to somebody's bank, so they count once. Only in code |
| **Win** | Having the top score when a game ends, if it's above 0. A tie is a win for everyone in it |
| **Side bet** | Points on who will win the game, placed while the rules are up |
| **Round bet** | Points on who gets the most points in one round |
| **Stake** | The points in a bet. They leave your total when betting closes |
| **Secret bets** | Who bet what only shows once it's over. Until then the TV just counts them |
| **Wager** | Points from your *score*, risked on the last Brain Freeze question |
| **Bet** (on its own) | In Points Poker, putting chips in the pot, or against the dealer in blackjack. Anywhere else, a side bet or a round bet |
| **Kind** | Hold'em, Five-Card Draw or blackjack: what Points Poker plays, chosen before the game |
| **Dealer** | In blackjack, the house's hand, played by the game. In poker, the player who acts last |
| **House** | Whoever pays when nobody at the table does: the game itself. It gives poor players points in poker, and **lends** them in blackjack |
| **Stack** | The chips one player has at the table |
| **Chips** | Points on the table in Points Poker. In code, `chips` are also the name tags along the TV |

## Extras

| Word | Means |
|---|---|
| **Power-up** | Something you buy to help yourself |
| **Sabotage** | Something you buy to bother somebody else |
| **Shop** | Where both are sold, during a game |
| **Heart** | Marks a game type as one of your favorites. **Vote** is for what to play next, right now |
| **Level** (Suitable for) | A setting of the host's: how grown-up it may get, by the same ratings as the questions. A room starts at PG. With small children (G) there are no bets, sabotage or shaking either, and the Farm is on |
| **Censor** (Rude words people type) | What happens to words above the level: stars, a silly word, not sent, or nothing |
| **Child lock** | On the phone a small child holds: only the game works, and nobody waits for it. In code that player is `little` |
| **Option** | Something a game can be set to before it starts, such as the speed. The room's **settings** are the same thing for everything at once. See `npm run options` |
| **Pack** | Games that belong together and are switched on and off as one, such as the Farm. What's in no pack is the **core** |
| **Rule** | In `options.json`: what options are when something holds, such as more than six players. (For players, "the rules" are the "How to play" screen) |
| **Condition** | The "when" of a rule or an option: `players.count > 6` |
| **Horn** | The honk button. Everyone has their own sound |
| **History** | Your finished games and how you've done against each person, kept on your phone |

## Keeping it useful

New game types: call the parts rounds unless another name is plainly better, and add it to the table above.
If we catch ourselves explaining a word twice, it belongs here.
