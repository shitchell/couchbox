# Translations: design

**Built on 2026-12-26.** How it works now is in `docs/NOTES.md`; this keeps the reasons. It was approved with changes: see Decisions. A throwaway proof was made outside the repo and is described below.

## Recommendation

1. **Keep writing plain English in the game files, inside a small wrapper:** `say('Question {n} of {total}', { n, total })`. The server
   turns it into each screen's language at the moment it sends that screen. The English sentence is itself the key for the translation.
2. **Every phone gets a Language setting, and the host gets "Language on the TV".** The join screen has the choice too, before you type anything.
3. **Write the way people talk: Taglish, not textbook Tagalog.** Points, score, round and vote stay English.
4. **The interface is the small part.** About 2,500 words of it, against 40,000 words of questions. So translate the questions pool by pool, replace
   the ones that don't travel, and prefer translated ones when a Tagalog screen is present.
5. **In Fib Factory and Doodle Bluff, the answers are in one language for everybody: the TV's.** Otherwise the language gives away the truth.
6. **Start with** the shared screens, the settings and one whole game, Mind Reader.

## Decisions (2026-12-26): approved, build all of it

These override anything below that disagrees with them.

| Topic | Decision | Rationale |
|---|---|---|
| Style | Accepted: Taglish, and the menus call it that: "Sure, but then let's call it Taglish in the menu :)" | TBD |
| Answers in Fib Factory and Doodle Bluff | **Rejected: one language for everybody.** Every phone uses its own setting, as everywhere else | "if it gives it away, we just accept that as an artifact of translation and look at finding some way to label questions with a whitelist/blacklist based on all players' selected languages" |
| Who reads the translations | Nobody before release: "no one, just opus" | "we'll just do us for this first pass, and I'll take feedback later by word of mouth" |
| Unread translations | Rejected: keeping them out. No `draft` mark and no host switch: "nope, put it all in" | "I'll trust opus with these translations" |
| Questions that don't travel | Accepted: replace them. Also label questions by country (below) | "where the question makes the most sense" |
| Scope | Accepted: all phases | "I'd personally just go all in..." |
| A personal setting, "Where I'm from" (Claude's idea) | Accepted. So it has to be easy to find on the phone, and players on one network can have different countries: the guess from their shared address is only a starting point | "your Where I'm From is perfect! and much needed when traveling or in mixed company in one location :)" |

### Labels on questions

The request: "I might have an array of countries attached to each question where the question makes the most sense (empty meaning anywhere OR a dedicated code to mean anywhere), and then the question
pool for a session/game is based on the locations of the joined players. if you have players from the US and PH playing together, you can pull any questions tagged with anywhere, PH, or US. it would be a merged
set, not an intersection. that said... it might be nice if that is a session level setting for the host - merge or intersection for the location-relevant questions (maybe using simpler language lol)."

Details below are Claude's, with Claude's reasons, and open to change.

- **Countries:** an optional list of codes on a question, such as `US` or `PH`. None means anywhere, so most questions need no label.
- **Which countries a player counts as**, first one that's known:
  1. What the host picked for them in this room.
  2. What they picked themselves: a personal setting, "Where I'm from". It allows several countries (many families have two) and travels with the phone. Accepted, see the table above. Claude suggested it because where someone grew up decides what they know: a US
     childhood doesn't change on a trip to Manila.
  3. A guess from their IP address. Decided: "I would maybe look at having IP geolocation (with a long-lived cache to avoid lookup limits) to prefills default values for the players' location with that being overrridable in the host
     menu". Rationale: "to avoid lookup limits" for the cache; otherwise TBD.
  4. The region in the browser's language (`en-US`, `fil-PH`), then nothing.
- **The lookup:** country only, reusing Pin Drop's in `geo/`. Phones on the server's own network share one lookup, of the server's public address. The cache is on disk, survives restarts, lasts months, and is keyed by network
  (/24, or /48 for IPv6) rather than full address, so no list of players' addresses is kept. It never delays joining, and failing is fine. A guess is never saved to the phone as if the player had chosen it.
- **In the host's settings:** each player with their country, marked when it's a guess, and tappable to change.
- **The host's setting**, "Questions about a place":
  - *Mix everyone's* (default): fine if at least one player is from there.
  - *Only ones we all know*: fine only if every player is from at least one of its countries.
  - Players with no country set, and bots, are left out of the count. If nobody has set one, every question is allowed.
