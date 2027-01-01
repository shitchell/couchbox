// npm test: everything, several at a time. "npm test -- quick" leaves out the real-browser tests.
// "npm test -- sling poker" runs only the ones whose name contains a word.
// "npm test -- repeat 20 tv-menu maze" runs each of those 20 times on purpose where the going is rough: servers that stand still now and then, and
// slow pages (rough.js). It says how often each failed, with what, and the SEED to see that one again. STALLS= SLOW= (empty) for a good computer.
// "node test/run.js draft NAME" checks a draft game: see draft.js.
if (process.argv[2] === 'draft') return require('./draft');
const { spawn, spawnSync } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const { ROOT } = require('./helpers'),
  { noRoom } = require('./temp'),
  all = require('../games').games,
  games = Object.keys(all),
  args = process.argv.slice(2),
  times = args[0] === 'repeat' ? +args[1] : 0,
  words = times ? args.slice(2) : args,
  quick = words[0] === 'quick';
if (args[0] === 'repeat' && !(times > 0 && words.length)) {
  console.log('usage: npm test -- repeat 20 NAME');
  process.exit(1);
}
const job = (name, args, env = {}, browser = false) => ({ name, args, env, browser });
// Tests mostly wait for the games' clocks, so many fit on a machine. Browsers are what's heavy: more of them, and they miss deadlines.
const cores = os.cpus().length,
  // or fewer, on a computer that's busy with more. repeat: it's rough enough by itself, and with many at once it's the computer that is tested
  AT_ONCE = +process.env.AT_ONCE || Math.max(2, times ? Math.round(cores / 3) : Math.min(20, Math.round(cores * 1.7))),
  BROWSERS = +process.env.BROWSERS || Math.max(1, Math.min(7, Math.floor(cores * 0.6)));
const every = [
  ...[
    'content',
    'fake',
    'labels',
    'kids',
    'censor',
    'little',
    'say',
    'country',
    'bluff',
    'places',
    'reload',
    'menu',
    'items',
    'pin',
    'history',
    'extras',
    'bets',
    'points',
    'two-phones',
    'breathers',
    'poker',
    'blackjack',
    'mindreader',
    'questions',
    'maze',
    'brawl',
    'snake',
    'farm',
    'hop',
    'jeepney',
    'blast',
    'scribble',
    'battle',
    'dash',
    'draw-move',
    'battle-skill',
    'themes',
    'net',
    'units',
    'rooms',
    'peek',
    'regressions',
    'safely',
    'broken',
    'fetch-drafts',
    'termux',
    'diary',
    'updated',
    'options',
    'when',
    'geo-limits',
    'limits',
    'moves',
    'seen',
    'practice',
    'drafts',
    'packs',
    'packs-only',
    'people',
    'packs-needs',
    'evenings',
    'parts',
    'guide',
    'small-games',
    'too-few',
    'host-bots',
    'bots-stay',
    'host-bots-room',
    'away',
    'bots-room',
    'bots-guests',
    'bots-moves',
    'bots-cards',
    'bots-words',
  ].map(t => job(t, [t])),
  ...games.map(g => job('play ' + g, ['sim', g])),
  ...games.filter(g => all[g].min === 1).map(g => job('play ' + g + ' alone', ['sim', g], { N: 1 })),
  ...games.map(g => job('play ' + g + ', someone leaves', ['sim', g], { SIT: 1 })),
  ...games.map(g => job('jump into ' + g, ['jumpin', g])),
  ...games.map(g => job('pretend language ' + g, ['pretend', g])),
  ...games.map(g => job('points in ' + g, ['points', g])),
  ...games.map(g => job('bots play ' + g, ['bots', g])),
  job('pretend language blackjack', ['pretend', 'poker'], { KIND: 'blackjack' }),
  job('bots play blackjack', ['bots', 'poker'], { KIND: 'blackjack' }),
  ...(quick
    ? []
    : [
        ...games.map(g => job('screens ' + g, ['ui', g], {}, true)),
        ...[
          'tv-menu',
          'qr-corner',
          'horn',
          'stick',
          'maze-stick',
          'two-thumbs',
          'swipe',
          'tap',
          'timing',
          'redraw',
          'lost-tap',
          'line',
          'sling',
          'flick',
          'battle-ui',
          'draw-move-ui',
          'paper-view',
          'poker-ui',
          'blackjack-ui',
          'packs-pages',
          'extras-ui',
          'bets-ui',
          'nearby-ui',
          'rooms-ui',
          'seen-ui',
          'profile-ui',
          'move-ui',
          'webapp',
          'modal-center',
          'modal-scroll',
          'bar-fits',
          'bar-menu',
          'site-label',
          'lock',
          'tv-top',
          'history-ui',
          'host-bots-ui',
          'blank',
          'locate',
          'language-ui',
          'fullscreen',
          'mixed',
          'longer',
          'looks',
          'scribble-ui',
          'options-ui',
          'list-ui',
          'settings-ui',
        ].map(t => job('touch ' + t, [t], {}, true)),
      ]),
];
// To repeat one, its whole name is only that one: "battle" and not "play battle" too.
const named = times && every.filter(j => words.includes(j.name)),
  jobs = (
    named && named.length ? named : every.filter(j => quick || !words.length || words.some(w => j.name.includes(w)))
  ).flatMap(j => (times ? Array.from({ length: times }, () => ({ ...j })) : [j]));
