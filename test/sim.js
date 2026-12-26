// Usage: node test/sim.js [game] (one process per game can run in parallel).
// Bots play every game to the end at high speed, with a slacker and a hot-swap/restart mid-game.
const { spawn } = require('child_process'),
  WebSocket = require('ws'),
  fs = require('fs'),
  path = require('path'),
  os = require('os'),
  assert = require('assert'),
  acorn = require('acorn');
if (process.argv[2] && !Object.keys(require('../games').games).includes(process.argv[2])) {
  console.error('FAIL no such game');
  process.exit(1);
}
const root = path.join(__dirname, '..'),
  GAMES = [
    'comeback',
    'doodle',
    'fib',
    'trivia',
    'brawl',
    'telephone',
    'oddone',
    'pin',
    'mindreader',
    'maze',
    'blast',
    'poker',
  ],
  ONLY = process.argv[2],
  PORT = 8300 + (process.env.N || 0) * 10 + GAMES.indexOf(ONLY),
  STATE = path.join(os.tmpdir(), 'couchbox-test-' + process.pid + '.json');
for (const f of ['common.js', 'tv.js', 'play.js', 'horns.js', 'icons.js'])
  acorn.parse(fs.readFileSync(path.join(root, 'public', f), 'utf8'), { ecmaVersion: 5 });
