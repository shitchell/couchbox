# Installable web app, and moving a player

Status: built, 2026-12-27. Not tried on a real iPhone yet (see the end).

## Decided

Shaun, 2026-12-26, on an app on an iPhone's home screen starting as a new player:

> 1, but detect if it's an iPhone and only offer the move code on those devices. androids could still get there through the settings menu with an import/export code (tied to the user id and/or private key), but we will outright show a modal to offer it to iPhone users the first time they open a newly installed version of the webapp

("1" was: a short one-time code, shown in the browser and typed in the installed app, brings the player over.)

- **iPhone:** the first time the installed app opens, a sheet offers to bring the player over.
- **Every phone:** Settings has "Move my player", to show a code or to type one. Nothing pops up on Android.

Everything below is Claude's, with Claude's reasons, and open to change.

## What phones do

Read in December 2026. Not from memory, but not tried on a phone either.

| | iPhone and iPad | Android |
|---|---|---|
| Storage of an installed app | Its own, apart from Safari's [1][2]. Each time it's installed it's another one [3] | The browser's: "Chrome uses the current profile to store any data, and it will not be segregated away" [4] |
| Copied when installing | Cookies only, since iOS 17.2: "No other kind of local storage is copied over" [2]. Nothing in the release notes up to Safari 27.3 changes that | Nothing to copy |
| So a new app is | A new player | The same player. **Nobody needs a code.** One is for another phone, or another browser on the same phone |
| What it needs | Since iOS 26 any page opens as an app, with or without a manifest or https [5]. If there's a manifest, it's used | https, a manifest with a name, `start_url`, `display` and icons of 192 and 512 pixels [6]. To offer it on our own button also a service worker with a fetch handler [7] |
| Icons | `apple-touch-icon` goes before the manifest's; "maskable" is ignored [8]. Without see-through parts | Maskable ones are cut to any shape; a circle of 80% of the width always stays [9] |
| Links and QR codes | Open in Safari, never in the app [8]. Opening links in web apps was only added on Macs [10] | Links to our site open in the app [4]. Whether every camera app goes along isn't documented |
| When storage is deleted | Safari deletes what a page has stored after 7 days (of using Safari) without a visit. An installed app is exempt [1] | When the browser needs space, or its user clears it. That empties the app too [4] |
| Room for a service worker | As much as in the browser, up to 60% of the disk [11]. We use about 100 KB | Plenty |

Two things follow for iPhones:

- **An iPhone with the app has two players' worth of storage,** and TV codes that are scanned always open in Safari. So the same player in both is what you want, and points must survive that (below).
- **Safari can forget a player who doesn't play for a week or more.** The app doesn't. That's a reason to install it, and one more for accounts.

Cookies are copied to the app, so a cookie with the key could bring a player over without a code. Not built: it was decided to use a code, the key would travel with every request, and Safari ends cookies that a page sets after 7 days too.
A cookie that the server sets on request wouldn't have that problem. Worth another look if the code turns out to be too much for people.

1. <https://webkit.org/tracking-prevention/> ("Home Screen Web Application Domain Exempt From ITP", "7-Day Cap")
2. <https://webkit.org/blog/14787/webkit-features-in-safari-17-2/> ("Login cookies"), and the [Safari 17.2 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-17_2-release-notes)
3. <https://web.dev/learn/pwa/installation>
4. <https://web.dev/articles/webapks>
5. <https://webkit.org/blog/17333/webkit-features-in-safari-26-0/>
6. <https://web.dev/articles/install-criteria>
7. <https://developer.chrome.com/blog/update-install-criteria>
8. <https://firt.dev/notes/pwa-ios/> (not Apple's, but the most complete list there is)
9. <https://web.dev/articles/maskable-icon>
10. [Safari 18.0 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-18-release-notes): "Added support for opening links directly in web apps on macOS"
11. <https://webkit.org/blog/14403/updates-to-storage-policy/>

## Installing

- **Only over https (or on localhost).** On plain http the page takes its manifest out again, so at home nothing changes.
- **It opens at `/`,** which goes back into the last room, as the browser does. "This screen is the TV" isn't on the app's join page: there's no way back from the TV page there.
- **`standalone`, not `fullscreen`:** the time and battery stay in view. On Android, Full screen is still in the settings.
- **The settings mention it** where the browser says it can be done, or explain the steps on an iPhone. We catch the browser's own question so it can't come up in a game.