- **Languages:** an optional `only` list (wordplay that works in one language) and `not` list. A question is allowed only if every player's language passes. The TV's counts too. This is the whitelist/blacklist asked for above.
- Labels are hard rules, unlike "seen". If they leave too few for a game, the place rule gives way first, and the language rule after it, so a game never stalls.
- Whether a question is allowed is worked out when it's picked, so people coming and going, and changed settings, just work.

## What was asked for

| Topic | Decision | Rationale |
|---|---|---|
| Translations, chosen per screen | Investigate (this document): "would you mind having a PM investigate how we would add locale / translations? they should be toggle able for the TV and for each user individually on their own phone" | TBD |
| First languages | Accepted: "first batch of translations would be English and Tagalog" | TBD |

Everything else below is a proposal by Claude, with Claude's reasons.

## How much there is

Counted by a script that parses the code, then checked by eye. Expect it to be off by a few.

| Interface text in | Fixed | With values | With values and choices (plurals, "yourself") | All |
|---|---|---|---|---|
| `room.js`, `rooms.js`, `geo/` | 51 | 3 | 0 | 54 |
| Shared by games (`screens`, `menu`, `bets`, `shop`, `settings`, `bluff`…) | 114 | 19 | 2 | 135 |
| The 13 games | 315 | 74 | 8 | 397 |
| `public/`, phone | 92 | 15 | 4 | 111 |
| `public/`, TV and shared | 16 | 3 | 3 | 22 |
| **All** | **588** | **114** | **17** | **719** (638 different, 2,494 words) |

| Pool | Items | Words, with answers |
|---|---|---|
| Brain Freeze | 519 | 7,986 |
| Mind Reader | 477 | 9,903 |
| Fib Factory | 437 | 8,505 |
| Odd One Out | 399 pairs | 6,905 |
| Comeback | 452 | 4,065 |
| Doodle Bluff and Doodle Telephone | 411 | 2,314 |
| **All** | **2,695** | **39,678** |

So the interface is about 6% of the words. Of its texts, 18% are glued together from pieces and need rewriting as whole sentences. Tagalog word order differs, so
pieces can't be translated one by one: "Ann picks the category" becomes "Si Ann ang pipili ng category".

**Code that depends on English wording:** about 190 places in 46 files: 53 in 13 files of `bots/`, 137 in 33 files of `test/` (8 of them in `test/sim.js`). A few are false
hits. In `bots/`, 25 of them (`answers.js`, `words.js`) read the questions rather than the interface.

Also tied to English: the poker message that finds "Pair", "Flush" etc. at the start of a hand's name, and `norm()`, which ignores "a", "an" and "the" when comparing answers.

## Three ways to do it

| | A. Named keys, server translates | B. Server sends keys, screens translate | **C. English as the key, server translates** |
|---|---|---|---|
| In a game file | `say('trivia.progress', …)` | `{ key: 'trivia.progress', … }` | `say('Question {n} of {total}', …)` |
| Reading and adding a game | Look every sentence up in another file | Same | Still reads as English |
| Missing translation | Shows a key, unless there's a fallback | Shows a key, or an older page shows nothing | Shows English |
| Rewording English | Translation silently stays old | Same | Translation is dropped, and a test names it |
| ES5 TV | Nothing new | Formatting and every question in the browser, right answers included | Only the TV's own 22 texts |
| Bots and tests | Work, if bots get English | About 165 places need changing | Work, if bots get English |
| Pages open during an update | Fine | Can break | Fine |
| Third language | One more set of files | Same | Same |

**C.** Its weakness is one English text needing two translations, such as "Check" in poker and "check" elsewhere. Then the key gets a note that is never shown: `say('Check##poker')`.

### How C works

- `say(…)` returns a small plain object, not text. It can be kept in a room's state, returned as an error or sent as a pop-up.
- `room.js` translates it in `flush()`, separately for each socket. Rooms are saved as before. Old saved rooms contain plain strings, which pass through as they are.
- **Player text is never touched**, because only marked text is translated. A player called "Nope!" stays "Nope!".
- Questions stay in English in the state. `say.from('trivia', item, text)` finds the translation of the whole item, or shows the whole item in English. Never half.
  **What people have seen is unaffected**, because the id still comes from the English.
- **Bots always get English**, on their phones and on their extra TV socket. They choose by position, so nothing is lost.
- `public/` gets a matching `T('…')` in `common.js`, ES5, with its own short list, `public/lang-tl.js`.
- Server translations go in `games/lang/`: `tl.js` for the interface and one file per pool. The live reload watches only the top of `games/`, so it needs that folder added.
- Don't walk through drawings when translating: they are thousands of numbers, five times a second.
- Game names stay English (Fib Factory). They're names, and phones' saved history has them.
- Numbers look the same in both languages. Tagalog doesn't change nouns for plurals, but English does: `n === 1 ? say('1 player') : say('{n} players', { n })`.

