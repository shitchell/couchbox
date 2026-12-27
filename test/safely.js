// Saving and loading files when things go wrong: a disk that can't be written to, and files that are damaged.
const { assert, run, sleep, startServer, until } = require('./helpers'),
  { dir, logs, open } = require('./pretend-room'),
  { createMemory } = require('../seen'),
  { readJson, writeSafely } = require('../files'),
  connect = require('../bots/client'),
  fs = require('fs'),
  path = require('path');
const text = f => fs.readFileSync(f, 'utf8'),
  quiet = fn => {
    // what goes wrong here is meant to
    const real = console.log,
      said = [];
    console.log = (...a) => said.push(a.join(' '));
    try {
      return [fn(), said.join('\n')];
    } finally {
      console.log = real;
    }
  };
// A folder in its place: nothing can be written there, whoever runs this.
const block = f => fs.mkdirSync(f + '.tmp', { recursive: true }),
  unblock = f => fs.rmSync(f + '.tmp', { recursive: true, force: true });

function files() {
  const f = path.join(dir, 'x.json'),
    realNow = Date.now;
  assert(writeSafely(f, '[1]') && text(f) === '[1]' && !fs.existsSync(f + '.tmp'));
  block(f);
  let [ok, said] = quiet(() => writeSafely(f, '[2]'));
  assert(ok === false && text(f) === '[1]' && /!!.*x\.json/.test(said), said);
  unblock(f);
  [ok, said] = quiet(() => writeSafely(f, '[2]'));
  assert(ok === false && !said, 'tried again at once');
  Date.now = () => realNow() + 6000;
  assert(writeSafely(f, '[2]') && text(f) === '[2]');
  Date.now = realNow;

  assert.equal(readJson(path.join(dir, 'none.json')), undefined);
  assert.deepEqual(readJson(f, Array.isArray), [2]);
  for (const [i, bad] of ['[1, 2', '', '{}'].entries()) {
    fs.writeFileSync(f, bad);
    [ok, said] = quiet(() => readJson(f, Array.isArray));
    assert(ok === undefined && /!!.*damaged/.test(said), said);
    assert(!fs.existsSync(f) && text(f + '.damaged' + (i ? i + 1 : '')) === bad, 'an earlier one was written over');
  }
}

// Damaged files of a room: put aside, and the room works.
function damaged() {
  const file = kind => path.join(dir, 'BBBB' + kind + '.json');
  for (const [kind, bad] of [
    ['', '{"players":[null]}'],
    ['.games', '[{"at":1},{"at"'],
    ['.seen', '[]'],
  ])
    fs.writeFileSync(file(kind), bad);
  const [r] = quiet(() => open('BBBB'));
  assert.equal(text(file('') + '.damaged'), '{"players":[null]}');
  assert.equal(text(file('.games') + '.damaged'), '[{"at":1},{"at"');
  assert.equal(text(file('.seen') + '.damaged'), '[]');
  const ann = r.join('Ann');
  ann.say({ t: 'menu' });
  assert.equal(r.state().screen, 'menu');
}

// A room that can't save plays on, and catches up later: with the finished game and what was seen, too.
function full() {
  const r = open('CCCC'),
    ann = r.join('Ann'),
    all = ['', '.games', '.seen'].map(kind => path.join(dir, 'CCCC' + kind + '.json'));
  r.join('Bob');
  assert(r.room.saved());
  all.forEach(block);
  const [, said] = quiet(() => {
    ann.say({ t: 'start', game: 'trivia' });
    for (
      let i = 0;
      !/wins!|tie!/.test(((ann.tvLike || ann).view || {}).title) && !/Good game/.test(ann.view.title);
      i++
    ) {
      assert(i < 400, 'stuck without a disk');
      ann.say({ t: 'skip' });
      r.wait();
      if (ann.view.options) ann.act({ q: 0, pick: 0 });
    }
  });
  assert(!r.room.saved() && r.state().screen === 'lobby', 'it did save');
  assert(said.includes('CCCC.json') && said.includes('CCCC.seen.json') && !fs.existsSync(all[1]), said);
  all.forEach(unblock);
  r.wait(6000);
  assert(r.room.saved() && r.state().screen === 'final');
  assert.equal(r.games().length, 1, 'the finished game is lost');
  assert(Object.keys(createMemory(all[2]).of(r.p('Ann').id)).length > 5);
}

// The same for a real server, where it happens in a timer.
async function server(cleanup) {
  const s = await startServer({ BETS: '0' });
  cleanup.push(s.stop);
  const code = await s.openRoom(),
    ann = connect({ url: s.url, code, name: 'Ann' });
  cleanup.push(ann.close);
  await until(() => ann.v, 'Ann');
  const file = path.join(s.dir, code + '.json');
  await sleep(300);
  block(file);
  ann.send({ t: 'menu' });
  await until(() => ann.v.cards, 'the menu, without a disk', 5000);
  await until(() => s.log().includes('!!'), 'a word about it');
  assert.equal(s.state().screen, 'lobby');
  unblock(file);
  await until(() => s.state().screen === 'menu', 'it to be saved', 8000);
  assert(ann.up, 'the server stopped');
}
run(async cleanup => {
  files();
  damaged();
  full();
  assert(!logs.some(l => l.includes('!!')), logs.join('\n'));
  const pretend = Date.now;
  Date.now = () => performance.timeOrigin + performance.now();
  await server(cleanup);
  Date.now = pretend;
});