**The service worker keeps no copy of the game.** The first idea was to keep all pages, and use them only without an answer from the network. But they can't do anything without the server, and an old page that starts from the copy and then reaches a
newer server is exactly what the pages reload themselves to avoid. So it keeps one page that says the server can't be reached, tries again every few seconds, and goes back in by itself. The network is always asked first, for up
to 15 seconds. It also shows up when a proxy answers for us (502 to 504). Sockets, maps, photos, scripts and the TV's page don't go through it.

**An update** reaches phones as before. The server puts its version at the top of `sw.js`, so browsers also see a new service worker and fetch the offline page again.

**Getting rid of it:** `"webapp": false` in `config.json`. Then `/sw.js` is `public/sw-off.js`, which deletes what was kept and removes itself the next time a phone comes by. Just deleting `sw.js` wouldn't do: browsers may keep the old one then.

## Moving a player

- **What moves:** the id, the private key, name, icon, color, points, wins, history, hearts, settings, the questions seen, and which room they're in. Not what's only about the phone: the TV on top.
- **The code is a ticket, not the key itself.** The server keeps what moves under the code, for one use and 10 minutes, in memory only. It's in no file and not in the log. A restart forgets it, and the message for a code that doesn't work says that nothing is lost.
- **It goes through the socket, in parts,** because a long history is more than one message. Not as an upload: nginx writes large ones to disk on the way. At most 2.5 MB; if it's more, the oldest games stay behind.
- **It's used as soon as somebody types it,** also if the connection drops halfway. Otherwise two phones could get it.
- **The first phone hears that it was used.** That's also how you'd notice if it wasn't you.
- **Also on the join page:** a small "Move my player". Otherwise somebody would first have to join as a new player to get to the settings, and then replace that one.
- **A phone that already has a player** asks first, with both names. It asks once the code has arrived, because only then it knows who's coming.
- **The sheet on an iPhone** stays until it's answered, as the iPhone may close the app while you're in Safari for the code. "Start fresh" is the same size as the other button. It also comes up at home on http: since iOS 26 every page can be an app there.
- **`navigator.standalone`** only exists on iPhones and iPads, and is true in an installed app. That also catches an iPad that says it's a Mac.

### Can somebody guess a code?

16 letters (no vowels, and none that look alike), 9 of them: 16⁹, about 69 billion codes. Wrong tries are limited to 10 per network and 200 by all strangers together, per 10 minutes, and the right code gets no answer either after that.

| Somebody who | Finds one with a chance of |
|---|---|
| uses up all 200 tries, from at least 20 networks, while one code waits its 10 minutes | 1 in 340 million |
| does that from one network, with its 10 tries | 1 in 6.9 billion |
| does that all year, and there's one code a day | 1 in 940,000, per year |
| does that all year, and there's always one waiting | 1 in 6,500, per year |
| does that all year, and there are always 100 waiting, the most there can be | 1 in 65, per year |

The key itself has 96 bits, so nothing short enough to type is as safe as that. The rows that matter are the first ones, and there it's far more likely that somebody looks over your shoulder. One more letter would make each of these 16 times less likely (`LENGTH` in `moves.js`, and
the texts and the check in `play-move.js`).

The price of the limit for everybody together: somebody with 20 networks can keep others from typing codes, for as long as they keep it up. It was 50 tries at first, which took only five. People on the server's own network aren't counted in it.
Nothing else stops working, and nothing is lost.

### Made-up players

Anybody can make something up and hand out its code: "type this for a million points". An independent review found no way to get at somebody else's player, but several things that would have broken the page of whoever types such a code, for good. So the server
makes everything again from only what belongs in it (`clean` in `moves.js`), with the same checks as a room, and within sizes that fit in the message that brings a phone into a room. The phone puts everything back if there's no room to keep it all.

What's left: whoever made a code still has that player too. Somebody who types a stranger's code shares a player with that stranger.

### One player on two phones

After moving, both phones are the same player: same points, same history from then on in rooms where both come. In one room they're one player, and can both be used.

**Points doubled at first.** Each phone brought its whole bank to a room, which compared it with what it had last told *that* phone. With two phones the same points can come in twice: win 500 in Safari at a friend's place, play there with the app too, go home
with both, and home counted the 500 from each. So now a player's points say which room added what (`ledger.js`), and each line counts once, whoever brings it. A phone without one, from before, still goes by the old rule. `test/two-phones.js` plays that story and many random ones.

What can still differ: wins are taken from whichever copy is newer, and a finished game reaches a phone only when it's in that room, or takes the other's history with a new code.

## Not tested on a real phone

Chromium says it can be installed, and plays a pretend iPhone in the tests. What only a real one can show: installing itself and the icon, that the app starts empty and the sheet comes up, going to Safari and back while typing the code, pasting it, and what's
around the camera and the swipe bar.
