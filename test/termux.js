// termux.sh with a repo of our own: going to dev and back, with the same rooms, with and without a connection.
const { assert, ROOT, run, until } = require('./helpers'),
  { execFileSync, spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
run(async cleanup => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-termux-')),
    repo = path.join(dir, 'repo'),
    phone = path.join(dir, 'phone'),
    env = {
      PATH: path.dirname(process.execPath) + ':/usr/bin:/bin',
      HOME: dir,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
    git = (...a) => execFileSync('git', ['-C', repo, ...a], { env, encoding: 'utf8' }),
    // Stands in for the server: says which one it is, and adds to the room.
    server = name =>
      `const fs = require('fs'); fs.mkdirSync('rooms', { recursive: true }); fs.appendFileSync('rooms/ABCD.json', '${name} ');
console.log('RUNS ${name}', process.env.SITE_LABEL || 'no label'); setInterval(() => {}, 1000);`,
    commit = name => (
      fs.writeFileSync(path.join(repo, 'server.js'), server(name)),
      git('add', '-A'),
      git('commit', '-qm', name)
    ),
    room = where => fs.readFileSync(path.join(phone, where, 'ABCD.json'), 'utf8').trim();
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  // Runs it until the server is up, or it gives up. Returns what it said.
  const start = async (...words) => {
    const p = spawn('bash', ['termux.sh', ...words], { cwd: phone, env });
    let out = '';
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (out += d));
    const gone = new Promise(r => p.on('exit', r));
    cleanup.push(() => p.kill());
    await until(() => /RUNS .*\n/.test(out) || p.exitCode !== null, 'the server: ' + words + '\n' + out);
    p.kill('SIGINT');
    await gone;
    return out;
  };

  fs.mkdirSync(repo);
  git('init', '-q', '-b', 'main');
  for (const f of ['termux.sh', '.gitignore']) fs.copyFileSync(path.join(ROOT, f), path.join(repo, f));
  fs.writeFileSync(path.join(repo, 'package-lock.json'), '{}');
  commit('main1');
  // As small as a clone can be: it only knows main.
  execFileSync('git', ['clone', '-q', '--depth', '1', 'file://' + repo, phone], { env });
  for (const f of ['ws', 'qrcode']) fs.mkdirSync(path.join(phone, 'node_modules', f), { recursive: true });
  assert.match(await start(), /RUNS main1 no label/);

  const none = await start('dev');
  assert.match(none, /Couldn't switch to dev/, 'there is no dev yet');
  assert.match(await start(), /RUNS main1/, 'and then it works as before');
  assert.match(await start('nonsense'), /It knows: dev, main, new-games/);

  git('checkout', '-q', '-b', 'dev');
  commit('dev1');
  assert.match(await start('dev'), /RUNS dev1 dev/);
  assert.equal(room('rooms'), 'main1 main1 dev1', 'the rooms went along');
  assert.equal(room('rooms-before-switch'), 'main1 main1');
  commit('dev2');
  assert.match(await start(), /RUNS dev1 dev/, 'it stays on dev, and updates only when asked');
  assert.match(await start('dev'), /RUNS dev2 dev/);

  git('checkout', '-q', 'main');
  commit('main2');
  assert.match(await start('main'), /RUNS main2 no label/);
  assert.equal(room('rooms'), 'main1 main1 dev1 dev1 dev2 main2');
  assert.equal(room('rooms-before-switch'), 'main1 main1 dev1 dev1 dev2');

  // No connection: what the phone has.
  fs.renameSync(repo, repo + '-away');
  const alone = await start('dev');
  assert.match(alone, /Couldn't get the newest dev/);
  assert.match(alone, /RUNS dev2 dev/);

  // Something changed by hand isn't thrown away.
  fs.appendFileSync(path.join(phone, 'server.js'), '\n// mine');
  assert.match(await start('main'), /Couldn't switch to main/);
  assert.match(fs.readFileSync(path.join(phone, 'server.js'), 'utf8'), /mine/);

  // Keeping the phone awake, and saying so when that doesn't work
  const lock = path.join(dir, 'termux-wake-lock'),
    says = text => fs.writeFileSync(lock, '#!/bin/sh\n' + text + '\n', { mode: 0o755 });
  assert.match(await start(), /Couldn't keep this phone awake/, 'there is no such command');
  env.PATH += ':' + dir;
  says('true');
  assert.match(await start(), /This phone stays awake/);
  says('echo Error: app is in background; exit 1');
  assert.match(await start(), /Couldn't keep this phone awake \(termux-wake-lock: Error: app/);
  fs.rmSync(lock);
  assert(fs.existsSync(path.join(phone, 'rooms/stopped')), 'somebody stopped it: for the diary');
}, 50);