### How missed text gets caught

1. A test collects every `say` and `T` text by parsing the code. Every language must have each one, with the same `{values}`, and nothing left over.
2. `test/sim.js` already plays every game. Run it once in a pretend language that puts brackets around everything marked. Letters outside brackets, other than
   names, places and typed answers, fail the test. This one is an idea, not yet tried.

## What each game does in a mixed room

General rule: your phone is in your language, the TV is in the TV's, and typed text stays as it was written.

| Game | Mixed languages | Pool: what to do |
|---|---|---|
| Mind Reader | Fine: picked by position | First. No right answers, so a clumsy translation costs little. Adapt about 1 in 4 (Halloween, snow, four seasons) |
| Brain Freeze | Fine: picked by position | Translate most; titles and names stay as they are. Of 60 sampled, about 8 need a US childhood and about 4 are about English words: replace those |
| Comeback | Prompt in your language; answers as written | Rewrite rather than translate: it's humor. About 1 in 5 don't travel (Easter Bunny, snow days) |
| Doodle Telephone | Suggestions in your language; sentences as written | Same pool as Doodle Bluff |
| Doodle Bluff | **One language for titles: the TV's.** The artist's own secret is in the artist's language | Translate nearly all; about 1 in 10 don't travel (dreidel, leprechaun) |
| Odd One Out | You write in your language. When voting, your question is repeated in the TV's, so it can be compared | Translate the pairs together, so they stay equally close. Adapt about 1 in 5 (school lunches, junk drawers) |
| Fib Factory | **One language for answers: the TV's** | Hardest, so later. About 1 in 12 is really about an English word ("a group of owls is a ____") |
| The other six | Nothing to share | No pools. Street and place names in Pin Drop stay as on the map |

The shares are Claude's reading of random samples (40 to 60 per pool), so treat them as rough.

**Fib Factory in detail.** The language is fixed when the round starts, so changing the setting halfway mixes nothing. Phones show the fact in their own language and say which
language to write in. A fake that matches the truth in *any* language is refused. Two leaks remain: a player who writes in the wrong language, and a truth
that sounds translated. So the truth and decoys must be translated together, in the words people would type themselves ("library", not "aklatan").
Bots would write English fakes: theirs are mostly the fact's own decoys, which the server can show translated.

**Choosing questions.** While someone present, or the TV, uses Tagalog, an untranslated question becomes about 100 times less likely: one more factor in
`weight()`. That is weaker than "already seen" (1,000 times), so people get a fresh English one before a repeat. With 150 of 519 translated and none seen, about 2% come up in English.

**Tagalog-first questions.** Most should be in both languages: Filipino food, places, songs and history suit everybody. A few work in one language only (bugtong, wordplay). Those
are marked with their language and used only when every screen has it.

## How it should sound

