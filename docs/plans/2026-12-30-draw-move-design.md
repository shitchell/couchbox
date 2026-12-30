# Paper Army: draw to move

Status: built on `feature/draw-move`.

Asked for: a second way to move, which the host picks. "in draw to move, you draw the actual lines. after you draw a line, it gets normalized in some way that makes sense to you. I'd aim to generally keep lines and just
move/shorten/lengthen/curve them to fit the available space. only if the manipulated line is some % different should you spit out a warning or error." After 3 errors, a possible line: "hey, are you trying to go here? accept this
line we drew for you?" And: "you draw the actual individual dashes in the line. never a full line". The rest is Claude's, with its reasons.

**As little as possible.** Shaun, later: "try as much as possible to let the game board and actions reflect actual strokes from the players fingers." So a stroke that fits stays exactly as drawn, wobbles included, on every screen. Only what has to
change does, in this order (`games/dash.js`):

1. **Start:** anywhere on the piece is fine. A stroke that begins beside it is moved, as a whole, just as far as it has to.
2. **Length:** its own length counts, without the trembling. The bit from the piece's middle to where the stroke begins is free, as gaps between dashes are on paper; so somebody who starts at the edge gets up to 28 units further than with a flick.
   Up to five dashes long it becomes a smaller copy of itself, so a curve stays as curved; if there's no room for that, it's cut after one dash, where they drew it, as a longer line often goes around something. (First it was always cut, and above
   1.7 dashes refused; the way we suggested then was nearly straight. Shaun: "I would love for drawn dashed lines to be able to be curved and generally follow whatever the user drew, not just a straight line out of the center".) Small steps are
   fine; below 0.3 of a dash it's made that long.
3. **Walls, shapes, pieces, the edge:** if something is in the way, all ways through free paper are compared, step by step, and the one that stays closest to the stroke is taken. Where the stroke itself was fine, it's still that stroke. So one that
   clips a corner bends around it, and one along a wall slides along it. The whole piece has to fit, by the same rule as a flicked dash.

**How different, in one number:** how far the two lines are from each other on average, from start to end, as a part of a dash. Place and direction are in it, and length above five dashes or when something is in the way. 35% is a line turned by 40 degrees, or begun a
third of a dash beside the piece. A dash of which hardly anything is left (a third) isn't made either: nobody wants to pay a whole one for that.

**The suggestion** goes to where the last line ended, or as near to that as one can be, by the shortest way on foot. "No way through there" when that's no nearer than the piece is now. Drawing again is a No too.

**On the phone:** the view is the one for flicking, about 14 pieces wide on every size of paper. (First it was closer, so that a dash was 45 to 100 px long. Shaun: "on my turn, the phone mini viewport zooms in extra large so that I
can't see much. I liked the spacing it had before".) The paper stays still under a finger, also when the piece
still hops along the last dash. The next dash can be drawn before the answer to the last one has come. A line that begins on another own piece moves that one.

| For later | Now | Saves | Likely | |
|---|---|---|---|---|
| The limit and the number of tries as options | little | a release for every try | very | made |
| Fitting apart from Paper Army (`dash.js`) | nothing | writing it again for the next paper game | some | made |
| Bots that draw | some | nothing: nobody sees their hands | hardly | no |
| Fitting on the phone too, at once | the same code twice, in ES5 | a quarter of a second on slow lines, where the finger's own line is there already | hardly | no |
