# Couchbox

Party games for the living room. Open a web page on the TV, everyone joins on their phones, and the phones become the controllers.
No app store, no accounts. It runs on your own wifi from a laptop or even an Android phone.

| Game | Players | What it is |
|---|---|---|
| Comeback | 3+ | Funniest answer to a silly prompt wins the vote |
| Doodle Bluff | 3+ | Draw something odd, then spot the real title among the fakes |
| Fib Factory | 2+ | Strange true facts, made-up answers |
| Brain Freeze | 2+ | Fast trivia with a wager round |
| Bumper Brawl | 2+ | Shove everyone off a shrinking platform |
| Doodle Telephone | 3+ | Write, draw, describe, disaster |
| Odd One Out | 3+ | One of you got a different question |
| Pin Drop | 1+ | Find local streets, places and photos on a map |
| Mind Reader | 2+ | How well do you know each other? |
| Lights Out | 1+ | Escape a dark maze |
| Blast Radius | 2+ | Slingshot artillery on a hill you can blow up |
| Paper Army | 2+ | Draw a battlefield together, then flick your pen at each other |
| Snake Pit | 1+ | Swipe to steer, eat to grow, cut each other off |
| Tractor Time | 1+ | One big button turns your tractor: harvest the field, roll over giggling scarecrows. For small children too |
| Hay Hop | 1+ | One big button: your tractor drives, you jump it over the hay |
| Tag | 2+ | Run! Whoever is caught is it |
| Catch It | 1+ | Slide your basket: catch the cakes, dodge the bombs |
| Jeepney Crew | 2+ | Yell what your jeepney needs: the button for it is on somebody else's phone |
| Leap Frog | 1+ | Tap as soon as the frog is on the TV |
| Scribble Swap | 1+ | Draw a little something, get somebody else's, and turn it into something new |
| Points Poker | 1+ | Hold'em, five-card draw or blackjack, played with points won in the other games. Alone, it's blackjack |

In English, Taglish or Simplified Chinese (简体中文): everyone picks for their own phone, and the host for the TV.

There's also a voting menu with favorites, bets on the game and on each round, power-ups, sabotage, a history of how you do against each other, and horns. Anyone can jump in or
out of a game at any time.

## Run it

Needs [Node.js](https://nodejs.org) 20 or newer.

```sh
git clone https://github.com/shitchell/couchbox && cd couchbox
npm install --omit=dev
node server.js
```

Open the address it prints, plus `/tv`, on the TV. Phones on the same wifi scan the QR code.

### On an Android phone

In [Termux](https://termux.dev), on wifi or sharing a hotspot:

```sh
apt update && apt full-upgrade -y -o Dpkg::Options::=--force-confold   # everything together, or new packages can miss libraries
pkg install -y git
git clone https://github.com/shitchell/couchbox && cd couchbox
bash termux.sh
```

The script installs Node.js if you don't have it. `bash termux.sh dev` runs what's being tried out for the next version, and `bash termux.sh main` goes back. Your rooms stay.

Set Termux's battery use to **Unrestricted** in Android settings, or Android may stop it.

If screens lose the connection, `bash termux.sh diary` says which, when, and whether the phone slept, was busy or changed networks just then. It has names in it, but no
addresses, room codes or keys. Open a second session for it (swipe from the left edge), and Couchbox goes on.

## Play against bots

The host adds them on their phone, under **Settings**: easy, normal or hard, up to a full room. They play every game, go along with your vote,
and make room when more people join. Games with a bot are for practice, so they don't change anybody's points, wins or history.

Or from a computer, with the server running and using the code on the TV:

```sh
npm run bots -- ABCD                  # three bots join
npm run bots -- ABCD --n 5            # or more
npm run bots -- ABCD --skill hard     # or easy
npm run bots -- ABCD --claude haiku   # Claude writes and draws in the word games
```

These leave on Ctrl-C. All bots leave after 10 minutes alone. `--claude` needs the
[Claude Code](https://claude.com/claude-code) command line, logged in; it uses your account, and says how much when it stops.

## Good to know

- Each TV gets its own room and code, so several groups can play at once. Your points, icon and history stay on your phone and come with you.
- To bring them to another phone or browser: tap your name, then **Settings** and **Move my player**. It shows a code to type there.
- Not every game is on the menu at first: **More games**, on top of the host's menu, has those for small children. **Settings**, **Packs** switches groups of games on and off for your room. Those with questions can also be **Lots** or **Only**.
- Children playing, or only grown-ups? The host says so under **Settings**, **Suitable for**. It decides which questions come up and which typed words are hidden. For the phone a small child holds, tap the name and then **Child lock**: hold the lock for 3 seconds and let go to open it.
- On a server with https, phones can install it: **Settings**, **Install Couchbox**. On an iPhone the app starts empty and asks for such a code; on Android you're the same player right away.
- Made for home networks. Read [the notes](docs/NOTES.md#before-putting-it-on-a-public-server) before putting it on the internet.
- Pin Drop uses OpenStreetMap, Wikimedia Commons and a free IP location lookup, which also guesses players' countries for better questions. Everything else works offline.
- Works in TV browsers as old as Chrome 47.
- Your own questions or games: [docs/PACKS.md](docs/PACKS.md).
- How it's put together, tests, and adding a game: [docs/NOTES.md](docs/NOTES.md).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Photos are credited in the game when shown.
