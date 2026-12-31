// Views are plain objects; public/tv.js and public/play.js draw whichever fields are present.
const { who, namesOf, rows, num, skipping } = require('./lib');
const menu = require('./menu'),
  bets = require('./bets'),
  shop = require('./shop'),
  points = require('./points'),
  say = require('./say'),
  people = require('./people'),
  splash = require('./splash'),
  look = require('./look'),
  bots = require('./bots'),
  { mine } = require('./settings'),
  options = require('./options'),
  packs = require('./packs'),
  short = c => c.url.replace(/^https?:\/\//, ''),
  // Why a game ended early.
  tooFew = ({ g }) =>
    g.few > 1
      ? say('It needs {n} players, so it ended here', { n: g.few })
      : say('Nobody is left to play, so it ended here'),
  held = ({ g }) => (g.held ? { note: say('Waiting for players to come back…') } : {}), // the next round, that is
  bar = c => ({ url: short(c), code: c.S.code }); // the strip along the bottom of the TV
// broken: this game's own tv() or phone() just failed. So nothing of the game's is asked here, and the host's buttons still work.
const WRONG = say('Something went wrong');
exports.tv = (c, broken) => {
  if (broken) return { title: WRONG, note: say('If it stays like this, the host can end the game'), foot: bar(c) };
  const v = board(c);
  if (!['game', 'final'].includes(c.S.screen)) return v;
  const { bets: n, chips } = bets.tv(c),
    scripts = c.S.screen === 'game' ? packs.scripts(c.S.gameId, 'tv') : undefined; // from the rules on, so there's time to load them
  return { ...v, bets: n, chips: v.chips || (chips.length ? chips : null), scripts };
};
// How far down the level is: when it goes down, the TV forgets its pictures of games (public/tv-shots.js).
const TAME = { 'NC-17': 0, R: 1, 'PG-13': 2, PG: 3, G: 4 };
const board = c => {
  if (c.S.screen === 'lobby')
    return {
      lobby: true,
      code: c.S.code,
      url: short(c),
      qr: c.qr,
      chips: c.around.map(p => ({ ...who(p), done: c.isOn(p), off: !c.isOn(p) })),
      note: c.around.length
        ? c.host
          ? say('{name} starts when everyone’s in', { name: c.host.name })
          : ''
        : say('Waiting for players…'),
    };
  if (c.S.screen === 'menu')
    return {
      kicker: say('Pick a game!'),
      ...menu.tv(c),
      chips: c.around.map(p => ({ ...who(p), points: num(p.bank), done: c.isOn(p), off: !c.isOn(p) })),
      qr: c.qr,
      foot: bar(c),
    };
  if (c.S.screen === 'final') {
    const r = rows(c),
      w = r.filter(x => x.score === r[0].score),
      names = namesOf(w),
      { name: played, nobodyWon } = c.game,
      nobody = r[0].score <= 0 && nobodyWon(c); // against the dealer everybody can lose
    return {
      kicker: played,
      title: c.g.few
        ? say('Not enough players')
        : nobody || (w.length > 1 ? say('{names} tie!', { names }) : say('{name} wins!', { name: names })),
      rows: r.map(x => {
        const p = c.players.find(q => q.color === x.color);
        return {
          ...x,
          wins: 0,
          tag: p.bot
            ? say('bot')
            : say.join(
                '  ·  ',
                x.wins > 1 ? say('{n} wins', { n: x.wins }) : x.wins ? say('1 win') : '',
                say('bank {n}', { n: num(p.bank) })
              ),
          score: c.game.ownBank ? (x.score > 0 ? '+' : '') + num(x.score) : x.score,
        };
      }),
      party: !c.g.few,
      look: look.clean(c.S.gameId, c.game.look),
      lines: [
        ...(c.g.few ? [tooFew(c)] : []),
        ...(c.g.few && !c.g.practice && !c.game.ownBank
          ? [say('Nobody wins this one, but you all keep your points')]
          : []),
        ...(c.g.practice
          ? [
              c.g.draft
                ? say('A brand-new game, just for fun: nobody’s points changed')
                : say('Just practice: bots played, so points weren’t kept'),
            ]
          : []),
        ...(Array.isArray(c.S.results) ? c.S.results : []),
      ],
      qr: c.qr,
      foot: bar(c),
    };
  }
  const g = c.game;
  if (c.g.phase === 'intro') {
    const betting = bets.isOpen(c) ? say('Who’s going to win? Tap the points on your phone to bet') : null;
    return { ...splash.tv(c, c.S.gameId, g, betting), tame: TAME[c.settings.level], foot: bar(c) };
  }
  const v = g.tv(c);
  return {
    ...v,
    ...(c.g.phase === 'setup' ? { qr: c.qr } : {}), // the game hasn't begun, so whoever comes now is in time
    ...held(c),
    look: look.clean(c.S.gameId, v.look ? { ...g.look, ...v.look } : g.look), // its own, and what's different right now
    tame: TAME[c.settings.level],
    snap: c.settings.snaps && !c.S.pausedAt ? c.S.gameId : c.settings.snaps ? undefined : false, // pictures of it: public/tv-shots.js
    foot: bar(c),
  };
};
// For a phone with the child lock on: when there's nothing on it for somebody who can't read or type, there's a big button that makes the TV
// do something silly. Whatever isn't in this list is a control, so new ones are never taken away.
const WORDS = ['me', 'score', 'ctl', 'kick', 'title', 'note', 'news', 'drawing', 'show', 'input', 'favs', 'buttons'];
const forLittle = (c, p, v) => {
  const there = x => x && (!Array.isArray(x) || x.length > 0),
    words = [...WORDS, ...(c.S.screen === 'game' ? c.game.onlyToSee(c, p, v) : [])],
    own = (v.buttons || []).some(b => b.send && b.send.t === 'act'); // the game's, not the room's
  if (own || Object.keys(v).some(k => there(v[k]) && !words.includes(k))) return v;
  return { me: v.me, score: v.score, ctl: v.ctl, title: say('Tap it!'), silly: true };
};
exports.phone = (c, p, broken) => {
  const all = view(c, p, broken),
    v = p.little && !broken ? forLittle(c, p, all) : all,
    isHost = c.host === p,
    play = c.S.screen === 'game';
  const playing = play && c.g.ids.includes(p.id) && !p.sit;
  // For the menu under your name (public/play-menu.js), which adds what the phone does by itself.
  v.you = {
    from: people.where(p),
    sit: {
      label: playing ? say('Leave game') : play ? say('Jump in') : p.sit ? say('Jump back in') : say('Sit out'),
      send: { t: 'sit' },
      confirm: playing
        ? {
            title: say('Leave this game?'),
            note: say('You can still watch, and jump back in.'),
            yes: say('Leave'),
          }
        : null,
    },
  };
  const room = isHost ? options.settings(c) : null;
  v.settings = {
    mine: mine(c, p),
    room: room ? room.forms : null,
    sections: room ? room.sections : null, // of what's in room
    people: isHost ? people.list(c) : null,
    bots: isHost ? bots.show(c) : null,
  };
  if (play && !broken) v.page = (look.clean(c.S.gameId, c.game.look) || {}).phone;
  if (play && !broken) v.scripts = packs.scripts(c.S.gameId, 'play');
  if (play && !broken && c.g.phase !== 'intro' && !c.S.pausedAt) v.shop = shop.list(c, p);
  v.colors = c.colors.map(color => ({ color, taken: c.all.some(x => x !== p && x.color === color) }));
  v.horn = c.settings.horns;
  v.bet = play && !broken ? bets.phone(c, p) : null;
  v.news = broken ? null : play || c.S.screen === 'final' ? bets.news(c, p) : null;
  return v;
};
const endNote = (c, broken) => {
  const own = !broken && c.game.endNote(c);
  if (own) return own;
  return c.practice
    ? say('Bets that aren’t decided yet are returned.')
    : say('Everybody keeps the points they have. Bets that aren’t decided yet are returned.');
};
const view = (c, p, broken) => {
  // score: the points in the bar. Always everything this player can use, also during a game: the score in it is on the TV.
  const base = { me: who(p), score: num(broken ? p.bank : points.usable(c, p)) },
    isHost = c.host === p;
  const kick = isHost ? c.around.filter(x => x !== p).map(x => ({ label: x.name, id: x.id })) : [];
  if (broken && c.S.screen !== 'game')
    return {
      ...base,
      title: WRONG,
      buttons: isHost ? [{ label: say('Back to menu'), send: { t: 'menu' } }] : [],
    };
  if (c.S.screen === 'menu')
    return {
      ...base,
      ...(p.sit
        ? {
            title: say('You’re sitting out'),
            note: say('You can still bet, honk and heckle.'),
            buttons: [{ label: say('Jump back in'), send: { t: 'sit' } }],
          }
        : menu.phone(c, p)),
      kick,
      ctl: isHost ? [{ label: say('Skip ahead'), send: { t: 'go' }, off: !menu.waiting(c) }] : [],
    };
  if (c.S.screen === 'lobby')
    return {
      ...base,
      title: say('You’re in!'),
      note: isHost
        ? say('Tap below once everyone has joined.')
        : c.host
          ? say('Waiting for {name} to start', { name: c.host.name })
          : say('Waiting for the host to start'),
      buttons: [
        ...(isHost ? [{ label: say('Choose a game'), send: { t: 'menu' } }] : []),
        { label: say('Change my name, icon or color'), open: 'profile', quiet: true },
        { label: say('Where I’m from'), sub: people.where(p), open: 'from', quiet: true },
      ],
      kick,
    };
  if (c.S.screen === 'final')
    return {
      ...base,
      title: c.g.few ? say('Not enough players') : say('Good game!'),
      note: c.g.few
        ? tooFew(c)
        : isHost
          ? ''
          : c.host
            ? say('Waiting for {name}', { name: c.host.name })
            : say('Waiting for the host'),
      buttons: isHost
        ? [
            { label: say('Back to menu'), send: { t: 'menu' } },
            packs.isOn(c, c.S.gameId) && {
              label: say('Play {game} again', { game: c.game.name }),
              send: { t: 'start', game: c.S.gameId },
            },
          ].filter(Boolean)
        : [],
      kick,
    };
  const ctl = isHost
    ? [
        { label: c.S.pausedAt ? say('Resume') : say('Pause'), send: { t: 'pause' } },
        { label: say('Skip ahead'), send: { t: 'skip', of: skipping(c) }, off: !!c.S.pausedAt },
        {
          label: say('End game'),
          send: { t: 'menu' },
          confirm: { title: say('End this game?'), note: endNote(c, broken), yes: say('End game') },
        },
      ]
    : [];
  if (broken)
    return { ...base, title: WRONG, note: isHost ? say('If it stays like this, end the game below.') : '', ctl };
  const jumpIn = { label: say('Jump in'), send: { t: 'sit' } };
  if (c.g.waiting.includes(p.id))
    return { ...base, title: say('Almost there!'), note: say('You’re in as soon as this part is over.'), ctl };
  if (!c.g.ids.includes(p.id))
    return {
      ...base,
      title: say('There’s a game on!'),
      note: say('Jump in with 0 points, or just watch.'),
      buttons: [jumpIn],
      ctl,
    };
  if (p.sit)
    return {
      ...base,
      title: say('You’re watching'),
      note: say('The game goes on without you.'),
      buttons: [jumpIn],
      ctl,
    };
  const g = c.game;
  return {
    ...base,
    ...(c.g.phase === 'intro'
      ? {
          title: g.name,
          note: say.join(
            ' ',
            bets.phone(c, p)
              ? say('Read the rules on the TV. Tap your points to bet on who wins.')
              : say('Read the rules on the TV.'),
            // or people think the rest is gone
            points.onlyGame(c) ? say('Only points from this game can be used now. The rest are safe in your bank.') : ''
          ),
        }
      : { ...g.phone(c, p), ...held(c) }),
    ctl: c.g.phase === 'intro' || p.little ? ctl : [...ctl, ...g.ctl(c, p).map(b => ({ ...b, own: true }))],
  };
};
