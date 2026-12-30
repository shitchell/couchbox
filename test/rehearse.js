// Usage: node test/rehearse.js GAME [how many players, 7] [small] [quiet]. A game as a party plays it, as text: what the TV and two phones say (the first
// in English, the second in Taglish), and when. Made-up players take as long as people do. One drops out and comes back, one joins halfway,
// and the TV reloads. small: it's suitable for small children, and the last player is one, with the child lock on. At the end: how long each
// part took, how long anybody had nothing to do, and what went wrong. quiet: only that. For reading, not a test that passes or fails.
const [, , game, n = 7, ...more] = process.argv,
  small = more.includes('small'),
  quiet = more.includes('quiet');
const { TOWN, logs, open, parts } = require('./pretend-room'),
  play = require('../bots/random');
if (!parts.games[game]) throw Error('usage: node test/rehearse.js ' + Object.keys(parts.games).join('|'));
const NAMES = 'Ana,Ben,Carla,Dan,Eli,Fay,Gio,Hana,Ivan,Joy,Kim,Leo'.split(','),
  CONTROLS = 'input draw options pictures map sling paper stick swipe tap poker silly'.split(' '),
  // What isn't words, or is on every page
  SKIP =
    'look foot color icon id svg qr url key ctl kick you settings shop colors horn me score page tame snap k t a send drawing sheet ink art from who data body back kinds demo thumb pic field maze war snake farm map paper photo img'.split(
      ' '
    );
const r = open('BCDF', { geo: TOWN, speed: 1 }),
  start = Date.now(),
  at = () => {
    const s = Math.round((Date.now() - start) / 1000);
    return String(Math.floor(s / 60)).padStart(2) + ':' + String(s % 60).padStart(2, '0');
  };
let tv = r.tv();
const crowd = NAMES.slice(0, Math.max(1, Math.min(11, +n))).map((name, i) =>
    r.join(name, i ? { lang: 'tl', region: 'PH' } : { lang: 'en' })
  ),
  [host] = crowd;
if (small) {
  host.say({ t: 'set', id: 'level', value: 'G' });
  crowd.at(-1).say({ t: 'little', on: true });
}
function words(v, key = '') {
  if (v == null || typeof v === 'boolean' || SKIP.includes(key)) return [];
  if (typeof v === 'string' || typeof v === 'number') return /^#|^<|^data:/.test(v) || v === '' ? [] : [String(v)];
  if (Array.isArray(v)) return v.flatMap(x => { const w = words(x); return w.length ? [w.join(' ')] : []; }); // prettier-ignore
  return Object.entries(v).flatMap(([k, x]) => { const w = words(x, k); return w.length ? [(CONTROLS.includes(k) ? '<' + k + '> ' : '') + w.join(' / ')] : []; }); // prettier-ignore
}
const shown = {};
function tell(who, v) {
  if (quiet || !v) return;
  const controls = CONTROLS.filter(k => v[k] && !(Array.isArray(v[k]) && !v[k].length)),
    text = words(v).join(' | ') + (who === 'TV' ? '' : '  [' + controls.join(' ') + ']');
  if (shown[who] === text) return;
  shown[who] = text;
  console.log(at() + ' ' + who.padEnd(4) + ' ' + text.slice(0, 900));
}
const note = text => console.log(at() + ' ---- ' + text);
const busy = v => CONTROLS.some(k => v[k] && !(Array.isArray(v[k]) && !v[k].length) && (k !== 'poker' || v.poker.turn || v.poker.draw || v.poker.stake)) || (v.buttons || []).some(b => b.send && b.send.t === 'act'); // prettier-ignore
const rnd = (a, b) => a + Math.random() * (b - a);

const people = new Map(),
  took = {},
  idle = {};
