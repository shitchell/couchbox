// For tests: real rooms without a server, sockets or real time. Time stands still until wait().
const { english } = require('./helpers'),
  createRoom = require('../room'),
  parts = require('../games'),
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
    g: () => read('').g,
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
module.exports = { dir, logs, open, parts };
