# Paper Army: draw to move

Status: built on `feature/draw-move`.

Asked for: a second way to move, which the host picks. "in draw to move, you draw the actual lines. after you draw a line, it gets normalized in some way that makes sense to you. I'd aim to generally keep lines and just
move/shorten/lengthen/curve them to fit the available space. only if the manipulated line is some % different should you spit out a warning or error." After 3 errors, a possible line: "hey, are you trying to go here? accept this
line we drew for you?" And: "you draw the actual individual dashes in the line. never a full line". The rest is Claude's, with its reasons.

**Fitting** (`games/dash.js`), in this order:

1. **Steady:** a trembling hand is smoothed a little, bends stay.
2. **Start:** it may begin anywhere on the piece. Its start moves to the middle and its end stays where it was drawn, with everything between leaning over: the end is what people aim at.
3. **Length:** too long is cut, not shrunk. What's left is where they drew it, and a longer line often goes around something, which a smaller copy of it wouldn't. It's also what the phone shows while they draw: the ink gets
   pale after one dash, like a pen that runs dry. Shorter than 0.6 of a dash is made as long as that, in the same form; between those it stays, as people may want a small step.
4. **Walls, shapes, pieces, the edge:** if the way is free, nothing changes. If not, all ways through free paper are compared, step by step, and the one that stays closest to the drawn line is taken and smoothed. So a line that clips a corner bends
   around it, and one along a wall slides along it. The whole piece has to fit, by the same rule as a flicked dash.

**How different, in one number:** how far the two lines are from each other on average, from start to end, as a part of a dash. Place, length and direction are all in it. 35% is a line turned by 40 degrees, or 1.7 times as long, or begun a
third of a dash away from the piece. Where on the piece it began doesn't count. A dash of which hardly anything is left (a third) isn't made either: nobody wants to pay a whole one for that.

**The suggestion** goes to where the last line ended, or as near to that as one can be, by the shortest way on foot. "No way through there" when that's no nearer than the piece is now. Drawing again is a No too.

**On the phone:** in this mode the view is closer, so a dash is 45 to 100 px long on every phone, with room for one in every direction. To fire it goes back, as aiming needs the distance. The paper stays still under a finger, also when the piece
still hops along the last dash. The next dash can be drawn before the answer to the last one has come. A line that begins on another own piece moves that one.

| For later | Now | Saves | Likely | |
|---|---|---|---|---|
| The limit and the number of tries as options | little | a release for every try | very | made |
| Fitting apart from Paper Army (`dash.js`) | nothing | writing it again for the next paper game | some | made |
| Bots that draw | some | nothing: nobody sees their hands | hardly | no |
| Fitting on the phone too, at once | the same code twice, in ES5 | a quarter of a second on slow lines, where the finger's own line is there already | hardly | no |
