# The phone's bar at the bottom, and the TV on top of the page

Status: built on `feature/phone-bar`.

## Decided by Shaun

- The bar with the name, horn, points and clock is at the bottom, always in view. Tapping the name opens a small menu, not the name sheet.
- The menu has Settings, History, Sit out (Leave game or Jump in during a game), Where I'm from, and Leave room.
- The name sheet only has the name, icon and color.
- Pause, Skip ahead and End game stay at the end of the page.
- The TV on top is a switch in Settings, off at first, kept on that phone. It's for testing: "would be easier to just have an iframe in the top part of the screen with the TV url".

## Decided by Claude, with its reasons

**The menu**

- **Order:** Change my name, icon or color; Where I'm from; Sit out / Leave game / Jump in; History; Settings; a line; Leave this room. You tapped your name, so changing it comes first.
- **"Change my name, icon or color" left Settings.** The only way there is through this menu, which has just offered it.
- **Leave this room is last, behind a line, two rows away from Leave game,** and says "room". It asks first, and says that points and history stay with you.
- **Newcomers find Where I'm from in the lobby,** as a button with what we guessed below it. That stays. The menu shows the same guess.
  It's in Settings too, next to the language, where somebody may look for it.
- **It closes when its words change under it,** and ignores taps for 0.4 seconds after that. Otherwise a tap on Sit out could land on Leave game as a game starts.
- **History is there during games too.** It wasn't before, but a menu that keeps its rows is easier to learn.

**The bar**

- **It's the last part of the page and sticks to the bottom,** instead of floating over it. So it can't cover the end of a page, whatever its height, and no other number has to match it.
- **Controls are measured.** A joystick, pad or map gets what's left above the bar, together with the buttons that belong to it (`play-fit.js`). Fixed sizes can't know how many lines a question takes. Beside a small
  drawing the colors and buttons go next to it, which leaves more to draw on.
- **With the keyboard up the bar goes to the top of the page,** where it always used to be. Hiding it would hide the clock while you write, and above the keyboard it would be between the text and the Send button.
- **Sheets end at the bar,** so the clock and the horn work with one open. A tap on your name closes the sheet, as a tap next to it does.
- **Messages appear at the top,** below the TV if it's there. At the bottom they'd cover buttons and the joystick.

**The TV on top**

- **The server knows it as a `peek`:** a TV that doesn't count. The bots' extra screen already was something like it, but that one always gets English, and it keeps a room in memory.
- **It only looks at a room that's awake.** So it can't make a room, choose one, or wake one. A wrong code counts as a wrong code, or it would be a way to guess them.
- **Upright it's above the page, and sideways it takes the left half.** Above the page it would leave nothing on a phone that's sideways.
- **While you type it scrolls away** with the page: together with the keyboard it would leave no room for the text.
- **Sheets open below it, or beside it,** so you can see what a setting does.
- **A new iframe for each room.** Another address in the same one would add a step for the back button.

## Not done

- With the TV on top on a very small phone (320 x 568) the drawing is 180 pixels wide. It works, but it's for testing.
