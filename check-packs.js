// What packs there are, and what's wrong with them:
//   npm run packs                      all of them
//   npm run packs -- beach             one of them, with every line that can't be used
//   npm run packs -- ../mine/beach     the same for a folder that isn't installed. Those next to it count as if they were
// It ends with READY, or with what to do first. Nothing here touches a server that's running.
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const [asked] = process.argv.slice(2),
  stop = why => {
    console.log(why);
    process.exit(1);
  };
const isPath = asked && /[/\\.]/.test(asked),
  dir = isPath && path.resolve(asked),
  id = isPath ? path.basename(dir) : asked;
if (isPath) {
  if (!fs.existsSync(path.join(dir, 'pack.json'))) stop('There’s no pack.json in ' + dir);
  if (path.dirname(dir) !== path.join(__dirname, 'packs'))
    process.env.PACKS = [path.dirname(dir), process.env.PACKS].filter(Boolean).join(path.delimiter);
}
// What's left out on a server because it hangs is looked at again here.
const rooms = (process.env.ROOMS = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-packs-')));
process.on('exit', () => fs.rmSync(rooms, { recursive: true, force: true }));

// Everything that loading them has to say, instead of a server's log
const said = [],
  { log } = console;
const brief = s => s.replace(/\n {4}at .*/g, ''); // where in our own code it was noticed helps nobody here
console.log = (...a) =>
  said.push(
    brief(
      a
        .slice(1)
        .join(' ')
        .replace(/^!! packs: |^packs: |^!! /, '')
    )
  ); // the first is the time
const css = require('./css'),
  packs = require('./packs'),
  { explain } = require('./needs'),
  { version } = require('./package.json'),
  { games, labels, options, optionsCheck, say } = require('./games'),
  pools = require('./games/pools'),
  all = packs.now();
console.log = log;
const many = (n, what) => n + ' ' + what + (n === 1 ? '' : 's'),
  questionsOf = pack => Object.values(pools.of(pack)).flat(),
  isOn = options.decide({ S: {} }).packs;
const wrong = [...said, ...labels.wrong, ...optionsCheck.problems(games).filter(t => t.startsWith('pack.json'))];

function row(pack) {
  const { name, version, on, no, games: its } = all[pack],
    n = questionsOf(pack).length;
  return [
    pack.padEnd(14),
    (name + (version ? ' ' + version : '')).padEnd(20),
    (no ? 'set aside' : isOn[pack] ? 'on' : 'off').padEnd(10),
    [
      its.filter(g => games[g]).map(g => games[g].name).join(', '), // prettier-ignore
      n && many(n, 'question'),
      typeof on === 'string' && 'on when ' + on,
    ]
      .filter(Boolean)
      .join(' · '),
  ].join(' ');
}
if (!asked) {
  log('Couchbox ' + version + '. On or off is how a new room starts.\n');
  for (const pack of Object.keys(all)) log(row(pack));
  if (wrong.length)
    log('\n' + wrong.map(w => (w.includes(' waits for a game called ') ? '   ' : '!! ') + w).join('\n'));
  log('\nOne of them in detail: npm run packs -- ' + (Object.keys(all)[0] || 'NAME'));
  process.exit();
}

// ---- one
if (!all[id]) {
  const why = said.filter(s => s.includes(path.sep + id + path.sep) || s.includes(path.sep + id + ' '));
  stop(why.join('\n') || 'There’s no pack called ' + id + '. There are ' + Object.keys(all).join(', '));
}
const pack = all[id],
  files = packs.dirOf(id),
  todo = [];
if (isPath && fs.realpathSync(files) !== fs.realpathSync(dir)) stop('There’s another pack called ' + id + ' already: ' + files + '. Rename the folder'); // prettier-ignore
log(row(id));
for (const [need, wanted] of Object.entries(pack.needs || {})) log('  needs ' + need + ' ' + wanted);
if (pack.no) todo.push(explain(pack.name, pack.no));
for (const [pool, its] of Object.entries(pools.of(id))) {
  const lacks = Object.keys(say.LANGUAGES)
    .filter(l => l !== 'en')
    .map(l => {
      const n = its.filter(q => !say.has(l, q) && !labels.of(q).only.length).length;
      return n && n + ' without ' + say.LANGUAGES[l];
    });
  log('  ' + pool + ': ' + [many(its.length, 'question'), ...lacks.filter(Boolean)].join(', '));
}
if (pack.pages) {
  log('  for the TV and phones: ' + pack.pages.files.join(', '));
  // A TV from 2017 leaves out a whole script that has one new word in it. (acorn is only there where Couchbox is worked on.)
  let acorn = null;
  try {
    acorn = require('acorn');
  } catch {
    // then only the TV knows
  }
  for (const f of acorn ? pack.pages.files.filter(f => f.endsWith('.js')) : [])
    try {
      acorn.parse(fs.readFileSync(path.join(files, 'public', f), 'utf8'), { ecmaVersion: 5 });
    } catch (e) {
      todo.push(path.join(files, 'public', f) + ' is too modern for an old TV, or has a mistake: ' + e.message);
    }
  const vars = css.read(fs.readFileSync(path.join(__dirname, 'public/vars.css'), 'utf8'), () => {});
  for (const f of pack.pages.files.filter(f => f.endsWith('.css') && !f.startsWith('play'))) {
    const text = fs.readFileSync(path.join(files, 'public', f), 'utf8'),
      [what] = css.MODERN.exec(css.fill(text, vars, () => {})) || [];
    if (what) todo.push(path.join(files, 'public', f) + ' is too modern for an old TV: ' + what);
  }
}
// What the log says about this one, by its folder or its games
const its = [...pack.games, ...packs.gameFiles(id)],
  about = s => s.includes(files + path.sep) || its.some(g => s.startsWith(g + ' ')) || s.startsWith('pack.json of ' + id + ',') || s.startsWith(pack.name + ' has a game') || s.startsWith('questions of ' + id + ','); // prettier-ignore
todo.push(
  ...[...said, ...labels.wrong].filter(s => about(s) && !todo.includes(s) && !s.includes(' waits for a game called '))
);
for (const s of said.filter(s => s.includes(files + path.sep) && s.includes(' waits for a game called ')))
  log('  ' + s);
if (!questionsOf(id).length && !its.length && !pack.pages) log('  Nothing in it does anything here yet.');
log(todo.length ? '\nNOT READY:\n' + todo.map(w => '- ' + w).join('\n') : '\nREADY.');
process.exitCode = todo.length ? 1 : 0;
