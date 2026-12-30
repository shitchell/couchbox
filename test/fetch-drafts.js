// fetch-drafts.sh with a repo of our own: games come, change and go in the folder, and nothing else does.
const { assert, ROOT, run, sleep, until } = require('./helpers'),
  { execFileSync, spawn } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
run(async cleanup => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-fetch-')),
    repo = path.join(dir, 'repo'),
    into = path.join(dir, 'live'),
    // Not somebody's own settings or wrapper: only what git needs.
    env = {
      PATH: '/usr/bin:/bin',
      HOME: dir,
      GIT_AUTHOR_NAME: 't',
      GIT_AUTHOR_EMAIL: 't@t',
      GIT_COMMITTER_NAME: 't',
      GIT_COMMITTER_EMAIL: 't@t',
    },
    git = (...a) => execFileSync('git', ['-C', repo, ...a], { env, encoding: 'utf8' }),
    write = (name, text) => fs.writeFileSync(path.join(repo, name), text),
    push = () => (git('add', '-A'), git('commit', '-qm', 'x')),
    live = () => fs.readdirSync(into).sort().join(),
    read = name => fs.readFileSync(path.join(into, name), 'utf8');
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(repo);
  git('init', '-q', '-b', 'main');
  write('server.js', 'main');
  push();
  let log = '';
  const p = spawn('bash', [path.join(ROOT, 'fetch-drafts.sh'), into, '0.2'], { env: { ...env, DRAFTS_REPO: repo } });
  p.stdout.on('data', d => (log += d));
  p.stderr.on('data', d => (log += d));
  cleanup.push(() => p.kill());
  await until(() => fs.existsSync(into), 'the folder');
  await sleep(600);
  assert.equal(live(), '', 'took something from main');

  git('checkout', '-q', '--orphan', 'drafts');
  git('rm', '-qrf', '.');
  write('ducks.js', 'one');
  write('README.md', 'not a game');
  fs.symlinkSync('/etc/passwd', path.join(repo, 'sly.js'));
  push();
  await until(() => live() === 'ducks.js', 'a new game ' + log);
  const before = fs.statSync(path.join(into, 'ducks.js')).mtimeMs;
  write('cows.js', 'moo');
  push();
  await until(() => live() === 'cows.js,ducks.js', 'a second one');
  assert.equal(fs.statSync(path.join(into, 'ducks.js')).mtimeMs, before, 'touched one that didn’t change');
  write('ducks.js', 'two');
  fs.rmSync(path.join(repo, 'cows.js'));
  push();
  await until(() => live() === 'ducks.js' && read('ducks.js') === 'two', 'a change, and one gone');

  // No connection: what's there stays.
  fs.renameSync(repo, repo + '-away');
  await sleep(600);
  assert.equal(live(), 'ducks.js');
  fs.renameSync(repo + '-away', repo);
  write('ducks.js', 'three');
  push();
  await until(() => read('ducks.js') === 'three', 'it to carry on');
  assert.equal(p.exitCode, null);
}, 40);