// What a test draws by chance can be drawn again: each has a SEED, and says it when it fails.
const rough = times ? { STALLS: process.env.STALLS ?? '1', SLOW: process.env.SLOW ?? '4' } : {},
  seedOf = () => process.env.SEED || String(1 + Math.floor(Math.random() * 1e9)),
  tried = {}; // name: {ok, failed}, for repeat

const began = Date.now(),
  failed = [];
console.log(jobs.length + ' tests');
if (!jobs.length) process.exit(1); // a typo, rather than a pass
if (noRoom()) {
  console.log(noRoom());
  process.exit(1);
}
// Each test has a folder of its own for its files, as do its browsers, and it goes with the test, however that ended. What a run that was killed
// has left goes with the next one.
const TMP = os.tmpdir(),
  OURS = 'cbt-'; // short: the path of a browser's socket in there has to stay below 108 letters
for (const d of fs.readdirSync(TMP)) {
  const pid = d.startsWith(OURS) && +d.slice(OURS.length);
  if (pid && !alive(pid)) remove(path.join(TMP, d));
}
// A browser may still be writing in there as it ends. Then it goes at the end, or with the next run.
function remove(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // later
  }
}
function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}
const mine = path.join(TMP, OURS + process.pid);
process.on('exit', () => remove(mine));
let n = 0;
// Pin Drop's tests share one real map, so they don't each download it.
if (jobs.some(j => /pin|themes/.test(j.name)))
  if (spawnSync('node', [path.join(__dirname, 'geo-fetch.js')], { cwd: ROOT, stdio: 'ignore' }).status !== 0)
    console.log('(no test map: the Pin Drop tests need internet the first time each day)');
// Browsers go first, or they'd be all that's left at the end, with most places empty.
function next() {
  const browsers = [...running].filter(j => j.browser).length;
  let i = browsers < BROWSERS ? jobs.findIndex(j => j.browser) : -1;
  if (i < 0) i = jobs.findIndex(j => !j.browser);
  if (i < 0) return false;
  start(jobs.splice(i, 1)[0]);
  return true;
}
function fill() {
  while (running.size < AT_ONCE && next());
  if (!running.size) finish();
}
function start(j) {
  const t = Date.now(),
    seed = seedOf(),
    dir = path.join(mine, String(++n));
  fs.mkdirSync(dir, { recursive: true });
  const p = spawn('node', [path.join(__dirname, j.args[0] + '.js'), ...j.args.slice(1)], {
    cwd: ROOT,
    env: {
      ...process.env,
      ...j.env,
      ...rough,
      SEED: seed,
      TMPDIR: dir,
      ROOMS: path.join(dir, 'rooms'), // or a test that brings none would use the real ones
      SHARED_TMP: process.env.SHARED_TMP || TMP,
      NODE_OPTIONS: [process.env.NODE_OPTIONS, '--require ' + JSON.stringify(path.join(__dirname, 'rough.js'))]
        .filter(Boolean)
        .join(' '),
    },
  });
  running.add(j);
  j.stop = () => p.kill(); // it stops its own server and browser
  let out = '';
  p.stdout.on('data', d => (out += d));
  p.stderr.on('data', d => (out += d));
  p.on('exit', code => {
    running.delete(j);
    const ok = code === 0 && /PASS\s*$/.test(out);
    console.log((ok ? 'ok    ' : 'FAIL  ') + j.name + '  ' + ((Date.now() - t) / 1000).toFixed(0) + 's');
    if (!ok) failed.push({ name: j.name, out, seed });
    const sum = (tried[j.name] = tried[j.name] || { ok: 0, failed: 0 });
    sum[ok ? 'ok' : 'failed']++;
    remove(dir);
    fill();
  });
}
const running = new Set();
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
  process.on(signal, () => {
    for (const j of running) j.stop();
    process.exit(1);
  });
fill();
function finish() {
  for (const f of failed)
    console.log('\n===== ' + f.name + '\n' + f.out.trim().split('\n').slice(-25).join('\n') + '\nwith SEED=' + f.seed);
  if (times) {
    console.log('\nHow often each failed, and with what:');
    for (const [name, x] of Object.entries(tried)) {
      console.log(name + ': ' + x.failed + ' of ' + (x.ok + x.failed));
      const whats = {};
      for (const f of failed.filter(f => f.name === name)) {
        // What the server complained about, or else the first thing that's wrong
        const text =
            (/^[\d:]{8} (!! .*)/m.exec(f.out) || [])[1] ||
            (/^(?:FAIL |\w*Error)[^]{0,200}/m.exec(f.out) || [f.out.slice(-200)])[0],
          what = text.replace(/\s+/g, ' ').replace(/\d+/g, '#'); // the same but for a number is the same
        (whats[what] = whats[what] || []).push(f.seed);
      }
      for (const what in whats) console.log('  ' + whats[what].length + ' x ' + what + '  SEED=' + whats[what][0]);
    }
  }
  if (failed.length && noRoom()) console.log('\n' + noRoom());
  console.log(
    '\n' +
      (failed.length ? failed.length + ' FAILED' : 'ALL PASS') +
      ' in ' +
      ((Date.now() - began) / 1000).toFixed(0) +
      's'
  );
  process.exit(failed.length ? 1 : 0);
}
