# Options with types, conditions and rules: design

The owner decided what's quoted. The rest is Claude's, with Claude's reasons, and open to change. How to use it: [NOTES](../NOTES.md#options).

**What he asked for (2026-12-30).**

> "vscode style settings with an expression language + exposed objects that you can manipulate/inspect in those settings and conditions. `{"when": ...", "set": ...}` or similar."

> "i do want the behavior "when coffee royale is selected, we expose settings for turns". i would model that by 1) ensuring we have that conditional settings + expression language + exposed objects set up, and 2) building a more feature-rich options/settings setup that is type-based (i.e.: show specific form styles and elements based on setting types) and allows that behavior i described (only showing more options as some are set) via the conditional settings"

> "all game options can be configured server side via json with a special server side setting for "expose in pre-game option settings". that way we can configurable defaults on the server, and once i settle on settings i really like, we can just set them "permanently" and hide them from the normal pre-game options to reduce clutter"

## In short

- **An option has a type**, and the type decides what's allowed and how the phone draws it: `choice`, `many`, `switch`, `number`. A game's options and the room's settings are the same thing in two places.
- **`when` in an option** (in code): it's only there, and only counts, while that's true.
- **`games/options.json`** (for whoever runs the server): a `default` and `show` per option, and `rules`.
- **One function decides** (`decide(c)` in `games/options.js`) what every option is right now, and says why. The game, the phones, `npm run options` and the tests all ask it.

## What an option is, from the strongest reason to the weakest

1. A rule's `set` that holds. If several do, the last one in the file.
2. What somebody chose by hand, if they can see the option.
3. A rule's `default` that holds. Again the last one.
4. `default` in options.json.
5. The default in the code.

An option whose `when` isn't true is `null`, whatever the above says. A choice that isn't possible now (such as Hold'em for one person) gives way to the next reason that is.

## Three rules

```json
{
  "battle": { "pieces": { "default": 4 }, "shapes": { "show": "players.count < 7" } },
  "room": { "tvUnits": { "default": "metric", "show": false } },
  "rules": [
    { "when": "players.count > 6", "set": { "battle.pieces": 2, "room.roundBets": false }, "why": "Or it takes all night" },
    { "when": "players.locked > 0", "default": { "snake.speed": "chill" } },
    { "when": "time.hour >= 22 || time.hour < 7", "set": { "room.horns": false } }
  ]
}
```

With seven people everybody has 2 pieces, and the phone shows that, greyed out, with the reason. With a small child it starts on Chill, but the host can still pick Fast. At night the horns are off, and in the morning they are what they were.

## The first game with it: Paper Army

`coffee` is a switch. `flavor` (a choice) and `every` (how often more of it comes, a number) have `when: 'options.coffee'`. Switch the coffee off and the questions about it are gone, at once; switch it on, and they're there again with what was chosen. The number of pieces is a number too, and the whole map on phones a switch, so all of it takes less room than before.

## Decisions

| Topic | Decision | Whose, and why |
|---|---|---|
| The language | deckwall's, copied unchanged with its test vectors | The owner has it already. A second one would drift, and he'd have two to remember |
| `set` against a choice by hand | `set` wins while it holds. The choice stays saved below it and is back afterwards | Claude. "set" should mean what it says. "Kids are playing" always worked like this, so there is one behavior to know |
| A softer kind | `default` in a rule: where it starts, and people can change it | Claude. Both are wanted: limits, and good starting points. Two words are clearer than a flag |
| "Kids are playing" | Is now a rule itself, in `games/settings.js`, after all others | Claude. The same mechanism, so nothing special is left. It comes last so that a rule about something else can't switch betting back on in front of children |
| An option that's not there is `null`, not its default | | Claude. An option that depends on it would otherwise count as if it were on. The game has to look at the first one anyway |
| Hidden (`show` false) means by hand doesn't count | Also what the room remembers | The owner: "set them "permanently" and hide them". Otherwise a hidden choice from last week would hold on, with no way to see or change it |
| What `room.x` and `options.x` are inside a condition | What they really are, rules included. If two depend on each other in a circle, the one that's asked about counts as if there were no rules | Claude. So the order of rules only matters between rules for the same option. A circle can't hang or flicker, and `npm run options` names it |
| When a game's options stand still | Once the rules are up. The room's settings always follow | Claude. No game can deal with fewer pieces halfway |
| What a room remembers | Only what somebody tapped, in `S.chosen`. Before, one tap saved all the others as well, and then a new default did nothing | Claude. "configurable defaults on the server" have to reach the family's room, which has existed for a while. From the older list only what differs from the built-in default is kept, as that must have been a choice |
| `S.settings` | Also only what was chosen | Claude. The same reason. Older code fills in the rest by itself, so going back a version works |
| A rule's `why` | Optional. Shown under the option on the phone, as written | Claude. The host sees that something is fixed, and would ask |
| Mistakes | In the log as the server starts and at each save, and in `npm run options`. Whatever is wrong is skipped, the rest works | The task: never keep anything from starting |
| `options.pieces == 2` when the values are texts | Values that are numbers are numbers in conditions, and in the file both `2` and `"2"` will do | Claude. The language has no conversions, and nobody can see from outside that a choice is made of texts. Comparing with a value that doesn't exist is reported |
| The older way to write options, as groups | Gone: every game that had it is converted | Claude. It was meant to spread the work, and there were only six. Two ways to write the same would stay forever |
| Numbers on the phone send "one more", not the number | The server adds | Claude. Quick taps can't overtake each other, however slow the connection |

## What the flexibility costs

Built when (saved later x how likely) / cost now is big.

| What | Cost now | Saves later | Likely? | |
|---|---|---|---|---|
| `when` in an option | Small | Every game would filter by hand | Certain | Built |
| Rules, `set` and `default` | Medium | The core of the request | Certain | Built |
| `show` as an expression | Nothing: the same function | Another kind of rule | Likely | Built |
| `when` on a single value of a choice | A few lines | Points Poker did it by hand in three places | Used now | Built |
| Rules for the room's settings too | Small: they're options | A second system | Certain, it's in his example | Built |
| `why` | A few lines | Questions | Likely | Built |
| Trying it out: `npm run options -- battle players.count=8` | Small | Getting eight people | Certain while writing rules | Built |
| Looking at a real room: `npm run options -- CODE` | Small | Guessing what a room remembers | Likely | Built |
| `time.hour`, `time.day` | Two lines | | Fairly likely | Built |
| Options in drafts and games made with `rounds()` | Small, but the file is changing on another branch | Each would do it by hand | Likely | After that merge |
| A slider for numbers | Medium: a page that redraws takes it from under the thumb | Taps, for ranges over 20 steps | Not yet: no such option | Later, as a way to draw `number` |
| Rules for a player's own settings (`me.lang`) | Medium: they travel to other servers | | Unlikely | No |
| Setting something from an expression (`"set": {"x": "= players.count"}`) | Medium: the language has no arithmetic | A few rules in a row | Unlikely | No |
| Editing rules on the phone | Large | | He said no | No |
