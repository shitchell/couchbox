// One player on two or three phones, after "Move my player": they go from room to room in any order, sometimes together, and win and
// lose points. Every point counts once, whichever way it gets around. The phones run the real public/keep.js.
const { open, parts } = require('./pretend-room'),
  { assert, ROOT } = require('./helpers'),
  fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const CODES = ['BCDF', 'BCDG', 'BCDH'],
  seed = +process.env.SEED || (Math.random() * 1e9) | 0;
let state = seed;
const random = n => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return Math.floor((state / 2147483648) * n);
};
// Points without playing for them.
parts.menu.vote = (c, p, won) => void (p.bank += won);
const win = n => ({ t: 'vote', game: n });

function phone(stored = {}) {
  const page = vm.createContext({
    store(k, v) {
      if (v === undefined) return k in stored ? stored[k] : null;
      if (v === null) delete stored[k];
      else stored[k] = v;
    },
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/keep.js'), 'utf8'), page);
  const { keep } = page;
  let at = null;
  return {
    keep,
    stored,
    code: () => at && at.code,
    leave() {
      if (at) at.c.leave();
      at = null;
    },
    go(room, code, name = '') {
      this.leave();
      const me = keep.bring(code);
      at = { code, c: room.join(name, me ? { me: { told: null, ...JSON.parse(JSON.stringify(me)) } } : {}) };
      assert(!at.c.error, at.c.error);
      this.hear();
    },
    hear() {
      if (!at) return;
      for (const m of at.c.got.splice(0))
        if (m.t === 'me') {
          keep.me(m.me);
          keep.told(at.code, m.me);
        }
    },
    say: m => at.c.say(m),
    bank: () => keep.me().bank,
  };
}
function world() {
  const rooms = {};
  for (const code of CODES) {
    fs.rmSync(path.join(require('./pretend-room').dir, code + '.json'), { force: true });
    rooms[code] = open(code);
    rooms[code].join('Ann').say({ t: 'menu' });
  }
  return rooms;
}
const copyOf = p => phone({ ...p.stored });

{
  // An iPhone: the app plays at home, and codes on other TVs open in Safari.
  const rooms = world(),
    [home, away] = CODES,
    safari = phone();
  safari.go(rooms[home], home, 'Mom');
  const app = copyOf(safari);
  safari.leave();
  app.go(rooms[home], home);
  app.say(win(1000));
  app.hear();
  safari.go(rooms[away], away);
  safari.say(win(500));
  safari.hear();
  app.go(rooms[away], away);
  assert.equal(app.bank(), 3500);
  app.go(rooms[home], home);
  assert.equal(app.bank(), 3500);
  safari.go(rooms[home], home);
  assert.equal(safari.bank(), 3500, 'points doubled on the way around');
}
for (let game = 0; game < 60; game++) {
  const rooms = world(),
    phones = [phone()];
  phones[0].go(rooms[CODES[0]], CODES[0], 'Mom');
  let total = 2000;
  for (let i = 0; i < 40; i++) {
    const p = phones[random(phones.length)],
      what = random(10);
    if (what < 4) {
      const code = CODES[random(3)];
      p.go(rooms[code], code);
    } else if (what < 5) p.leave();
    else if (what < 6 && phones.length < 3) phones.push(copyOf(p));
    else if (what < 7) {
      const code = CODES[random(3)]; // the server starts again
      phones.filter(x => x.code() === code).forEach(x => x.leave());
      rooms[code] = open(code);
    } else if (p.code()) {
      const n = random(300) - 100;
      p.say(win(n));
      total += n;
      phones.forEach(x => x.hear());
    }
  }
  // Everybody goes everywhere once more, and then they all know everything.
  for (let i = 0; i < 2; i++) for (const p of phones) for (const code of CODES) p.go(rooms[code], code);
  for (const p of phones)
    assert.equal(
      p.bank(),
      total,
      'SEED=' + seed + ' game ' + game + ': ' + phones.map(x => x.bank()) + ', not ' + total
    );
}
console.log('PASS');
