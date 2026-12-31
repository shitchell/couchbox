# Making a pack

A pack is a folder with questions, games or both. Whoever hosts a room switches it on and off on their phone. Questions need no code: a pack with ten of them takes a few minutes.

## Questions, without code

*Beach Weekend*, from nothing:

1. Make a folder in `packs/`. Its name is only small letters and digits, and stays the same for good: `packs/beach`.
2. In it a file `pack.json`:
   ```json
   { "name": "Beach Weekend", "about": "Sand everywhere", "version": "1.0" }
   ```
3. In it a folder `questions`, with a text file for each game you have questions for. A line is a question. This is `packs/beach/questions/comeback.txt`:
   ```
   # Lines like this one are for you, and empty lines don't count
   The worst thing to hear from a lifeguard
   What the seagull thinks of your sandwich
     tl: Ang tingin ng seagull sa sandwich mo
   ```
4. Look whether it's fine: `npm run packs -- beach`. It ends with `READY.`, or with `NOT READY:` and which line of which file is wrong.

A server that's running has it a second later, in **Settings**, **Packs** on the host's phone. No restart.

### What a line looks like

Parts have a `|` between them. Look into `packs/usa/questions/` for many more examples.

| File | Game | A line | For example |
|---|---|---|---|
| `trivia.txt` | Brain Freeze | category, question, right answer, three wrong ones | `Animals\|How many arms does a starfish usually have?\|Five\|Four\|Six\|Ten` |
| `mindreader.txt` | Mind Reader | category, something about somebody, two to four things it could be. `{P}` is their name | `At the Beach\|{P} at the beach\|In the water\|In the shade\|Building something\|Looking for food` |
| `fib.txt` | Fib Factory | a true and odd fact with a gap, what's in the gap, other ways to write that, two or more made-up answers to fill in. `;` between several | `The sand of one beach in Hawaii is ____.\|green\|olive green\|purple; blue; pink` |
| `oddone.txt` | Odd One Out | two questions that are nearly the same: everybody gets the first, one person the second | `Name something you take to the beach.\|Name something you take to the pool.` |
| `comeback.txt` | Comeback | something to be funny about | `The worst thing to hear from a lifeguard` |
| `doodle.txt` | Doodle Bluff and Doodle Telephone | something to draw, with small letters | `a crab at the hairdresser` |

### Good questions for Mind Reader

One person picks what's true for them, and the others guess. The best moment is after it: "wait, why?"

