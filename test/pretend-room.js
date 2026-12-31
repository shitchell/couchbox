// For tests: real rooms without a server, sockets or real time. Time stands still until wait().
const { english, MAP_DIR } = require('./helpers'),
  createRoom = require('../room'),
  parts = require('../games'),
  play = require('../bots/random'),
  assert = require('assert'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-pretend-')),
  logs = [];
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const told = {}; // room code + player id -> what that room told their phone, as in public/keep.js
let clock = Date.now();
Date.now = () => clock;

// state() is what it saved. options: anything else createRoom takes, such as geo.
function open(code, options = {}) {
  const file = kind => path.join(dir, code + kind + '.json'),
    room = createRoom({
      code,
      file: file(''),
      gamesFile: file('.games'),
      seenFile: file('.seen'),
      parts,
      address: () => ({ url: 'http://x', qr: '' }),
      geo: { open: () => ({}) },
      log: (...a) => logs.push(a.join(' ')),
      release() {},
      ...options,
    }),
    read = kind => JSON.parse(fs.readFileSync(file(kind), 'utf8'));
  // A screen: c.view, c.me (what a phone is told to keep), c.error, and everything that arrived in c.got.
  function screen(ws) {
    const c = { got: [], say: m => room.message(ws, m), act: a => c.say({ t: 'act', a }) };
    c.leave = () => room.disconnect(ws);
    c.ws = Object.assign(ws, {
      readyState: 1,
      send(data) {
        const m = JSON.parse(data);
        c.got.push(m);
        if (m.t === 'view') c.view = m.v;
        if (m.t === 'me') {
          c.me = m.me;
          told[code + m.me.id] = { rev: m.me.rev, bank: m.me.bank };
        }
        if (m.t === 'err') c.error = m.m;
      },
    });
    return c;
  }
  const r = {
    state: () => read(''),
    settings: () => parts.options.decide({ S: read('') }).room, // what they are, as the state only has what was chosen
    g: () => read('').g,
    // Then open() it again: that's a restart. The file is as old as it would be: a room goes by that.
    save(S) {
      fs.writeFileSync(file(''), JSON.stringify(S));
      fs.utimesSync(file(''), clock / 1000, clock / 1000);
    },
    games: () => (fs.existsSync(file('.games')) ? read('.games') : []),
    p: name => read('').players.find(p => p.name === name),
    wait(ms = 200) {
      clock += ms;
      room.tick();
    },
    frame: seconds => room.frame(seconds),
    room,
    // net: the network it's on
    join(name, { net, ...more } = {}) {
      if (more.me) more.me = { told: told[code + more.me.id], ...more.me };
      const c = screen({ net });
      c.error = english(room.join(c.ws, { name, ...more }));
      if (!c.error) room.connect(c.ws);
      return c;
    },
    bot: (name, more) => r.join(name, { bot: true, ...more }),
    tv(net) {
      const c = screen({ tv: true, net });
      room.connect(c.ws);
      return c;
    },
    skipTo(host, done) {
      for (let i = 0; !done(r.state()); i++) {
        assert(i < 400, 'never got there: ' + r.state().screen + ' ' + (r.g() || {}).phase);
        const { phase } = r.g();
        if (phase === 'setup') host.act({ go: 1 });
        host.say({ t: 'skip' });
        r.wait();
      }
    },
  };
  return r;
}

// For open(): a small made-up town, so Pin Drop needs no map.
const AREA = {
    id: 'x',
    area: 'x',
    unit: 1,
    miles: 4,
    streets: Array.from({ length: 30 }, (_, i) => ({ name: 'S' + i, cls: 1, lines: [[i * 100, 0, i * 100, 500]] })),
    pois: [],
    photos: [],
  },
  TOWN = { open: () => ({ data: AREA, picks: 1, state: 'ready', fresh: () => true, guessNow() {} }) };

// Plays every game to the end, with a TV and four people who answer most things. What each screen shows is for whoever calls this to
// collect: from parts.screens, or with watch(game, crowd), called after every step.
const WORDY = ' says something long enough to need two lines';
function playAll(names, watch = () => {}) {
  process.env.GEO_DIR = process.env.GEO_DIR || MAP_DIR;
  const maps = require('../geo'), // only now: it looks at GEO_DIR as it starts
    key = maps.latest(),
    // The real map, for its real names. All these games take hours of pretend time, in which it mustn't get too old: Pin Drop would
    // wait for a new one, and show nothing.
    town = key ? { open: () => Object.assign(maps.open({ key }), { fresh: () => true }) } : TOWN;
  let n = 0;
  for (const [i, game] of Object.keys(parts.games).entries()) {
    const last = 'FGHJKLMNPQRSTVWXYZABCDE'; // two of them, so there are plenty: rooms with the same code would be one room
    assert(i < last.length ** 2, 'no code left for ' + game);
    const r = open('BC' + last[Math.floor(i / last.length)] + last[i % last.length], {
      geo: town,
      speed: 1,
    });
    r.tv();
    const crowd = names.map(name => r.join(name)),
      [host] = crowd;
    r.wait();
    host.say({ t: 'menu' });
    r.wait();
    crowd[1].say({ t: 'vote', game });
    r.wait();
    host.say({ t: 'start', game });
    for (let i = 0; r.state().screen === 'game'; i++) {
      assert(i < 6000, game + ' never ends');
      const { phase } = r.g();
      if (phase === 'setup' && i > 3) host.act({ go: 1 });
      else if (i % 5 === 0)
        for (const c of crowd) {
          if (Math.random() < 0.2) continue; // so waiting and running out of time come up too
          const { input, ...v } = c.view,
            one = { v, name: c.me.name, send: c.say };
          if (input) c.act({ key: input.key, text: (n++ + ' ' + c.me.name + WORDY).slice(0, input.max) });
          play.bar(one);
          play.answers(one);
          play.thumbs(one);
        }
      r.frame(0.1);
      r.wait(i % 40 === 39 ? 30000 : 1000);
      watch(game, crowd);
    }
    r.wait();
    for (const c of crowd) c.leave();
    const failed = logs.filter(l => l.startsWith('!!'));
    assert(!failed.length, failed[0]);
  }
}
module.exports = { TOWN, dir, logs, open, parts, playAll };