Research on Filipino language tests calls Taglish [the de facto lingua franca](https://arxiv.org/abs/2502.14911), and describes earlier translated data as suffering from
"unnaturally formal language or inappropriate word choices". So:

- Talk like a cousin explaining the game: *ka* and *mo* to one person, *kayo* to everybody.
- Keep the English words people really use: points, score, round, vote, host, category, drawing.
- Use *si*, *ni* and *kay* with names, and whole sentences, so names always fit.

| English | Textbook, avoid | Aim for (Claude's draft, not checked by a native speaker) |
|---|---|---|
| Waiting for everyone else… | Naghihintay sa lahat ng iba pang kalahok… | Hinihintay pa ang iba… |
| Lock it in! | Ikandado ang iyong kasagutan! | I-lock mo na! |
| Ann picks the category | Si Ann ang pipili ng kategorya | Si Ann ang pipili ng category |

**Checking quality.** Machine output is a draft. In [FilBench](https://arxiv.org/html/2508.03523v1) the best model tested scored about 46% on generating Filipino, mostly translation. Newer
models may do better; we shouldn't assume it.

1. One model drafts, with these rules and the glossary. A different model translates back without seeing the original. A third compares, and also asks "would anyone say this?"
   Back-translation catches wrong meaning, but **not** stiffness.
2. Scripts check placeholders, blanks, answer lengths, and that the four choices are still different.
3. Native speakers read everything in the interface, and all of a pool's first 100 items. If more than 1 in 10 need changes, the rest of that pool is redrafted with their corrections as examples.
4. Items nobody has read yet are marked `draft`, and stay out of games unless the host allows them.

## The toggles

- **Phone:** *Language* in Settings under "Just for me". It travels with the phone, like units.
- **TV:** *Language on the TV* under "For everyone (host only)": Same as mine, English or Tagalog. Same as mine is the default, as with distances. Before anybody has joined, English.
- **Before joining:** two buttons, English and Tagalog, at the top of the join screen, working at once. The browser's language chooses which is on: `fil` and `tl` both mean
  Tagalog, anything else English. The buttons matter, because someone who prefers Tagalog may still have a phone set to English.
- The word "Language" is shown in both languages everywhere, so nobody gets stuck.
- People who already play stay in English until they change it. Pages from before the update don't send a language, and get English.
- It can be changed in the middle of a question.

## What the proof showed

The riskiest assumption was that one room can speak several languages at once without touching saved rooms, what's been seen, the bots or the tests. Brain Freeze was converted in a throwaway copy, with
the questions marked `TL:` instead of really translated. Checked by the text on real pages:

- The TV in Tagalog, one phone in English, one in Tagalog and a bot in English all showed the same question at the same time, and could answer it.
- It survived a server restart in the middle of the question. One phone changed language mid-question and only that phone changed.
- Both people got the same "seen" id.
- With the language choice broken on purpose, the check failed.
- Of 14 existing test scripts run unchanged, 11 passed, including bots playing the game. The other 3 fail for known reasons: two list the exact settings, and one calls a game directly and expects a string.
  13 test files call games directly, so expect a few more of those.

**Longer text:** with 40% added to most text the server sends, the TV shrank its letters a little on 4 of the 18 screens looked at (at worst from full size to 84%), and nothing new was cut off or left the page. Texts written in `public/`, such as the poker and
slingshot buttons, weren't included.

**Not shown:** Fib Factory's one-language rule, the pretend-language test, the join screen, translation quality, and speed with many rooms.

## Flexibility: build now or later?

Ratio is (saved later × likelihood) / cost now. Sizes are rough guesses by Claude.

| Piece | Cost now | Saved later | Likelihood | Call |
|---|---|---|---|---|
| More languages: lists of languages, not `if` Tagalog | Tiny | Large | High | **Now** |
| Translated questions in their own files, by English text | Tiny | Large | Certain | **Now** |
| A note to tell two meanings apart (`##`) | Tiny | Medium | High | **Now** |
| Questions marked as one-language only | Small | Medium | High | **Now**, with the first pool |
| `draft` mark on unread translations | Small | Medium | High | **Now** |
| Question language separate from interface language, per person | Medium: settings, choosing, explaining it | Small: it's one lookup | Medium | Later. The server already looks questions up apart from the interface |
| Community translations | Large: a way to submit and review | Medium | Low | Later. The files are plain enough for a pull request |
| Plural rules for languages with several forms | Small | Small | Low | Later, inside `say` |
| Right-to-left scripts | Large: every layout, twice | Medium | Low | No. Setting the page's language is enough for now |
| Translated game names | Small | Small | Low | No |

## Plan

Sizes are tokens of work, guessed from the counts above. Pieces with different letters in a phase touch different files.

**Phase 1, the smallest useful one (about 350k).** Tagalog on phones and TV around every game, and Mind Reader from start to finish.

- First, alone (100k): `games/say.js`, `room.js`, `rooms.js`, `games/settings.js`, `games/items.js`, `server.js`, `T` in `public/common.js`, and the tests that catch missed text. Until a file is converted, it's listed as an exception.
- A (80k): the shared files in `games/`: `screens`, `menu`, `bets`, `shop`.
- B (100k): `public/`, with the join screen.
- C (70k): `mindreader.js`, and 100 of its questions checked by native speakers.

Each adds its own translation file, so they don't collide.

**Phase 2 (about 300k).** The other 12 games' own text. A: Brain Freeze, Comeback, Odd One Out, Doodle Telephone. B: Fib Factory, Doodle Bluff, `bluff.js`, and the one-language rule. C: Points Poker, `cards.js`,
Pin Drop, `geo/`. D: Bumper Brawl, Lights Out, Snake Pit, Blast Radius.

**Phase 3 (about 600k, mostly drafting and checking).** One pool per implementer, and each useful by itself: the rest of Mind Reader, Doodle, Comeback, Brain Freeze, Odd One Out. Add Tagalog-first questions here. Phones and rooms remember 3,000
seen items per person and there are 2,695 already, so raise that limit in `seen.js` and `keep.js`.

**Phase 4 (about 150k).** Fib Factory's facts, once a pool has been through native speakers.
