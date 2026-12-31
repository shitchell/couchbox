// npm test: everything, several at a time. "npm test -- quick" leaves out the real-browser tests.
// "npm test -- sling poker" runs only the ones whose name contains a word.
// "node test/run.js draft NAME" checks a draft game: see draft.js.
if (process.argv[2] === 'draft') return require('./draft');
const { spawn, spawnSync } = require('child_process'),
  os = require('os'),
  path = require('path');
const { ROOT } = require('./helpers'),
  all = require('../games').games,
  games = Object.keys(all),
  words = process.argv.slice(2),
  quick = words[0] === 'quick';
const job = (name, args, env = {}, browser = false) => ({ name, args, env, browser });
// Tests mostly wait for the games' clocks, so many fit on a machine. Browsers are what's heavy: more of them, and they miss deadlines.
const cores = os.cpus().length,
  AT_ONCE = +process.env.AT_ONCE || Math.max(2, Math.min(20, Math.round(cores * 1.7))), // or fewer, on a computer that's busy with more
  BROWSERS = +process.env.BROWSERS || Math.max(1, Math.min(7, Math.floor(cores * 0.6)));
const jobs = [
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
].filter(j => quick || !words.length || words.some(w => j.name.includes(w)));

const began = Date.now(),
  failed = [];
console.log(jobs.length + ' tests');
if (!jobs.length) process.exit(1); // a typo, rather than a pass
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
    p = spawn('node', [path.join(__dirname, j.args[0] + '.js'), ...j.args.slice(1)], {
      cwd: ROOT,
      env: { ...process.env, ...j.env },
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
    if (!ok) failed.push({ name: j.name, out });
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
  for (const f of failed) console.log('\n===== ' + f.name + '\n' + f.out.trim().split('\n').slice(-25).join('\n'));
  console.log(
    '\n' +
      (failed.length ? failed.length + ' FAILED' : 'ALL PASS') +
      ' in ' +
      ((Date.now() - began) / 1000).toFixed(0) +
      's'
  );
  process.exit(failed.length ? 1 : 0);
}