const css = fs.readFileSync(path.join(root, 'public/tv.css'), 'utf8');
assert(!/\bgap:|clamp\(|inset:|var\(|grid|aspect-ratio|min\(/.test(css), 'TV css too modern');
const facts = require('../games/fib-facts'),
  { norm } = require('../games/lib');
for (const f of facts) {
  assert(f.q.includes('____'));
  for (const d of f.decoys) assert(![f.a, ...f.alts].some(x => norm(x) === norm(d)), f.q);
}
for (const q of require('../games/trivia-questions'))
  assert(q.wrong.length === 3 && new Set([q.a, ...q.wrong]).size === 4, q.q);
for (const x of require('../games/oddone-questions')) assert(x.length === 2 && x[0] !== x[1]);
for (const q of require('../games/mindreader-questions'))
  assert(q.q.includes('{P}') && q.opts.length === 4 && new Set(q.opts).size === 4, q.q);
assert.deepEqual(GAMES.slice().sort(), Object.keys(require('../games').games).sort(), 'every game must be simulated');
console.log('ok   client is ES5, content sane');
let out = '',
  srv;
const boot = () => {
  srv = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT, STATE, SPEED: 20 } });
  srv.stdout.on('data', d => (out += d));
  srv.stderr.on('data', d => (out += d));
};
const wait = async (f, what, ms = 60000) => {
  const t = Date.now();
  while (!f()) {
    if (Date.now() - t > ms) throw Error('timeout: ' + what + '\n' + out);
    await new Promise(r => setTimeout(r, 20));
  }
};
function client(o) {
  const c = { ...o, views: [], errs: [] };
  c.open = () => {
    const ws = (c.ws = new WebSocket('ws://127.0.0.1:' + PORT));
    ws.on('error', () => {});
    ws.on('close', () => setTimeout(c.open, 100));
    ws.on('open', () =>
      c.send(
        c.tv
          ? { t: 'tv' }
          : c.token
            ? { t: 'join', auto: true, token: c.token }
            : { t: 'join', code: c.code, name: c.name }
      )
    );
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'f') c.frames = (c.frames || 0) + 1;
      if (m.t === 'token') c.token = m.token;
      if (m.t === 'err') c.errs.push(m.m);
      if (m.t === 'view') {
        c.v = m.v;
        c.views.push(m.v);
        if (!c.lazy && !c.tv) play(c);
      }
    });
  };
  c.send = m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m));
  c.open();
  return c;
}
let n = 0;
function play(c) {
  const v = c.v;
  if (v.stick && !c.roll)
    c.roll = setInterval(() => {
      const a = Math.random() * 6.28;
      c.send({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
      c.send({ t: 'j', d: 1 });
    }, 40);
  if (!v.stick) {
    clearInterval(c.roll);
    c.roll = null;
  }
  if (v.input) c.send({ t: 'act', a: { text: c.name + ' says ' + n++, key: v.input.key } });
  if (v.map) c.send({ t: 'act', a: { n: v.map.n, pin: [((n * 777) % 8000) - 4000, ((n++ * 1333) % 8000) - 4000] } });
  if (v.picks && /going to win/.test(v.title)) {
    c.send({ t: 'act', a: { set: 'who', v: v.picks[0].options[n++ % v.picks[0].options.length].v } });
    c.send({ t: 'act', a: { place: 1 } });
  }
  if (v.shop && v.shop.length && Math.random() < 0.3) {
    const i = v.shop[n++ % v.shop.length];
    c.send({ t: 'buy', item: i.id, who: i.who && i.who[0].id });
  }
  if (v.sling) {
    const a = -Math.PI * Math.random(),
      w = v.sling.weapons.filter(x => x.left !== 0);
    c.send({
      t: 'act',
      a: { fire: 1, k: v.sling.k, weapon: w[n++ % w.length].id, x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7 },
    });
  }
  if (v.poker && v.poker.turn) {
    const t = v.poker.turn,
      x = Math.random();
    c.send({
      t: 'act',
      a: { k: t.k, do: x < 0.1 && t.owes ? 'fold' : x < 0.75 || !t.raise ? 'call' : 'raise', to: t.min },
    });
  }
  if (v.poker && v.poker.draw) c.send({ t: 'act', a: { swap: [0, 2] } });
  if (v.draw) c.send({ t: 'act', a: { key: v.draw.key, drawing: [{ c: 1, p: [10, 10, 500, 900, 990, 20] }] } });
  if (v.options) {
    const o = v.options.filter(x => !x.mine);
    if (/about YOU|Guess what/.test(v.note)) {
      const x = o[Math.random() < 0.7 ? 0 : 1];
      c.send({ t: 'act', a: { pick: x.pick, q: x.q } });
      return;
    } // bots that agree sometimes
    c.send({ t: 'act', a: { pick: o[n % o.length].pick, q: o[n++ % o.length].q } });
  }
}
(async () => {
  boot();
  const tv = client({ tv: true });
  await wait(() => tv.v && tv.v.qr, 'tv lobby');
  const code = tv.v.code,
    ps = ['Ann', 'Bob', 'Cy', 'Dee'].slice(-(process.env.N || 4)).map(name => client({ name, code }));
  await wait(() => ps.every(p => p.token), 'join');
  const bad = client({ name: 'Eve', code: 'zzzz' });
  await wait(() => bad.errs.length, 'bad code');
  const dup = client({ name: 'dee', code });
  await wait(() => dup.errs.length, 'dup name');
  console.log('ok   join, wrong code and duplicate name refused');
  const host = () => ps.find(p => p.v.buttons && p.v.buttons.some(b => /menu|Choose/.test(b.label)));
  await wait(() => host(), 'host');
  for (const game of GAMES.filter(g => !ONLY || g === ONLY))
    for (const lazy of process.env.SIT ? ['leaves'] : [false, true]) {
      ps[ps.length - 1].lazy = lazy === true;
      tv.views = [];
      await wait(host, 'host menu');
      host().send({ t: 'start', game });
      await wait(() => !tv.v.party && !tv.v.menu && !/bets/.test(tv.v.kicker || ''), 'started');
      if (lazy === 'leaves') {
        await wait(
          () => !/How to play|What should|Set up|Points Poker/.test(tv.v.kicker || '') && !tv.v.lines,
          'under way'
        );
        await new Promise(r => setTimeout(r, 400));
        const q = ps[ps.length - 1];
        q.send({ t: 'sit' });
        await wait(() => /watching/.test(q.v.title), 'spectating');
        q.t0 = Date.now();
      }
      if (game === 'fib' && !lazy) {
        await wait(() => tv.v.options, 'mid game');
        fs.utimesSync(path.join(root, 'games/fib.js'), new Date(), new Date());
        await new Promise(r => setTimeout(r, 600));
        assert(out.split('games loaded').length > 2, 'no hot reload');
        const seen = tv.v.kicker;
        srv.kill();
        await new Promise(r => setTimeout(r, 300));
        boot();
        await wait(() => /resumed \w+ game/.test(out), 'resume');
        console.log('ok   hot swap + restart mid-game, at', seen);
      }
      await wait(() => tv.v.party, game + ' finishes');
      assert(
        ['maze', 'blast', 'poker'].includes(game) ||
          (lazy && game === 'doodle') /* so few guesses that nobody scores 45% of the time */ ||
          tv.v.rows[0].score > 0,
        'nobody scored'
      ); // random bots rarely solve a maze; test/maze.js covers scoring
      if (game === 'telephone')
        assert(
          tv.views.some(v => /^Step 5 of 5/.test(v.kicker)) &&
            tv.views.filter(v => v.reveal).every(v => v.options.length === 5),
          'chain length'
        );
      if (game === 'brawl')
        assert(
          tv.frames > 50 && tv.views.filter(v => /standing|survived/.test(v.title)).length === 5,
          'brawl rounds/frames'
        );
      else if (game === 'maze') {
        assert(
          tv.frames > 50 && tv.views.filter(v => /got out first|Nobody made/.test(v.title)).length === 3,
          'maze rounds'
        );
      } else if (game === 'blast') {
        assert(
          tv.frames > 50 && tv.views.filter(v => /wins the battle|standoff|survived/.test(v.title)).length === 2,
          'battles'
        );
      } else if (game === 'poker') {
        assert(
          tv.views.some(v => v.poker && /wins|split/.test(v.poker.msg)),
          'poker hands'
        );
        const b = JSON.parse(fs.readFileSync(STATE)).players.map(p => p.bank);
        assert(b.every(x => x >= 0));
        console.log('     banks', b.join(' '));
      } else if (game === 'pin') {
        const r = tv.views.filter(v => v.reveal);
        assert(
          r.length === 8 &&
            r.every(v => v.rows.length === ps.length && (v.map.pts || v.map.lines)) &&
            tv.views.some(v => v.photo),
          'pin rounds'
        );
        console.log('     targets:', r.map(v => v.title).join(' | '));
      } else assert(tv.views.some(v => v.reveal && v.options.some(o => o.voters.length)));
      console.log(
        'ok  ',
        game,
        lazy === 'leaves'
          ? '(one left, finished ' + ((Date.now() - ps[ps.length - 1].t0) / 1000).toFixed(0) + 's later)'
          : lazy
            ? '(one idle player)'
            : '',
        tv.v.rows.map(r => r.name + ' ' + r.score).join(', ')
      );
    }
  {
    const s = JSON.parse(fs.readFileSync(STATE));
    assert(
      s.players.every(p => Number.isInteger(p.bank) && p.bank >= 0),
      'banks ' + s.players.map(p => p.bank)
    );
    assert(!(s.stakes || []).length, 'unsettled bets');
  }
  assert(!out.includes('!!'), out);
  srv.kill();
  fs.rmSync(STATE, { force: true });
  console.log('ALL PASS');
  process.exit(0);
})().catch(e => {
  console.error('FAIL', e.message);
  srv.kill();
  process.exit(1);
});
