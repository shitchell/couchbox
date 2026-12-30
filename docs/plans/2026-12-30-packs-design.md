# Packs: design

The owner decided what's quoted. The rest is Claude's, with Claude's reasons, and open to change. The riskiest parts were tried in a throwaway copy: see [What was tried](#what-was-tried). **All of it is built**, but for the real questions of After Dark: see [What's built](#whats-built). The owner has answered all eight questions at the end: see [His answers](#his-answers).

**What he asked for (2026-12-30).**

> "it'd be nice to be able to have extensions and plugins that offer games, extra questions/prompts for games, new modes/options, etc..."

> "what i think i'd like to do is set up a minimal number of general purpose games, then organize everything else into plugins (which can be organized in this repo for now, though i'll probably move them to another repo later). in the server settings i should be able to enable/disable individual extensions/plugins/packs, and i should equally be able to do that as a host."

> "to be clear: i should equally be able to enable/disable installed extensions/packs/plugins from the host device"

## In short

- **A pack is a folder.** `pack.json` says what it's called. Whatever else is in it counts because of where it lies: `games/`, `questions/`, `lang/`, `public/`. Nothing is listed twice.
- **Questions are text files, without code.** So a question pack is harmless, and anybody can write one. A pack with games is a program, and only comes from people you'd let onto the server.
- **A pack's switch is an ordinary option.** `games/options.js` (types, `when`, rules, `options.json`) does it all already: the server's say, the host's say, "off when children play", and the reason why on the phone.
- **The host can switch every installed pack,** both ways, live, from their phone. The server's settings are where the switches start, unless one is locked there on purpose.
- **Nine games stay in the core:** those that question packs can fill, and three that suit everybody. Eleven move into six packs. (It was seven and thirteen until he answered.)
- **Seven steps,** each of which works and can go live by itself. About 21k tokens of new code and tests; the games themselves are moved, not rewritten.

## What's built

Steps 1 to 5 and 7, 2026-12-30, and of step 6 the folders in `PACKS`; there's no word to type, as After Dark is for everybody to see. How it works now is in [the notes](../NOTES.md#packs). The owner, the same day:

> "couchbox.shizzles.net should have all extensions/plugins/packs added; i'd just make sure the default enabled list is generally PG and generally kosher for standard peoples. i probably wouldn't have kids games enabled, either; i doubt the average user will be playing with their toddler. a host should always be able to flip those on"

What's different from the text below, or wasn't in it. All of it is Claude's:

| | Why |
|---|---|
| **The Farm is off at first,** and on by itself at "Small children too" | His words. The others stay on: Tag, Catch It and Leap Frog are fun for grown-ups too |
| `on` in `pack.json` can be a condition | The Farm needs one, and a rule with `default` would be stronger than what the server's file says about the pack |
| **What a room has played stays on** | No room may lose a game. It's worked out each time from how often each game was played, so nothing had to be converted, and it holds when more games move into packs |
| `games` in `pack.json` names games that are still in `games/` | That was the way there. All of them lie whole in their packs now, but it still works |
| *More games* on top of the host's menu | A switch in Settings is hard to find for who doesn't know there's something to find |
| What's switched on while the menu is up goes first on phones | At the end of a long list nobody would see that it worked |
| `PACKS` is there already | One line, and the tests need it. The word for private packs isn't |
| Drafts have no switch | Who puts one there wants it now |
| No `rating` in `pack.json` yet | Every question has its own, and that's what counts. A pack of nothing but R would need it, to be grey on the phone |
| Question packs have one choice: Off, On, Lots, Only | His words. In conditions it's `false`, `true`, `"lots"` or `"only"`, so `packs.usa` still means "not off" |
| *Only* gives way when a pack has nothing new left | With ten questions it's empty after a game or two. The usual ones come then, rather than the same ten again. "New" is: to at least half of those here, so that one who knows a pack doesn't take it from the others |
| Two packs on *Only* share, and packs that are merely on wait | Whoever taps *Only* twice wants both. The other way, that the second tap takes it from the first, would change something nobody touched |
| *Only* gives in to labels and the level | A question about a mall in Manila is no fun for a family from Ohio. The host reads why nothing comes |
| "At least every fifth" is `share` in `pack.json`, and 0 for the three we made | They were in the game before, about as often as people liked. At a fifth each, more than half of all questions would be about them |
| Three question packs, made from what was there: Philippines (207), USA (127), Christmas (137) | Everything that's only for people from there, and what's about Christmas in every game, wherever it's from. Office, Kids and the others need new questions, and the owner looks at those first |
| Christmas is on from September to January | In the Philippines it begins in September. Not in the core: a stocking in May is odd |

## His answers

2026-12-30, in the evening. They count more than the text below.

> "honestly, I love it."

| Question | His answer |
|---|---|
| 1. The core | Blast Radius and Paper Army too, so **nine**: Brain Freeze, Mind Reader, Fib Factory, Comeback, Odd One Out, Doodle Bluff, Bumper Brawl, Blast Radius, Paper Army. The Arcade keeps Snake Pit and Lights Out, and War on Paper is gone |
| 2. A switch counts for | The room |
| 3. Off in the server's file | The host can switch it on, unless it's locked there |
| 4. How question packs mix in | "ooh, I like off, on, lots, and only" |
| 5. After Dark | "I'd go ahead and have after dark on the public server and freely listed like any other pack, just toggled off by default" |
| 6. Tonight | Yes, as the last step |
| 7. Off while its game is on | Played to the end. "I might send a toast to the host that the current game was toggled off and will be hidden after this game is over" |
| 8. First after the loader | Questions |

Built that evening: the core, the four positions, the note to the host, [packs that need others](#packs-that-need-others), and [Tonight](../NOTES.md#tonight). Its evenings, which are Claude's to begin with: as usual, small children too, party, Christmas (in December), only grown-ups.

And about packs that need others, which the text below says no to:

> "I would go ahead and build the packs-need-other-packs bit — dependency declarations, possibly even with versions? I do want to expand this with quite a few more games and packs, and it would be nice to see reasonable errors if I try to add an extension pack for a game that isn't installed? granted, that shouldn't cause an error... idk if there are dependency cases which would cause errors"

## 1. What a pack is

```
packs/arcade/
  pack.json              { "name": "Arcade", "about": "Quick thumbs", "version": "1.0" }
  games/snake.js         module.exports = kit => ({ ... }), as drafts are
  public/tv-snake.js     how the TV draws it, in ES5
  public/apple.png       pictures and sounds
  lang/tl.js, zh.js      translations of its own texts
  options.json           where its options start, and rules
packs/office/
  pack.json              { "name": "Office", "about": "For people from work", "version": "1.0", "on": false }
  questions/mindreader.txt
  questions/comeback.txt
```

| It can bring | How it registers, once | The core asks |
|---|---|---|
| A game | A file in `games/`. Name, colors, rules, options and `look` are its own exports, as now | `games/index.js` adds them to the list, so every test sees them |
| Its icon | `exports.icon` (exists, for drafts) | `menu.js` |
| Questions for any pool | `questions/POOL.txt`, one a line, with the labels of `labels.js` | `POOLS` in `say.js`: each pool gets a `read(line)`, next to its `key` and `texts` |
| Their translations | Under the question, indented: `  tl: ...` | `say.js` |
| Its own texts in other languages | `lang/xx.js` | `say.js` |
| TV and phone scripts | `public/tv*.js`, `public/play*.js`. They end with `PAINTERS.snake = ...` (exists) or `CONTROLS.sling = ...` (new, P4 in the review of 12-29) | The page loads them when that game comes on |
| A bot's brain | `exports.brain` of the game | `bots/brains`. Without one, `anything.js` plays |
| Starting points and rules | `options.json`, as in `games/`, but only `default`, never `set` | `options.js` |
| A look for games that exist | `looks.json`: `{ "trivia": { "page": ["#0b3d2e", "#7a1020"] } }` | `look.js`. Checked like any look |
| What a test has to know | `exports.breathers`, `exports.rounds` | The tests, in place of their own tables |

**Decisions**

| Topic | Decision | Why, and what else there was |
|---|---|---|
| Found by folder, or listed in the manifest | By folder | VS Code lists everything under `contributes`. That's the same fact twice, and it goes wrong when one is forgotten. A look into a folder costs nothing here |
| One kind of pack | Yes: games, questions or both | "Game packs" and "question packs" as two systems would each need switches, loading and tests |
| Ids of games | Stay as they are: `snake`, not `arcade/snake` | Hearts, history and how often it was played hang on the id. So a game can move between packs and nobody notices. If two packs have the same id, the core's or the first one counts, with a line in the log |
| Ids of packs | Small letters and digits | They're used in conditions (`packs.office`) |
| Questions keep their identity too | By a hash of their text, as now | What people have seen stays seen when a question moves into a pack |
| The kit | What drafts get, plus what moved games need: `setup`, `items`, `shop`, `cards`, `units` | A pack uses nothing else of ours. So the inside can change, and packs in another repo go on working |
| Drafts | Become a pack called New Games, loaded by the same code | `drafts.js` has what packs need: loading one by one, the time limit, keeping the old version, leaving out what hangs. One loader, not two |

## 2. What's in the core, and what isn't

**The rule:** a game is in the core if question packs can fill it. That's what makes it general: the same game suits children, the office or midnight, depending on the pack. And one game that needs no reading.

**Core (7):** Brain Freeze, Mind Reader, Fib Factory, Comeback, Odd One Out, Doodle Bluff, Bumper Brawl.

| Pack of games | What's in it | At first |
|---|---|---|
| **Sketchbook** | Doodle Telephone, Scribble Swap | on |
| **Farm** | Tractor Time, Hay Hop, and drafts such as the bees and the ducks when they stay | on |
| **Playground** | Tag, Catch It, Leap Frog | on |
| **Arcade** | Snake Pit, Lights Out, Blast Radius | on |
| **War on Paper** | Paper Army | on |
| **Around Town** | Pin Drop | on |
| **Card Table** | Points Poker, with blackjack | on |

(Card Table could stay with the core instead, as points are won everywhere and bet there. But it's also what you'd switch off first with children.)

| Pack of questions | From where | At first |
|---|---|---|
| **Philippines** | The 237 there are with `[PH]` only | on |
| **USA** | The 138 with `[US]` only | on |
| **Christmas** | The category with 48, and more from the others | off, or by a rule in December |
| **Kids** | New: easy enough for six-year-olds. That's what's missing today, more than anything unsuitable | off |
| **Office** | New, a first few exist | off |
| **Deep Talk** | New: questions that make you think about yourself | off |
| **Couples** | New | off |
| **After Dark** | R and NC-17. Private, never in this repository | off |

Philippines and USA can be on all the time, because their labels already keep them from people they'd mean nothing to.

**Why not fewer in the core?** Three (Brain Freeze, Mind Reader, Doodle Bluff) would do for an evening, but then a question pack for Comeback needs another pack to be on, and packs that need packs are where such systems get difficult. **Why not more?** Everything else is a matter of taste or of the crowd.

## 3. On and off

Three questions, in this order. Only the third is new code:

1. **Is it installed?** Its folder is there, and it loads.
2. **Does the server allow it?** `options.json`.
3. **Is it on in this room?** The host's phone, or where the server starts it.

In `games/options.json` packs are a scope like `room` or a game:

```json
{
  "packs": {
    "office": { "default": true },
    "cards": { "default": false, "show": false }
  },
  "rules": [
    { "when": "room.level == 'G'", "set": { "packs.cards": false }, "why": "Children are playing" },
    { "when": "room.evening == 'office'", "default": { "packs.office": true, "room.horns": false } }
  ]
}
```

| In the file | What it means |
|---|---|
| nothing | On, unless the pack itself says `"on": false`. The host can change it |
| `"default": false` | Off at first. The host can switch it on |
| `"default": false, "show": false` | Off for everybody, and not on the host's phone |
| `"default": true, "show": false` | Always on |

**"Equally":** everything installed is on the host's list, and what the host taps counts more than the server's `default`. Only `show: false` or a rule's `set` is stronger, and nothing is locked like that unless somebody writes it down. The alternative, where the server's "off" is always the end of it, is safer on a public server but isn't what he said.

**For the room, not for the whole server.** What a host taps is kept with the room (`S.chosen.packs`), as every option is. On a public server each room has another host. *Alternative: the owner's phone also changes the server's file. That needs a way to know the owner: later, with accounts.*

**What happens to...**

| | |
|---|---|
| A game that's on when its pack is switched off | It's played to the end. Then it's not on the menu any more. To stop it at once there's *End game* |
| Votes for a game that goes | They don't count, and that phone can vote again |
| A question on the screen | Stays. The next one comes from what's on |
| Hearts | Stay on the phone, and are back with the pack. **To fix:** as I read it (`bring` in `room.js`), a room today drops the hearts for games it doesn't have, and then tells the phone so. That would lose them on a server without that pack |
| History | Stays: it has the game's name in it. |
| Points and wins | Stay. They never depended on a game |
| A category with nothing left in it | Isn't offered: its `when` is `packs.office` |
| A pack that's gone (its folder was taken away) | A room in one of its games goes to the menu, as with drafts now. The room remembers the choice, so when it's back it's as it was |
| A pack that doesn't load | The old version stays, or it's missing, with `!!` in the log. On the host's phone: "Arcade has a problem" |
| Two rooms at once | Each has its own switches |

**With ratings** ([the design](2026-12-30-maturity-design.md), in progress): *a pack is a wish, the level is a limit.* The level wins, for each question alone: a G question from an R pack is fine for children, if its line says so. A pack whose games and questions are all above the level is grey on the host's phone, "Above tonight's level", and nowhere else to be seen. A pack without a `rating` counts as R. "Kids are playing" becomes a level there, so nothing special is needed here.

**A small pack has to be noticed.** Thirteen office questions among 550 would come up once in 40 questions, and the host would think the switch is broken (a pack with a single trivia question, in the trial: 3 times in 1,500). So a question pack has three positions:

| | |
|---|---|
| **Off** | |
| **On** | At least every fifth question comes from it, as long as it has some that fit and that people here haven't seen |
| **Lots** | About every second one |

All packs together never take more than half on *On*. That's a factor in `weigh()` in `items.js`. *Alternative: "only this pack". With 13 questions that's over in two games, so not at first.*

**Evenings.** Twelve switches are too many when guests are at the door. So one choice above them, *Tonight*: Everybody, Children, Office party, Grown-ups. It's an ordinary option, and what it does are rules with `default`, as in the example. Each sets the level, the packs and things like horns; whatever the host taps afterwards counts more. New ones are written in `options.json`, without code. *Tried: it works with what `options.js` has.*

## 4. Where packs come from

| Place | For | How it gets there |
|---|---|---|
| `packs/` in this repository | All public ones, for now | With the program |
| Folders that `PACKS` names, one or more | Another repository, private ones | `git clone` or a copied folder |
| `games/drafts/`, `DRAFTS` | Minutes-old ideas | As now |

**Moving to another repository later** is then `git mv` and a line in `PACKS`. Nothing in a pack knows where it is.

**Private packs (After Dark).** A private repository of its own, cloned where it's wanted: at home, on a phone with Termux, on a public server only if there's a lock on it. A room there belongs to whoever opens it, so its host isn't somebody we know. The lock is a **word**: `"afterdark": { "word": "..." }` in the server's file. Without the word the pack isn't listed at all. The host types it once under Packs, and the room remembers. *Alternatives: don't install it there (nothing to build, and right until somebody misses it), or accounts (much more).*

**While running.** The server looks every second, as with drafts. A folder is loaded when it's the same twice in a row, all of it or nothing, and the old one stays if it fails. A script that fetches puts a new version next to the old one and renames it, because `git pull` in place changes files one by one.

**What a pack may do.** *A game is a program.* It can do what the server can: read files, use the network. The time limit and the loading one by one are for mistakes, not for malice, and Node says itself that `vm` is no protection. So:

| | Who to trust | Later |
|---|---|---|
| Questions, `lang`, looks, `options.json`: data | Anybody. The worst is a bad joke, and ratings and labels are checked | Install by link or paste, from the host's phone |
| Games and scripts | Only who you'd give the server to. Only whoever runs the server puts them there | Never from a phone |

Limits for all packs, as drafts have them: 2 seconds a call, left out when it hangs, and after 5 seconds of failing the room goes back to the menu. That costs 0.09 ms a call on a laptop. Points count, unlike in drafts.

**Pages.** `/p/PACK/VERSION/file`, and only files that were in the folder when it was loaded. The version is a hash of the contents, so browsers may keep the file for a year, and an update has a new address. Today everything is fetched again with every page. Paper Army alone is 48 KB of scripts on every phone, whether it's played or not.

- The TV and phones load a game's scripts when it starts, **while the rules are up**: 14 seconds, in which nothing is missing without them.
- Each script is wrapped in a function by the server, so two packs can have a `prep()` each. `PACK` in it is the address of its own pictures.
- A new version is loaded over the old one. No page reloads, so the TV keeps its sound.
- If one can't be loaded, the page tries again every second. The rules show normally; while playing, the TV says so and the phones go on.
- **The offline page** changes nothing: it keeps no copy of the game's pages, and mustn't start with packs.

**Versions.** (Not like this any more: `"needs": { "couchbox": "^0.2" }` says it, in the same way as for other packs.) One number, `"kit": 1`. It goes up when we change something that packs use, in a way that breaks them. A pack with a number we don't know isn't loaded, and says why. *Alternative: `">=0.4 <0.6"` as in VS Code. We have no version numbers that anybody keeps, and one person writes most of the packs.*

## 5. The way there

Each step leaves everything working and can go live alone. Sizes are tokens of new code with tests, an estimate. Moved files aren't counted, as a script moves them.

First: `feature/when`, `feature/looks`, `feature/settings-ui` and the ratings are merged. This builds on all four.

| # | What | Size | You notice |
|---|---|---|---|
| 1 | **Loader, and Tag as the first pack** (Playground). `drafts.js` becomes the loader for both. Rooms keep hearts they don't know | 4k | Nothing, and that's the test |
| 2 | **Switches.** The scope `packs`, a section on the host's phone, `options.json` | 2.5k | Settings, Packs |
| 3 | **Questions as text,** with translations. `packOf`, On and Lots. Philippines first, then Office from the ones there are | 4k | The first question packs |
| 4 | **Scripts and pictures.** `/p/`, loading, Snake Pit as the first | 2.5k | Nothing |
| 5 | **The rest moves,** a commit each: Playground, Arcade, Sketchbook, Farm, Around Town. Then `CONTROLS` for phones, for War on Paper and Card Table | 4.5k | Shorter start on phones |
| 6 | **`PACKS`,** private folders, the word, fetching while running | 2k | After Dark |
| 7 | **Evenings** | 1k | One tap for the whole evening |
| | *When wanted:* a repository of its own, with `npm test -- pack FOLDER` | 1k | |

**Tag first** because it's 90 lines, uses only the kit, and has nothing in `public/`. Paper Army comes last: it has its own control, two scripts of its own and two that others will want too.

**What has to change in the tests** (found by trying): `copyOfUs` in `helpers.js` copies a fixed list of folders. `content.js` reads each game from `games/`. `say.js` looks for texts in fixed folders. `breathers.js`, `bets.js`, `sim.js`, `too-few.js` and others have tables with the games' names. The linter's ES5 rule is for `public/*.js`. README and glossary have a row per game: for packs, a row per pack.

**What the flexibility costs** (built when saved later x how likely / cost now is big):

| What | Cost now | Saves later | Likely? | Call |
|---|---|---|---|---|
| Switches as options | Small | A second system for the same | Certain | Step 2 |
| Questions as text | Medium | Code review for every question pack | Certain | Step 3 |
| `PACKS` with several folders | A few lines | Moving everything again | He plans to | Step 6 |
| On and Lots | A few lines | "It doesn't work" | Likely | Step 3 |
| Evenings | Small: rules | Tapping 12 switches | Likely | Step 7 |
| A pack adds rules and starting points | Nothing: the same reader | | Likely | Step 2 |
| Looks for existing games (Christmas) | A few lines | | Likely, in 12 months | When there's one |
| A pack adds a mode to somebody else's game | Medium: every game needs places for it | | One case so far (coffee in Paper Army) | Not yet. When a second one comes: `kit.add('battle.coffee', { ... })` |
| Languages as packs | Medium | | One a year | No |
| Packs that need other packs | Small, as it turned out | Riddles in the log | He wants it | [Built](#packs-that-need-others) |
| A shop, a list to browse, ratings by users | Large | | No | No |
| A real sandbox for games | Very large | Trusting strangers' code | Unlikely | No: data for strangers, code from friends |
| Settings per pack on their own page | Small | | A game's options do that | No |

## 6. Making a pack, start to end

**Questions, no code.** *Beach Weekend*, on a phone or anywhere:

1. A folder `beach` with `pack.json`: `{ "name": "Beach Weekend", "about": "Sand everywhere", "version": "1.0" }`
2. In it `questions/mindreader.txt`:
   ```
   At the Beach|{P} at the beach|In the water all day|Under the umbrella|Building something huge|Looking for food
     tl: Sa Beach|Si {P} sa beach|Buong araw sa tubig|Nasa ilalim ng payong|May ginagawang malaki|Naghahanap ng pagkain
   ```
   and `questions/comeback.txt`, a line each: `The worst thing to hear from a lifeguard [PG]`
3. `npm run packs beach`: "2 questions, 1 without Taglish. READY." Or what's wrong, with the line number.
4. Into the server's packs folder. A second later it's in the host's list.

**With a game.** The same folder with `games/crab.js`, written as a draft is ([NEW-GAME.md](../NEW-GAME.md)).

**From draft to pack.** `npm run packs keep crab beach` moves `games/drafts/crab.js` to `packs/beach/games/crab.js` and says what's missing. People's hearts for `draft-crab` count for `crab`.

| It has to have | Who does it |
|---|---|
| `name`, `min`, rules in 2 to 4 short sentences | is there already |
| The full tests, not only the quick ones: bets, breaks, small screens | a run |
| Taglish and Chinese | `keep` lists the texts |
| An icon and a color of its own | by hand |
| No names of real people | by hand: read it once |
| A rating, if it isn't G | a line |
| A brain, a look, a picture for the rules | if you like |

From then on it has no "New!" on it, and points count.

## What was tried

A throwaway copy of `feature/when` with a loader of 52 lines. Snake Pit moved to `packs/arcade`, with its TV script and a picture; a pack of questions as text; the switches. What came out:

| Tried | Result |
|---|---|
| Snake Pit from outside `games/` and `public/` | All nine tests for it pass, bots and browser included. Only its first and last lines changed |
| Its TV script and picture on a real Chrome 47 | Loads, plays, no errors. Its functions stay out of the page |
| The script can't be fetched at first | **Failed the first time:** the "not found" was allowed to be kept for a year, so it never recovered. With `no-store` on errors it does, by itself. Also, the TV held back the whole screen meanwhile; it should only hold back the playing field |
| A new version in the middle of a game | Loaded over the old one. No reload, the game went on |
| The host switches Arcade off and on | Gone from the menu and back. Other phones can't. Off during the game: it goes on, and then it isn't on the menu |
| Asking for files outside the folder (`../`, encoded, `__proto__`) | 404, all five |
| Packs as a scope in `options.js` | About three lines. `default`, `show`, rules, evenings, and a pack that's gone all work as described |
| A question from a pack that's off | 0 in 1,500 picks |

Not tried: phone scripts from a pack, a real TV, a phone as the server, updates by `git` while playing.

**Order matters in one place:** question packs have to be loaded before the games, as some games list their categories when they load.

## Packs that need others

> "idk if there are dependency cases which would cause errors"

There are, but only two kinds. Everything else merely has no effect:

| Case | Without a check | Does it break? | What happens now |
|---|---|---|---|
| Questions for a game that isn't here | Nobody asks them | No | They wait. A line in the log, and one in Settings |
| A look for a game that isn't here | Nobody looks at it | No | The same, once packs can bring looks |
| A game uses code of another pack, and that isn't here | It doesn't load, or stops in the middle | **Yes, that game** | Set aside: "Needs Arcade" |
| A game uses something that only a newer Couchbox has | "undefined is not a function", maybe only in round 3 | **Yes, that game** | Set aside: "Needs a newer Couchbox" |
| The other pack is there, but too old or too new | As one of the two above | **Yes, that game** | Set aside, with both versions in the log |
| The other pack is there, but the host has switched it off | Its code is still loaded | No | Nothing. The switch is for the menu |
| A needs B, and B needs A | Nothing, as "needs" is no order of loading | No | Both work |
| A needs B, and B is set aside | As if B weren't there | **Yes, that game** | A is set aside too |
| Two packs with the same id | One would replace the other, by chance | It could | The first counts: `packs/`, then the folders in `PACKS` in their order. If that's another version than somebody needs, see above |
| What a pack needs is taken away while its game is on | The code is loaded, so it goes on | No | Played to the end, then off the menu |
| A pack is taken away while its game is on | The room has no game any more | The room goes to the menu | As before. Points, hearts and history stay |

Even then it was one game that broke, never the server: the loader sees to that. So all of this is about saying it clearly, and before the game begins.

| Decision (Claude's) | Why |
|---|---|
| To need is to have installed, not to have switched on | The host's switches are for taste. If one took others along, the reason would be hard to see on a phone |
| `couchbox` is one of the needs, and `"kit": 1` is gone | One way to say it, not two |
| A small part of npm's ranges, 30 lines of our own | A library for this is bigger than all of it. What isn't in there (`~`, `\|\|`, `x`) is refused with a sentence, not misread |
| No loading in order, no fetching of what's missing | Nothing needs an order yet, and a pack with a game is a program: it shouldn't come by itself |
| `package.json` says 0.2.0 now | It has said 0.1.0 since the first day, and packs need a number that means something. A test fails when what packs get changes without a new one |
| Code of another pack is used with `require` | A way of our own would need an order of loading. With `needs` it's safe, and a change in such a file loads the game again |
