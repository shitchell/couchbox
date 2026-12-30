# Settings in sections, and long lists: design

The owner asked for it. The rest is Claude's, with Claude's reasons, and open to change. How to use it: [NOTES](../NOTES.md#options).

> "we might have to tweak the host settings lol with some collapsible sections or sub-menus :p OH! speaking of! we should probably make "where i'm from" a dropdown with checkboxes, not a whole list of every country shown on-screen lol. dropdown, checkboxes, and maybe a search bar"

## What it looks like

Settings opens as a few closed lines. Each has a name and, below it, what's set in there, on one line. What's different from usual comes first and is yellow.

```
Just for me
  Me                     English · Philippines        v
  This phone             Full screen: off             v
For everyone (host only)
  Who's playing          Kids: off · Places: mixed    v
  Bets and points        Side bets: off · ...         v
  Tricks and noise       ...                          v
  The TV                 ...                          v
  Bots                   ...                          v
```

## Decisions

| Topic | Decision | Why (Claude) |
|---|---|---|
| Collapsible or sub-menus | Collapsible, and several can be open | Sections are 2 to 6 options long, so a screen of their own would be half empty and cost a Back each time. You see what a change did to the line above it. The country list is a sheet on top already, and a third level gets confusing |
| What's open | Remembered on this phone. At first everything is closed; somebody who isn't the host has only two sections, so for them the first is open | Short for the host, no extra tap for the others |
| Which section | `section` in the option. One that doesn't exist, or none, goes under "Other" | A new option finds its place by itself, also one from a pack. Forgetting it is visible, not fatal |
| A new section | One line in `SECTIONS` in `games/settings.js`. It only shows with something in it | So "Packs" is ready and invisible until there are any |
| The line below the name | Made from the options in it: a name (`short`, or its label) and what it is | Nothing to write for a new section, and it can't be wrong |
| What "changed" means | It isn't what it would be if nobody had chosen, so with the server's defaults and rules counted | With a default changed in `options.json`, that's the usual one. What a rule has fixed isn't somebody's change |
| The way back | "Usually: On" below each changed option, and one button per section | One button for everything is a big step to take by accident. One per option would be twice as many things to tap |
| An option that belongs to another | Drawn a bit to the right, if its `when` is just the other one (`room.horns`) | A pack's own options will come right below its switch, without another word for it |
| Long lists | `many` with more than 12 values is a dropdown. Up to 12 stay buttons | Mind Reader's ten categories are the whole screen before the game, and a glance is better than a tap there |
| The values of a long list | Asked for when it's opened | Settings are part of every view, and 228 countries would be 12 KB each time anybody taps something |
| A guess | On top and says "Our guess", but isn't ticked | It isn't their choice until they make it, and it mustn't travel to other rooms as if it were |
| The order in an open list | Stays as it was when it was opened | Otherwise a tap moves the next one from under the thumb |

## What the flexibility costs

| What | Cost now | Saves later | Likely? | |
|---|---|---|---|---|
| `section` per option | A word each | Sorting by hand in the page | Certain: packs | Built |
| `short` | A word, where the label is long | | Used now | Built |
| `also`, `likely`, `none` for long lists | A few lines | A second picker | Fairly likely: packs, drafts | Built |
| Sections for a game's options | Small | | Only with games of 8 or more options | Later |
| Search in all settings | Medium | | With 40 or more | Later |
