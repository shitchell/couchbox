# Paper Army: coffee that drains

Status: built on `feature/coffee`, changed the same evening after it was played: see the end.

Asked for: no old rings when a stain grows, and a price for being in coffee: "3 seconds to death in the coffee region (so like 30% health drain per second) that recharges slowly as you exit." In real
seconds, also while others have their turn, "to reflect familiar battle royale dynamics" and to "let players hop into the danger zone *briefly*". How fast should be up to whoever runs the server, and not on
the host's phone. The rest is Claude's, with its reasons.

- **Before,** coffee took whoever's middle was in it when a round started, and nothing else happened. So walking through it and out again in one turn was free, and walking in cost a piece only when everybody
  else had had their turn, with nothing to see until then.
- **5% per second when it's dry.** From nearly nothing that's 20 seconds of play, about two turns, so a second dip soon after the first is a risk. 10% would have been back by your next turn.
- **The clock runs during turns only,** as nobody can do anything at other times. It's kept as a moment and what the deadline was then, because a pause moves the deadline by as long as it was.
- **A spill that lands on you:** if you're next, it starts 4 seconds into your turn, as you first have to find your phone and your piece. For everybody else it starts with the next turn; the dashed line was there for a
  round. Not when everything is wet: then it would only decide who wins.
- **A piece can go at any moment.** In somebody else's turn, their turn goes on. If it was the last one of whoever's turn it is, or only one army is left, the turn ends. When all go at once, the most
  pieces win, then whoever would have lasted longest, or it's a draw. A flick that was meant for a piece that has just gone does nothing.
- **What you see:** a ring that empties like a clock, a drop while it's in coffee, and "!" instead of that with less than half left. On your turn the phone starts with the piece that's in the most danger.
- **Nothing in `g.ink`.** Health goes along with the sheet, so a page that reloads has it too, and nothing is sent while it runs.
- **Not made:** a price for a dash straight across a narrow bit of coffee. It takes no time, so in seconds it's free.

| For later | Now | Saves | Likely | |
|---|---|---|---|---|
| The two numbers as options | little | a release for every try | very | made |
| `show: false` for any option of any game | two lines | a file to keep in order on every server | quite | made |
| Health for other things, such as weak hits | some | some | hardly | no: `h` is there if it comes to that |

## After playing it

"it didn't take long for the last round to become a matter of just avoiding coffee and less about fighting", "hit random places in the middle, too, not just the edges", "~2 extra seconds" to live in it, and "can we make it
adjustable how long until the coffee starts spilling?" The numbers and the rest are Claude's.

- **Less of it:** Normal is 0.4 of what came before, A little half of that, A lot about what it was. Round stains take the square root, so it's the same amount of coffee in each flavor.
- **Macchiato** put each new spill at an edge or in a corner. Now it's anywhere on free paper.
- **Ristretto** gets a splash in the middle about every third time, only where everybody can get out. **Regular** (called To Go until that evening; its key is still `wander`) stays as it was: its dry part moves by itself.
- **A fair chance:** everybody has a turn between the announcement and the coffee. So nothing is announced where an army needs more than 4 of its 5 dashes to get out, or, the first four times, on a piece that's boxed in.
  Not for good, or two of those behind walls would wait for each other forever.
- **The dry part stays in one piece** where that's possible. Without that, spills all over left bots on islands, and in a third of the battles of four the last of the coffee decided.
- **19% and 3% per second:** 5.3 seconds instead of 3.3, and drying in proportion.
- **Bots** walk around walls towards the others. They used to wait behind them, which made battles look as if they needed the coffee.
- **It hurts at once:** "it should probably be immediately after they're caught in the spill zone that they start taking on damage". The four seconds that whoever was next had for themselves are gone. A piece loses health from the
  moment people see the spill get to it (`arrives` in `coffee.js`, with the same course of growing as on the screens), also before anybody's turn. The spill has one second to itself instead of 3, so whoever is next still has
  more than 4 seconds of health left when their turn starts: a second and a half to find the piece, and the four dashes it takes at most.
- **Drip** is for "slowly expanding coffee at a steady rate (more like real coffee)": "you can still see the dashed outline for any new coffee spills that are about to appear on the page, but once the spill has occurred it just keeps
  going at a steady rate." Its speed goes with How much each time, and is lower with more armies, whose rounds take longer. It stands still when health does, or a room that's asleep would drown.
- **After whose turn:** "I would simply make sure the coffee outline is shown after a random player goes, and then fills in after everyone has had a turn — not have any player that round get to always go first after a coffee spill". So
  the warning is always one turn for each, also when coffee is rarer, where it used to be up to five rounds. With more than one round between spills the place in the round is random and the number of rounds is what the setting says. With
  coffee in every round the next outline can only appear once the last one has filled in, so that takes one to one and a half rounds, and each spill is 1.4 times as large for it. The first one comes in the round after "After N
  rounds", never sooner.
