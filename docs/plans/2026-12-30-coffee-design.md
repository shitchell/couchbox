# Paper Army: coffee that drains

Status: built on `feature/coffee`.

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