- **Only one answer can be true at once.** "How {P} eats a sandwich: cut in triangles, without the crust, with two hands" is out, as somebody can do all three. Three that go together never; two at most in one of eight questions. Often the question can fix it: *What matters most*, *The first thing {P} does*.
- **Things people are half-seriously loyal to are great**: which way the toilet paper goes, the one good spoon, foods that mustn't touch. Be fond of it: everybody has one, and nobody is odd for theirs.
- **Two or three answers are fine** when there are no more sensible ones. Or add a ridiculous one, for those who like to be silly: the toilet paper is *on the floor*. With fewer answers a right guess gives fewer points.
- **One or two bright words** paint a picture: *the last, slightly burnt cookie*. Not in every question, or it becomes a habit.
- **Don't claim more than a pick from four can carry.** Somebody's real favorite may not be on the list, so *{P} would rather spend a sunny day...* and not *{P}'s favorite way to spend a sunny day*. The same with *always*. The test: would they have to explain, "well, it's not really my favorite, just the closest one here"?
- **People as answers** get a laugh every time: *Stuck in a tiny elevator, {P} would like to be with* `|{O}|{O}|{O}|{O}`. Let it flatter whoever comes up, or tease them about something they laugh at themselves. Nothing about looks, money, love, or who is liked less. `packs/people` is a pack of only these. See [People in a question](#people-in-a-question).
- About a person and not a thing, with a story behind each answer. All believable, and none that hurts.

### People in a question

In `mindreader.txt` and `comeback.txt`, in the question as well as in the answers:

| Word | Who |
|---|---|
| `{P}` | The one it's about. In Comeback somebody who isn't answering |
| `{O}` | Somebody else, at random |
| `{A}` | Anybody at random. The one it's about too, unless `{P}` is in there as well |

- Each `{O}` and `{A}` is somebody new. For the same person twice give them a number: `{O1} borrows {P}'s car|{O1} drives|{P} drives`.
- People who sit out or only watch can come up too.
- When there aren't enough people, those answers fall away. With fewer than two answers left the question isn't asked. So `{O}|{O}|{O}|{O}` is *up to four*.
- Any other word in curly brackets is a mistake, and the check says so.
- Translations need the same words in the same answers.

A category can be one that exists, or your own. Check facts before you write them down: somebody will argue.

### Who a question is for

At the end of the line, in square brackets, if it isn't for everybody:

| Label | It means |
|---|---|
| nothing | For everybody, small children too |
| `[PG]` | From about 8. `[PG-13]` for teenagers, `[R]` for grown-ups only |
| `[PH]`, `[US PH]` | Only makes sense if you grew up there. Two capital letters for a country, as in web addresses |
| `[only en]`, `[not tl]` | Only when everybody reads English; not when anybody reads Taglish. For puns |
| `[PH; PG]` | Both |

The host says who's playing, and then nothing above that comes, whatever is switched on.

### In other languages

Below the question, with two spaces first: `tl:` for Taglish, `zh:` for Chinese. The same parts in the same order, but without the category:

```
At the Beach|{P} at the beach|In the water|In the shade|Building something|Looking for food
  tl: Si {P} sa beach|Nasa tubig|Nasa lilim|May ginagawa|Naghahanap ng pagkain
```

Without a translation it still comes, in English, but less often when somebody here reads another language.

### How often they come

The host chooses: **Off**, **On**, **Lots** (about every second question) or **Only**. *Only* means nothing else, until most people here have seen all that fits; then the usual questions come again, so nobody hears the same ten all evening.

## Everything in pack.json

| | |
|---|---|
| `name` | What the host reads. The only one you need |
| `about` | A few words below it |
| `version` | `"1.0"`. Raise it when you change something, if other packs need yours |
| `on` | How it is at first: `true` (or nothing), `false`, or a condition, such as `"time.month == 12"`. What there is to ask about: [Conditions](NOTES.md#conditions) |
| `share` | How much of what's asked comes from it at least, on *On*: 0.2 is every fifth, and what you get without it. 0 is "as it happens". Not above 0.5 |
| `needs` | Other packs it can't do without, see [below](#a-pack-that-needs-another) |

## With a game

Games are JavaScript, a file each, in the folder `games` of the pack: `packs/beach/games/crab.js`. The file's name, with small letters, is the game's id. No other game may have it, and it shouldn't change later, as people's hearts and history go by it.

[NEW-GAME.md](NEW-GAME.md) says how to write one, with examples to copy. What it says about drafts holds here too: the file is `module.exports = kit => ({ ... })`, and it's loaded again when you save it. The only difference is that points count.

`npm run packs -- beach` says whether it loads. Then play it: `npm start`, open the address it says on a computer as the TV and on a phone, and add a bot or two under **Settings** there. `npm test -- crab` runs what we test every game with.

### What else a pack can bring

Everything counts because of where it lies. Nothing is listed anywhere.

| Folder | What's in it |
|---|---|
| `games/` | The games, a file each |
| `lib/` | What several of them share, or what makes a file too long: `require('../lib/crabs')`. It's loaded again with the games |
| `lang/` | The games' texts in other languages: `tl.js`, `zh.js` with `module.exports = { 'Run, crab!': 'Takbo, alimango!' };`, and the `about` of `pack.json`. What Couchbox says too, such as *Round 1 of 3*, is translated already |
| `public/` | Scripts and pictures for the TV and phones, and `shot-crab.jpg` for the rules screen (480 x 270, `shot: true` in the game) |

**A drawing or a control of your own.** Most games need none: `arena` and the usual controls do it. If yours does:

```js
// packs/beach/public/tv-crab.js: how the TV draws it, when tv() returns { arena: true, crab: {...}, who }
function prep(z) {
  var img = new Image();
  img.src = PACK + 'crab.png'; // a file next to this one
  return { img: img };
}
PAINTERS.crab = {
  prep: prep,
  paint: function (A) {
    A.x.drawImage(A.crab.img, A.b.x, A.b.y); // 960 x 540, and A.b is what frame() returned last
  },
};
```

- `tv*.js` is loaded by the TV, `play*.js` by phones (`CONTROLS.dig = { form: ... }`), any other `.js` by both. The same goes for styles, `tv*.css` and `play*.css`. That happens when a game of the pack begins, while the rules are up.
- They can use everything that our own scripts in `public/` have, such as `el`, `put`, `T`, `stamp` and `burst`. What's in yours is yours alone: two packs can both have a `prep`. Only what you put into `PAINTERS`, `SCREENS`, `DEMOS` or `CONTROLS` is seen by others.
- What a script for both pages has for `tv*.js` and `play*.js` goes on `window`, under a name that says whose it is: `window.crabShell = { paint: paint };`. None of a pack's screens and controls are used before all its scripts are here, so the order doesn't matter as long as you ask for `crabShell` when you draw and not while loading.
- The TV may be from 2017: no `const`, no `=>`. The check says so. In styles no `gap`, `grid` or `clamp()`.
- Styles are for the whole page, so name them after your game: `.crab-pit`, not `.pit`.
- Colors and sizes such as `var(--accent)` are in `public/vars.css`, and work in a script too.
- Texts are `T('Dig!')`, and their translations go in `public/lang-tl.js`: `addWords('tl', { 'Dig!': 'Hukay!' });`
- Save it while the game is on, and the TV draws on with the new one.
- No folders inside `public/`.

**A whole screen of your own,** when it's no field with players on it, such as cards on a table: `tv()` returns `{ kicker, shells: {...} }`, and a script has

```js
SCREENS.shells = {
  show: function (v, m) {
    put(m, el('div', 'title', v.shells.what)); // m is the space between the round and the players
  },
};
```

What else it can have is in `public/tv-moving.js`. A picture that should be as tall as there's room gets the class `fits`, and `fitPicture(m)` once it's in `m`; a canvas is square then.

What a painter or a control has to be is described on top of `public/tv-arena.js` and in [Controls to reuse](NOTES.md#controls-to-reuse).

**Bots and tests** can't press a control of yours unless the game says how: `answers: { dig: (value, { act }) => act({ dig: value.spot }) }`, with what `phone()` gave as `dig` for `value`, or `dig: null` if it's only to look at. When it's only to look at now and then, such as while others have their turn, `onlyToSee: (c, p, view) => ['dig']` says so, and a small child's phone gets something to press meanwhile.

**Bots** play a game they don't know at random. To teach them, the game has `brain: ({ clock, between }) => ({ steers: b => !!b.v.tap, steer: b => ({ tap: 1 }) })`; `packs/playground/lib/tag-bot.js` is a short one, and `bots/player.js` says what they can have.

**A game is a program,** and can do whatever the server can. So take packs with games only from people you'd let use that computer. A pack with only questions can't do harm.

## A pack that needs another

```json
{ "name": "Beach Extras", "version": "1.0", "needs": { "beach": ">=1.2", "couchbox": "^0.2" } }
```

`beach` is the name of the other pack's folder, and `couchbox` is this program itself; its version is in `package.json`. You can write:

| | |
|---|---|
| `"*"` | Any version |
| `"1.2"` | 1.2, and 1.2.1 and so on, but not 1.3 |
| `">=1.2"` | That or newer. Also `>`, `<` and `<=`, and several with a space between them: `">=1.2 <3"` |
| `"^1.2"` | That or newer, but not 2, as a new first number says that something old may not work any more. While the first is 0, the second one says that: `"^0.2"` isn't 0.3 |

**When do I need it?** If your game uses files of the other pack, such as `require('../../beach/lib/waves')`, or something that's only in newer versions of Couchbox. Not for questions: those for a game that isn't there just wait for it.

**If it isn't there,** or in another version, your pack is set aside. It's off, the host reads "Needs Beach", and the server's log and `npm run packs` say exactly what's missing. Everything else goes on, also a game of yours that somebody is playing right now. As soon as the other pack is there, so is yours.

It's enough that the other pack is there: the host may switch it off, and yours still works.

## Packs from somewhere else

They needn't be in `packs/`. `PACKS` is a folder with packs in it, or several with `:` between them:

```sh
PACKS=/home/me/my-packs npm start               # the server, with those too
PACKS=/home/me/my-packs npm test -- crab        # a game of one of them
npm run packs -- /home/me/my-packs/beach        # looks at one that isn't installed
```

The last one also finds what it needs among the packs next to it.

If two packs have the same folder name, or two games the same id, the first one counts and the log says so.

To take a pack away, take its folder away. If somebody is playing a game of it at that moment, they're back at the menu. Points, hearts and history stay, and so does what each host chose, for when it's back.

## It isn't there, or nothing happens

| | |
|---|---|
| It isn't in Settings | `npm run packs -- beach` says why. Often a comma in `pack.json`, or capital letters in the folder's name |
| "Not at tonight's level" | All its questions are above what the host said under **Suitable for** |
| Your questions don't come | They may have been seen: each one waits until there's nothing new. Or they're for another country (`[PH]`) than those the players are from |
| A line is missing | The check names it: mostly a `\|` too few or too many, or the question is in the game already |
