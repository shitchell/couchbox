# How grown-up the evening is: design

The owner decided what's quoted. The rest is Claude's, with Claude's reasons, and open to change.

**What he asked for (2026-12-30).**

> "i'd love to see if we can use some form of tags to help, even if just G, PG, PG-13, NC17, R, etc... something :p i intend to use this in a variety of environments from kids birthday parties to office parties to saucy lewd drinking nights lol. would be nice to, as the host, get to decide what things are shown on the tv and for everyone else to see. as an added protection, we might consider a global settings mode that establishes some rating as well as a censor with the option to censor any words that show up on anyone's device or the tv. ideally, in PG mode, you would never see "fuck" go across the screen, but a censor as a last resort would be nice"

## In short

1. **Every question has a rating**, as films do. Built: `games/labels.js`.
2. **The host sets the level**, one choice that takes the place of "Kids are playing". Above it nothing is asked. Built: `level` in `games/settings.js`.
3. **A censor** for what people type, as the last resort. Built: `games/censor.js`.

What differs from the plan below, and what's left, is at the end.

## 1. Ratings (built)

`[PG-13]` at the end of a line, next to the other labels. What belongs where is in the header of `labels.js`.

| Decision | Reason (Claude's) |
|---|---|
| `[not kids]` is gone; it was exactly `[PG-13]` | One scale. Two labels for one thing would drift apart |
| No label means G, in this repository | Nearly everything here is G, and the pools were read through twice for it. 3,000 labels saying so would only hide the few that matter |
| A pack without a rating counts as R | The other way round, a stranger's pack nobody has read would be shown to children. With one line in the pack it's whatever its maker says, and single questions can be rated higher |
| Nothing above PG-13 in this repository | `test/content.js` refuses it. Such questions come as a pack |
| A rating never gives way | A repeated question is better than the wrong one. Places and languages do give way |
| Until there's a setting: PG while "Kids are playing" is on, PG-13 otherwise | That's how it was |

## 2. The level (built)

**Changed later the same day.** A room starts at PG: "i might only suggest that the default for new rooms is PG :)" (the owner). So PG is called "Everybody" now, and only G switches off betting, round bets, sabotage and the shake; otherwise every new room would have lost them. "Kids are playing", and a PG chosen before this, became G. The table and the rule below are as it was first built.

A `choice` among the room's settings, `level`, at the top:

| Value | On the phone | |
|---|---|---|
| G | Small children too | |
| PG | Children from about 8 | what "Kids are playing" does now |
| PG-13 | Teenagers and up | the default: what's shown today |
| R | Grown-ups only | only listed if a pack that's switched on has something for it |
| NC-17 | Grown-ups, no limits | the same |

- **It replaces the switch.** A saved `kids: true` becomes `PG`. What the switch turned off (sabotage, bets, round bets, screen shake; the shake stays on since 2026-12-31) becomes a rule: `{ "when": "room.level == 'G' || room.level == 'PG'", "set": { "room.bets": false, ... }, "why": "Children are playing" }`. Whoever runs the server can change that in `options.json`, for a children's party with bets, or an office party without sabotage.
- **Going up to R asks once more** on the host's phone: "Only grown-ups here?" The TV shows nothing about it.
- **R and up end by themselves** once the room has been empty for 6 hours. Tomorrow it may be children who turn the TV on. PG-13 and below stay.
- **Going down works at once.** If the question on screen is above the new level, the round is skipped, as with *Skip ahead*.
- **The server can have a ceiling**, `ceiling` in `config.json`: the public server can be held at PG-13 whatever a host picks.

**Hidden everywhere.** One function answers for all: `labels.within(label, level)`. Where it has to be asked:

| Place | What happens above the level |
|---|---|
| Picking a question, prompt or place | Never picked (`fitting()`, built) |
| Categories in a game's options | Not listed if nothing in them is left. Today a category with nothing left falls back to the whole pool, which is all right for repeats but not for this: `topics` and `fromTopic` must return nothing instead |
| Packs, on the phones of others | Not listed. The host sees them greyed out, with the reason |
| Games that are for grown-ups themselves | A game may have a `rating`, and isn't in the list of games to vote for |
| Old questions in somebody's history, and what the rules page shows of games played | Only what's within the level of the room that's asking |
| Made-up answers of the bots | They go by the question |

"Office" isn't a level: a joke can be G and still wrong with the boss there. It's a **tag** (`office`, `couples`, `deep`), and tags choose packs and categories, while ratings forbid. Tags wait for the packs.

## 3. The censor (built)

**Where.** In `say.render`, where everything is made ready for a screen. What Couchbox says is an object there (`$say`, `$from`), and what somebody typed is a plain string: so typed text can be told from ours in one place, and no game has to think of it. Names of games are plain too; they're on no list. Fields that aren't for reading (ids, colors, drawings) are left out by name, as drawings are now.

What's stored stays as typed. So answers are still compared and scored rightly, and it reads normally again when the level goes up.

**What it does**, a `choice` called `censor`:

| Value | "fuck this" becomes | |
|---|---|---|
| `stars` | f\*\*\* this | the default |
| `silly` | banana this | a word from a list, the same one each time for the same word |
| `block` | Not sent: "Try other words" on that phone | names are always handled like this, since they're seen all evening |
| `off` | fuck this | the default at R and up |

**The words.** A file per language, `games/censor/en.txt`, `tl.txt`, `zh.txt`, one per line with a rating, in the same scale as questions: `PG-13 damn`, `R fuck*`. A word is censored if its rating is above the level. So "damn" passes among teenagers and not among children, and there's no second scale to set. His own words go in `censor.txt` next to `config.json`: a line adds a word or changes its rating, `ok word` takes one away.

**Matching.** Lower case, accents off, `3`, `@`, `0` and the like read as letters, repeated letters as one or two, and separators between single letters ignored (`f.u.c.k`). Whole words only in English and Tagalog, unless the line ends in `*`: "Scunthorpe" and "assassin" stay whole. Chinese has no spaces, so there it's the longest match anywhere, with the `ok` list for the exceptions. All languages always apply: people mix them.

**What it can't do.** Drawings, sounds, and whatever is rude without a rude word. For that the host can remove an answer from the TV: a button next to Skip while typed answers are shown. That's cheap, and catches more than any list.

## What the flexibility costs

| What | Cost now | Saves later | Likely? | Call |
|---|---|---|---|---|
| Five ratings, not two | Nothing | Relabeling everything | Certain, he named them | Built |
| One level in place of the switch | Small, once settings have rules | Two settings that contradict each other | Certain | Next |
| Ratings on censored words | Nothing, once there's a list | A second scale | Likely | With the censor |
| A ceiling for a server | A few lines | An evening on the public server gone wrong | Likely | With the level |
| A level per player (a teenager's phone shows less) | Large: all see the same TV | | Unlikely | No |
| A rating for each answer, not each question | Medium | A few questions kept | Unlikely | No: rewrite the question |
| Judging typed text with a language model | Medium, needs internet and time | What lists miss | Not at a party without internet | No |

## Built differently

| Planned | Built | Reason (Claude's) |
|---|---|---|
| R only listed when there are questions for it | Always listed. NC-17 only then | It also lets rude words through, which is what a grown-up evening wants without any pack |
| The censor's default is off at R and up | One default, stars | Nothing to add: at R the words rated R are allowed anyway. Slurs stay hidden |
| `ceiling` in config.json | Not built | Without a pack there's nothing above PG-13 to hold back, and a rule in `options.json` can already fix the level. With packs |
| A button to take an answer off the TV | Not built | Every game shows answers in its own way, so it's bigger than it looked. *Skip ahead* works. A good next step |
| Categories, packs and games above the level not listed | Categories in Brain Freeze and Mind Reader are never picked when nothing in them is left. The rest comes with packs | There are none yet |
| History and the rules page | History shows no questions. The TV forgets its pictures of games when the level goes down | People's drawings are on them |
| A label nobody can read stops the server | The question is left out, with a line in the log | The owner's phone takes updates during a party. The tests are strict instead |

**Known gaps.** Place names on Pin Drop's map are plain text, so a "Dick Street" gets stars. A draft game's own texts are too. A name that was fine at another party is only hidden, not refused, or that person couldn't join. Going back to a version from before this forgets that children were playing.

**Undoing it.** The censor: `{ "room": { "censor": { "default": "off", "show": false } } }` in `options.json`. The level: `"level": { "show": false }` leaves it at PG-13, or at another `default`. Neither changes anything that's saved in a game.

## For him to decide

1. Where questions above PG-13 live: a private pack beside the server (as drafts are), or a second, private repository. Claude's suggestion: a private pack now, since packs are planned anyway. Until then none are in here.
2. PG-13 as the default level: it's what's shown today.
