// Usage: [KIND=blackjack] node test/pretend.js <game>. Plays it with the TV and the phones in a pretend language that puts brackets around
// everything that would have been translated. Letters outside them are text somebody forgot, unless they're names, places or
// what people typed. A bot plays along, and never sees a bracket. ("node test/say.js" checks the translations themselves.)
const { assert, MAP_DIR, run, startServer, TOWN, until } = require('./helpers'),
  connect = require('../bots/client'),
  play = require('../bots/random'),
  fs = require('fs'),
  path = require('path');
const { games, packs } = require('../games'),
  say = require('../games/say'),
  id = process.argv[2],
  SPEED = 15;
assert(Object.hasOwn(Object(games), id), 'usage: node test/pretend.js ' + Object.keys(games).join('|'));

// Parts of what's sent that nobody reads: ids, colors, pictures, what a button sends back, and playing cards.
const HIDDEN = new Set(
  (
    't id uid icon color colors key code url qr lang v set photo drawing send open game items me token wave kind shot scripts arena ' +
    'cards board mine weapon snd q hole picture demo order svg shape sound field kinds back body k gameId game do pic thumb look snap page type of on section'
  ).split(' ')
);
const names = ['Qann', 'Qbob', 'Qcy', 'Qbot'],
  PLAIN = [
    /Q(ann|bob|cy|bot) says \d+/gi, // typed
    new RegExp(names.join('|'), 'gi'),
    ...[...Object.values(games).map(g => g.name), ...packs.names()].map(n => new RegExp('\\b' + n + '\\b', 'g')),
    new RegExp(Object.values(say.LANGUAGES).join('|'), 'g'), // each called the same in all of them
    /\b\d[\d.,]* ?(mi|km|ft|m)\b/g,
    /, [^⟦⟧]*Wikimedia Commons/g, // a photo's license
    /\b(localhost|\d+\.\d+\.\d+\.\d+)(:\d+)?|\b[A-Z]{4}$/g, // the address and the room's code
  ];
// Pin Drop: whatever is on the map is called what it's called.
const places = fs
  .readdirSync(MAP_DIR)
  .filter(f => /^area-/.test(f))
  .flatMap(f => {
    const a = JSON.parse(fs.readFileSync(path.join(MAP_DIR, f), 'utf8'));
    return [a.name, ...[...a.streets, ...a.pois].map(x => x.name), ...a.photos.flatMap(x => [x.title, x.credit])];
  })
  .filter(Boolean)
  .sort((a, b) => b.length - a.length);
function leftovers(text) {
  let s = text;
  for (let before; before !== s;) s = (before = s).replace(/⟦[^⟦⟧]*⟧/g, ' ');
  for (const re of PLAIN) s = s.replace(re, ' ');
  if (id === 'pin') for (const p of places) if (s.includes(p)) s = s.split(p).join(' ');
  return /\p{L}{2,}/u.test(s) ? s.trim() : '';
}
// Every text in a message, with where it was.
function texts(v, at = '') {
  if (typeof v === 'string') return [[at, v]];
  if (!v || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, x]) => (HIDDEN.has(k) ? [] : texts(x, Array.isArray(v) ? at : at + '.' + k)));
}

run(async cleanup => {
  const server = await startServer({ SPEED, PRETEND: '1' });
  cleanup.push(server.stop);
  const problems = {},
    seen = { marked: 0, bot: 0 };
  function client(o, english) {
    const c = connect({
      ...o,
      url: 'http://127.0.0.1:' + server.port,
      on: {
        joined: () => english || c.send({ t: 'prefer', id: 'lang', value: 'tl' }),
        message(m) {
          if (['me', 'played', 'seen'].includes(m.t)) return; // what the phone keeps
          const { v, m: popUp, f, lang } = m;
          if (m.t === 'view' && !english && lang !== 'tl') return; // before it has chosen
          for (const [at, text] of texts({ v: undefined, view: v, popUp, f })) {
            if (at.startsWith('.f.e') && /^[a-z]+[A-Z][a-z]+$/.test(text)) continue; // a sound, such as slideDown
            if (english) {
              seen.bot++;
              if (/[⟦⟧]/.test(text)) problems[at + ' for a bot: ' + text] = 1;
            } else {
              if (/⟦/.test(text)) seen.marked++;
              const left = at.startsWith('.f.') && !/[A-Z]?[a-z]{2} |[A-Z][a-z]{2}/.test(text) ? '' : leftovers(text); // packed positions
              if (left) problems[(o.tv ? 'TV' : 'phone') + at + ': "' + left + '" in "' + text + '"'] = 1;
            }
          }
        },
        view(m) {
          if (o.tv) return;
          if (m.v.locate) c.send(TOWN);
          play(c, SPEED);
        },
      },
    });
    return c;
  }
  const tv = client({ tv: true });
  await until(() => tv.v && tv.v.qr, 'the lobby');
  const { code } = tv.v,
    people = names.slice(0, 3).map(name => client({ name, code }));
  await until(() => people.every(p => p.me), 'everybody');
  client({ name: names[3], code, bot: true }, true);
  client({ tv: true, bot: true, code }, true);
  await until(() => server.state().players.length === 4, 'the bot');
  const host = people.find(p => p.v.settings.room);
  host.send({ t: 'geo', q: '' }); // an error
  host.send({ t: 'menu' });
  await until(() => tv.v.menu, 'the menu');
  host.send({ t: 'vote', game: id });
  await until(() => server.state().screen === 'menu', 'votes');
  host.send({ t: 'start', game: id });
  await until(() => server.state().screen === 'game', 'the game');
  if (process.env.KIND) {
    host.send({ t: 'act', a: { set: 'kind', v: process.env.KIND } }); // of Points Poker
    await until(() => server.state().g.opt.kind === process.env.KIND, 'the kind');
  }
  await until(() => server.state().screen === 'final', 'the end', 90000);
  await until(() => tv.v.party, 'the results');
  assert(seen.marked > 50 && seen.bot > 50, 'too little to look at: ' + JSON.stringify(seen));
  assert(!server.log().includes('!!'), server.log());
  const list = Object.keys(problems);
  assert(!list.length, list.length + ' texts nobody can translate:\n' + list.slice(0, 60).join('\n'));
}, 110);
