// npm test: everything, several at a time. "npm test -- quick" leaves out the real-browser tests.
// "npm test -- sling poker" runs only the ones whose name contains a word.
const { spawn, spawnSync } = require('child_process'),
  os = require('os'),
  path = require('path');
const { ROOT } = require('./helpers'),
  all = require('../games').games,
  games = Object.keys(all),
  words = process.argv.slice(2),
  quick = words[0] === 'quick';
const job = (name, args, env = {}) => ({ name, args, env });
const jobs = [
  ...[
    'content',
    'labels',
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
    'breathers',
    'poker',
    'blackjack',
    'mindreader',
    'questions',
    'maze',
    'brawl',
    'snake',
    'blast',
    'themes',
    'net',
    'units',
    'rooms',
    'regressions',
    'safely',
    'geo-limits',
    'limits',
    'seen',
    'practice',
    'host-bots',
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
  ...games.map(g => job('bots play ' + g, ['bots', g])),
  job('pretend language blackjack', ['pretend', 'poker'], { KIND: 'blackjack' }),
  job('bots play blackjack', ['bots', 'poker'], { KIND: 'blackjack' }),
  ...(quick
    ? []
    : [
        ...[
          'tv-menu',
          'horn',
          'stick',
          'maze-stick',
          'swipe',
          'sling',
          'poker-ui',
          'blackjack-ui',
          'extras-ui',
          'bets-ui',
          'nearby-ui',
          'rooms-ui',
          'seen-ui',
          'profile-ui',
          'modal-scroll',
          'history-ui',
          'host-bots-ui',
          'blank',
          'locate',
          'language-ui',
          'fullscreen',
          'mixed',
          'longer',
        ].map(t => job('touch ' + t, [t])),
        ...games.map(g => job('screens ' + g, ['ui', g])),
      ]),
].filter(j => quick || !words.length || words.some(w => j.name.includes(w)));

const start = Date.now(),
  failed = [];
console.log(jobs.length + ' tests');
// Pin Drop's tests share one real map, so they don't each download it.
if (jobs.some(j => /pin|themes/.test(j.name)))
  if (spawnSync('node', [path.join(__dirname, 'geo-fetch.js')], { cwd: ROOT, stdio: 'ignore' }).status !== 0)
    console.log('(no test map: the Pin Drop tests need internet the first time each day)');
function next() {
  const j = jobs.shift();
  if (!j) return;
  const t = Date.now(),
    p = spawn('node', [path.join(__dirname, j.args[0] + '.js'), ...j.args.slice(1)], {
      cwd: ROOT,
      env: { ...process.env, ...j.env },
    });
  children.add(p);
  let out = '';
  p.stdout.on('data', d => (out += d));
  p.stderr.on('data', d => (out += d));
  p.on('exit', code => {
    children.delete(p);
    const ok = code === 0 && /PASS\s*$/.test(out);
    console.log((ok ? 'ok    ' : 'FAIL  ') + j.name + '  ' + ((Date.now() - t) / 1000).toFixed(0) + 's');
    if (!ok) failed.push({ name: j.name, out });
    next();
    if (--running === 0) finish();
  });
  running++;
}
const children = new Set();
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
  process.on(signal, () => {
    for (const p of children) p.kill(); // each one stops its own server and browser
    process.exit(1);
  });
let running = 0;
for (let i = Math.max(2, Math.min(10, os.cpus().length - 2)); i > 0; i--) next();
function finish() {
  for (const f of failed) console.log('\n===== ' + f.name + '\n' + f.out.trim().split('\n').slice(-25).join('\n'));
  console.log(
    '\n' +
      (failed.length ? failed.length + ' FAILED' : 'ALL PASS') +
      ' in ' +
      ((Date.now() - start) / 1000).toFixed(0) +
      's'
  );
  process.exit(failed.length ? 1 : 0);
}
