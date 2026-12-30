// Saving a file under games/, folders and new ones included, swaps it in; one that doesn't load leaves the old code running.
// Works on a copy, so nobody else's test sees the broken file.
const { assert, copyOfUs, run, until } = require('./helpers'),
  { spawn, spawnSync } = require('child_process'),
  connect = require('../bots/client'),
  fs = require('fs'),
  path = require('path');
run(async cleanup => {
  const { dir, remove } = copyOfUs();
  cleanup.push(remove);
  const port = 20000 + (process.pid % 20000);
  let log = '';
  const server = spawn('node', ['server.js'], {
    cwd: dir,
    env: {
      ...process.env,
      PORT: port,
      ROOMS: path.join(dir, 'rooms'),
      GEO_DIR: path.join(dir, 'geo-cache'),
      IP_LOOKUP: '',
    },
  });
  cleanup.push(() => server.kill());
  for (const out of [server.stdout, server.stderr]) out.on('data', d => (log += d));
  await until(() => log.includes('listening'), 'the server');
  const tv = connect({ url: 'http://127.0.0.1:' + port, tv: true });
  cleanup.push(() => tv.close());
  await until(() => tv.v, 'the TV');
  const ann = connect({ url: 'http://127.0.0.1:' + port, code: tv.v.code, name: 'Ann' });
  cleanup.push(() => ann.close());
  await until(() => ann.v, 'Ann');
  const write = (file, text) => {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), text);
    },
    words = title => 'module.exports = { "You’re in!": ' + JSON.stringify(title) + ' };',
    title = is => until(() => ann.v.title === is, 'the title "' + is + '", not "' + ann.v.title + '"\n' + log, 5000);
  ann.send({ t: 'prefer', id: 'lang', value: 'tl' });
  write('games/lang/tl.js', words('Una'));
  await title('Una');
  // A bot the host added is played by another program, which starts again with the new questions. The bot keeps its seat.
  const crew = () => {
      const { stdout } = spawnSync('pgrep', ['-P', String(server.pid)], { encoding: 'utf8' });
      return stdout.trim();
    },
    bot = () => ann.v.settings.bots.list[0] || {};
  ann.send({ t: 'prefer', id: 'lang', value: 'en' });
  ann.send({ t: 'addBot' });
  await until(() => bot().note === 'Normal', 'a bot');
  let last;
  const [pid, { id }] = [crew(), bot()];
  assert.match(pid, /^\d+$/);
  write('games/lang/tl.js', words('Una'));
  await until(() => /^\d+$/.test((last = crew())) && last !== pid, 'the bots to start again\n' + log);
  await new Promise(r => setTimeout(r, 1500)); // so that they have read everything before it breaks
  await until(() => bot().note === 'Normal', 'the bot to be back');
  assert.equal(bot().id, id);
  const now = crew();
  ann.send({ t: 'prefer', id: 'lang', value: 'tl' });
  write('games/lang/tl.js', 'module.exports = {');
  await until(() => log.includes('LOAD FAILED'), 'the broken file to be noticed', 5000);
  assert.equal(crew(), now, 'bots started again with a broken file\n' + log);
  ann.send({ t: 'prefer', id: 'lang', value: 'en' });
  await title('You’re in!');
  ann.send({ t: 'prefer', id: 'lang', value: 'tl' });
  await title('Una'); // the old one still works
  write('games/lang/tl.js', words('Pangalawa'));
  await title('Pangalawa');
  const loaded = () => log.split('games loaded').length;
  // a folder that goes away for a moment, as when git switches branches
  fs.renameSync(path.join(dir, 'games/lang/tl'), path.join(dir, 'gone'));
  await new Promise(r => setTimeout(r, 600));
  fs.mkdirSync(path.join(dir, 'games/lang/tl'));
  await new Promise(r => setTimeout(r, 600));
  // a folder inside a folder, and one that wasn't there when the server started
  for (const file of ['games/lang/tl/doodle-prompts.js', 'games/lang/xx/yy/new.js']) {
    const before = loaded();
    write(file, 'module.exports = {};');
    await until(() => loaded() > before, file + ' to be noticed', 5000);
  }
  const before = loaded();
  write('games/lang/xx/yy/new.js', 'module.exports = { a: 1 };');
  await until(() => loaded() > before, 'a change in the new folder', 5000);
  // A question with a label nobody can read is left out, and the rest of it loads.
  const asks = fs.readFileSync(path.join(dir, 'games/oddone-questions.js'), 'utf8'),
    odd = asks.replace(/\[PG-13\]/, '[not kids]'),
    then = loaded();
  assert.notEqual(odd, asks);
  write('games/oddone-questions.js', odd);
  await until(() => loaded() > then, 'the questions', 5000);
  await until(
    () => /!! questions: Not a label: \[not kids\].*left out: How old/.test(log),
    'a line about it\n' + log,
    5000
  );
  // A new language works at once, also for somebody who isn't in a room yet.
  let refused;
  const eve = connect({ url: 'http://127.0.0.1:' + port, visit: true, on: { error: text => (refused = text) } });
  cleanup.push(() => eve.close());
  write('games/lang/xx.js', 'module.exports = { "Wrong code. Check the TV!": "Ay!" };');
  const say = fs.readFileSync(path.join(dir, 'games/say.js'), 'utf8'),
    more = say.replace(/(const LANGUAGES = \{.*?) \}/, "$1, xx: 'Test' }"),
    old = loaded();
  assert.notEqual(more, say);
  write('games/say.js', more);
  await until(() => loaded() > old, 'the new language', 5000);
  eve.send({ t: 'join', code: 'ZZZZ', name: 'Eve', lang: 'xx' });
  await until(() => refused, 'an answer', 5000);
  assert.equal(refused, 'Ay!');
  // The variables in public/vars.css: a change reaches the pages, and a name that isn't there is reported.
  const page = async () => (await fetch('http://127.0.0.1:' + port + '/tv.css')).text(),
    vars = fs.readFileSync(path.join(dir, 'public/vars.css'), 'utf8'),
    reloads = () => log.split('client code changed').length,
    was = reloads();
  assert(!(await page()).includes('var('), 'the TV got a variable');
  write('public/vars.css', vars.replace(/--page: [^;]+/, '--page: #123456'));
  await until(() => reloads() > was, 'the new color', 5000);
  assert((await page()).includes('background: #123456;'), 'the old color is still there');
  assert(!log.includes('no variable'), log);
  write('public/tv.css', 'body { color: var(--gone); }');
  await until(async () => (await page()) && log.includes('!! tv.css: no variable --gone'), 'a word about the missing variable', 5000); // prettier-ignore
});
