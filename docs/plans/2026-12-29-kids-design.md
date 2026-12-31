# When children play along

Status: built on `feature/kids`, except where it says so.

For a small child who can't read, bigger children and adults together, maybe with fewer phones than people. The choices here are
Claude's, with its reasons. Asked for: one switch for the host, a lock for a phone that a small child holds, nobody waiting for that child,
and notes on sharing phones and shorter games.

## "Kids are playing": a switch for the host

- **It overrides other settings and doesn't change them.** `now()` in `games/settings.js` puts "off" over side bets, round bets, sabotage and
  screen shake for as long as it's on, and `c.settings` is that. (Since 2026-12-31 the shake stays on.) The saved settings stay what they were, so there's nothing to put back
  and nothing to forget. In the list those four are off, can't be tapped, and say why.
- **Questions with `[not kids]` don't come up.** (Since 2026-12-30 that label is `[PG-13]`: [the design](2026-12-30-maturity-design.md).) This never gives way, unlike places and languages: an old question again is better than the wrong
  one. `test/content.js` makes sure every category keeps plenty, so it doesn't have to.
- **A label for the few that don't suit children,** not one for the 3,000 that do. The rule: alcohol, smoking, dating and crushes, somebody
  naked or in the bath, murder, and funerals of somebody. Also when it's only one of the wrong answers. Not labeled: weddings, a kiss under the
  mistletoe, ghosts, monsters, poop, pirates, graveyards on All Souls' Day, and what's only hard or boring for a child.
- **Points Poker and the wager in Brain Freeze stay.** They're choices of their own: nobody has to pick poker, and the wager has its own switch.
- **A bet that's open when the switch goes on is dropped.** Nothing has been paid by then. A round bet that has closed already is still paid out.

## "Child lock": for the phone a small child holds

- **The name** is what washing machines and TVs call it, so nobody has to be told what it does.
- **Where:** in the menu under your name, as that's where you are when you hand over the phone.
- **It's kept on the phone,** in localStorage, and the server is told. So it survives reloads and restarts, and one player on two phones can have it on
  one of them. It isn't moved along to another phone.
- **What works:** the game's own controls, voting for a game, and the horn. The horn stays because children love it, and because the host can already
  switch it off for everybody. Voting is done with pictures, but a small child's vote doesn't start the countdown.
- **What doesn't:** the menu, sheets, points and bets, the shop, hearts, removing people, Pause, Skip ahead and End game, and leaving. They're hidden, and
  on top of that `net.send` lets only a short list of messages through. A new button somewhere can't be forgotten that way.
- **To unlock:** hold the lock for 3 seconds, and let go when it opens. Letting go is part of it because a thumb often rests in that corner while holding
  a phone: whoever holds on for 3 more seconds has to start again. So does a finger that slides off, or a second one anywhere. A short tap says how it works.
- **Never locked out:** the lock only counts in a room, so the join page always works. It ends by itself after 12 hours, when the host removes the
  player, and with the browser's storage.
- **The host** gets a warning first: Pause and End game are hidden until it's unlocked. They stay the host. Handing that to somebody else would also change
  the TV's language and who can remove people, for something that takes 3 seconds to undo. Choices in a game (`c.lead`) do go to somebody else.
- **The browser:** no selecting, no long-press menus, no zooming, no pull-to-refresh. The back button and the back swipe stay on the page.
  Full screen is offered with it, where the browser has it. A page can't block the home button, notifications or the swipe up:
  Android's app pinning and Guided Access on an iPhone can.
- **The screen stays awake** where the page may ask for that. Browsers only allow it over https, so not at home on plain http.

## Nobody waits for that phone

`p.little` on the server. `waitFor(c)` in `lib.js` is `c.here` without them, unless there's nobody else.

| When | What happens |
|---|---|
| Typing | They get the big button instead of a text box, and aren't waited for |
| Choosing an answer, a vote or a pin | They can tap whatever they like and it counts, but nobody waits for it |
| Drawing, aiming, the maze | Once everybody else is done they get a few more seconds (`hurry`). A drawing is sent by itself at zero |
| Poker | Their turn passes at once, as if they had gone. In blackjack nobody waits for their bet |
| Being picked | Not as the odd one out, the one a question is about, a writer in a Comeback duel, or whoever picks the category. All of those need reading |
| Moving games | Nothing changes: nobody waits there |

- **Whenever there's nothing to do there's a big button with their own face on it.** It makes the TV do something silly: the face hops along, rolls by,
  peeks up, or it rains faces. It's drawn over the edge of the picture and is gone in 2 seconds, so the rest can go on reading. One per 1.5 seconds for each child on the
  TV; the button itself wobbles at every tap.
- **Decided in one place,** `screens.js`: a view without controls, or with a text box, becomes the button. New games get it for free.

## Fewer phones than people: not built

| Way | What it takes | Call |
|---|---|---|
| Two people as a pair, with one name and icon | Nothing | Works now |
| Hand the phone on between games | Nothing: change the name and icon in the menu, or keep one for the phone. Points and history belong to the phone | Works now |
| A second player in a private window on a tablet | Nothing | Works, one at a time on screen |
| "Who's playing?": several players kept on one phone, chosen between games | `keep.js` holds a list of players instead of one, with a sheet to choose. About 3k tokens, and anything wrong there costs somebody their points | Later, with accounts |
| Two at once on one tablet, half each, for tap and stick games | Two connections in one page, each with its own main area. `net`, `stick`, `pad`, `shown` and `draft` are one per page now. The cheap version is a page with two iframes and a separate storage for each: about 2k, and it needs a way to lay out the bar in half a screen | The best next step |

A pair is best for a child who can't read: the grown-up reads and the child taps.

## Shorter games: a proposal, not built

Halving the time for typing is the easy half, and the wrong one: children type slowly, and it's whoever has wandered off that costs the time. The lock
takes care of the small ones, and *Skip ahead* of the rest. Fewer rounds would help more:

| Game | Rounds now | Short |
|---|---|---|
| Brain Freeze | 10 | 6 |
| Fib Factory | 6 | 4 |
| Odd One Out | 6 | 4 |
| Pin Drop | 8 | 5 |
| Bumper Brawl | 5 | 3 |
| Lights Out | 3 mazes | 2 |
| Snake Pit | 2 | 1 |
| Blast Radius | 2 battles of up to 14 turns | 1 |
| Comeback | 3 | 2: one of duels, then the one for everybody |
| Mind Reader | 8 or so | 5 or so |

That's about 40% less. Each has its number in a constant that's used in 3 to 6 places, and the rules say "ten questions", so it's a small change in ten files with
new texts and tests. Too much to do beside others who are working on the same games. Not halved: Doodle Bluff and Telephone, where everybody has a turn.
