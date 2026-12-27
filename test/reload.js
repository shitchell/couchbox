// Saving a file under games/, folders and new ones included, swaps it in; one that doesn't load leaves the old code running.
// Works on a copy, so nobody else's test sees the broken file.
const { assert, ROOT, run, until } = require('./helpers'),
  { spawn, spawnSync } = require('child_process'),
  connect = require('../bots/client'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
run(async cleanup => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-reload-'));
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const f of ['bots', 'games', 'geo', 'public', ...fs.readdirSync(ROOT).filter(f => /\.(js|json)$/.test(f))])
    fs.cpSync(path.join(ROOT, f), path.join(dir, f), { recursive: true });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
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
  await page();
  assert(log.includes('!! tv.css: no variable --gone'), 'nobody heard about the missing variable');
});