// What this player does with what's on the phone: once, after as long as it takes a person.
function person(c, i) {
  const v = c.view,
    p = people.get(c) || {};
  people.set(c, p);
  if (!v || c.gone) return;
  if (v.stick && Date.now() > (p.turnAt || 0)) {
    const a = Math.random() * 6.28;
    c.say({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
    p.turnAt = Date.now() + rnd(300, 1300);
  }
  if (v.swipe && Date.now() > (p.turnAt || 0)) {
    c.say({
      t: 'j',
      ...[
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ][Math.floor(rnd(0, 4))],
    });
    p.turnAt = Date.now() + rnd(400, 1500);
  }
  if (v.tap && Date.now() > (p.tapAt || 0)) {
    c.say({ t: 'j', tap: 1, k: v.tap.key, ms: Math.round(rnd(280, 700)) });
    p.tapAt = Date.now() + rnd(500, 2500);
  }
  const { stick, swipe, tap, shop, bet, ...todo } = v,
    what = JSON.stringify([todo.input && todo.input.key, todo.draw && todo.draw.key, todo.options, todo.pictures && todo.pictures.k, todo.map && todo.map.n, todo.sling && todo.sling.k, todo.poker && [todo.poker.turn, todo.poker.draw, todo.poker.stake && todo.poker.stake.k], todo.sheet && [todo.sheet.k, todo.sheet.do, todo.sheet.turn, todo.sheet.shot, todo.sheet.left], (todo.buttons || []).map(b => b.send)]); // prettier-ignore
  if (what !== p.what) {
    p.what = what;
    p.when = Date.now() + 1000 * (v.input ? rnd(10, 35) : v.draw ? rnd(25, 70) : v.paper ? rnd(2, 7) : rnd(2.5, 11)) * (i % 4 === 3 ? 1.4 : 1); // prettier-ignore
  }
  if (p.when && Date.now() >= p.when) {
    p.when = v.paper ? Date.now() + rnd(2000, 5000) : v.pictures ? Date.now() + rnd(1500, 5000) : 0;
    play({ v: todo, name: c.me.name, send: c.say });
  }
}
if (!quiet) tell('TV', tv.view);
host.say({ t: 'menu' });
r.wait();
host.say({ t: 'start', game });
const [, second] = crowd,
  dropper = crowd[Math.min(2, crowd.length - 1)],
  steps = [];
let phase,
  since = Date.now(),
  rounds = 0,
  dropped = 0;
for (let i = 0; r.state().screen === 'game'; i++) {
  if (i > 60 * 60 * 5) {
    note('STILL NOT OVER after an hour');
    break;
  }
  const g = r.g();
  if (g.phase !== phase) {
    if (phase) steps.push([phase, (Date.now() - since) / 1000]);
    phase = g.phase;
    since = Date.now();
    if (!quiet) note('phase ' + phase);
    if (phase !== 'setup' && phase !== 'intro') rounds++;
    if (rounds === 4 && dropped === 0) {
      note(dropper.me.name + '’s phone drops out');
      dropper.leave();
      dropper.gone = Date.now();
      dropped = 1;
    }
    if (rounds === 7) {
      note('the TV reloads');
      tv.leave();
      tv = r.tv();
      delete shown.TV;
    }
    if (rounds === 8 && crowd.length < 12) {
      note('Late joins');
      const late = r.join('Late', { lang: 'tl' });
      if (late.error) note('LATE CAN’T JOIN: ' + late.error);
      else {
        r.wait();
        tell('Late', late.view);
        late.say({ t: 'sit' });
        late.late = true;
        crowd.push(late);
      }
    }
  }
  if (dropper.gone && Date.now() - dropper.gone > 22000) {
    const back = r.join('', { me: dropper.me });
    note(dropper.me.name + ' is back' + (back.error ? ': ' + back.error : ''));
    crowd[crowd.indexOf(dropper)] = back;
    dropper.gone = 0;
    r.wait();
    tell('Back', back.view);
  }
  if (phase === 'setup' && Date.now() - since > 6000) host.act({ go: 1 });
  else if (phase !== 'setup') crowd.forEach(person);
  for (let f = 0; f < 6; f++) r.frame(1 / 30);
  r.wait(200);
  tell('TV', tv.view);
  tell('Ana', host.view);
  if (second) tell('Ben', second.view);
  if (small) tell('Tot', crowd.find(c => c.me.name === NAMES[+n - 1]).view);
  const late = crowd.find(c => c.late);
  if (late) tell('Late', late.view);
  if (phase !== 'intro' && phase !== 'setup')
    for (const c of crowd) {
      if (c.gone || !c.view) continue;
      const k = c.me.name,
        x = (idle[k] = idle[k] || { now: 0, worst: 0, all: 0, where: '' });
      if (busy(c.view)) x.now = 0;
      else {
        x.now += 0.2;
        x.all += 0.2;
        if (x.now > x.worst) [x.worst, x.where] = [x.now, phase + ' at' + at()];
      }
    }
  for (const l of logs.splice(0)) if (l.startsWith('!!')) note('PROBLEM ' + l.slice(0, 600));
  // Or a long game takes all the memory
  for (const c of [tv, ...crowd]) if (c.got.length > 60) c.got = c.got.slice(-20);
}
steps.push([phase, (Date.now() - since) / 1000]);
r.wait();
tell('TV', tv.view);
tell('Ana', host.view);
for (const [p, s] of steps) (took[p] = took[p] || []).push(Math.round(s));
console.log('\n== ' + game + ' with ' + n + (small ? ', small' : '') + ': ' + at().trim() + ' in all');
for (const [p, list] of Object.entries(took)) console.log('   ' + p + ': ' + list.join(' '));
for (const [k, x] of Object.entries(idle))
  console.log('   ' + k + ': nothing to do for ' + Math.round(x.all) + ' s in all, at most ' + Math.round(x.worst) + ' s (' + x.where + ')'); // prettier-ignore
console.log(
  '   scores: ' +
    r
      .state()
      .players.map(p => p.name + ' ' + p.score)
      .join(', ')
);
process.exit(0);
