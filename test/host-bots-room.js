// The bots a host adds, as the room sees them: who may, seats, games that count, and when they go home. Time is pretend.
const { assert } = require('./helpers'),
  { logs, open } = require('./pretend-room');
// Plays the part of bots/crew.js: a phone for every bot that should be there. Returns them by name.
function crew(r) {
  const on = {};
  return () => {
    for (const { token, name } of r.room.bots())
      if (!on[name] || !on[name].ws.pid) on[name] = r.join('', { token, bot: true });
    return on;
  };
}
const start = (code, names = ['Ann'], options = { release: ws => (ws.pid = null) }) => {
  const r = open(code, options),
    people = names.map(n => r.join(n));
  return { r, people, ann: people[0], arrive: crew(r) };
};
const bots = r => r.state().players.filter(p => p.bot && !p.out);
const list = c => c.view.settings.bots.list;
const BANKS = r =>
  r
    .state()
    .players.filter(p => !p.bot)
    .map(p => [p.bank, p.wins]);

// ---- only the host, and never a bot
{
  const { r, people, ann, arrive } = start('BBBB', ['Ann', 'Bob']);
  people[1].say({ t: 'addBot' });
  assert.equal(bots(r).length, 0, 'somebody who isn’t host added a bot');
  assert.equal(people[1].view.settings.bots, null);
  ann.say({ t: 'set', id: 'botSkill', value: 'impossible' });
  ann.say({ t: 'addBot', skill: 'hard', name: 'Ann', claude: 'haiku' });
  ann.say({ t: 'set', id: 'botSkill', value: 'hard' });
  ann.say({ t: 'addBot' });
  assert.deepEqual(
    r.room.bots().map(b => [b.name, b.skill, Object.keys(b).length]),
    [
      ['Bot Ada', 'normal', 4],
      ['Bot Bolt', 'hard', 4],
    ]
  );
  assert.deepEqual(
    list(ann).map(b => b.note),
    ['On its way…', 'On its way…']
  );
  const on = arrive();
  r.wait();
  assert.deepEqual(
    list(ann).map(b => b.note),
    ['Normal', 'Hard']
  );
  people[1].say({ t: 'kick', id: bots(r)[0].id });
  assert.equal(bots(r).length, 2);
  // One from the command line is in the list too, and a new one gets another name.
  const cli = r.bot('Bot Chip');
  ann.say({ t: 'addBot' });
  assert.deepEqual(
    bots(r).map(b => b.name),
    ['Bot Ada', 'Bot Bolt', 'Bot Chip', 'Bot Dot']
  );
  assert.equal(list(ann)[2].note, 'Started on a computer');
  ann.say({ t: 'kick', id: r.p('Bot Chip').id });
  assert(cli.got.some(m => m.t === 'gone'));
  ann.say({ t: 'kick', id: r.p('Bot Ada').id });
  assert(on['Bot Ada'].got.some(m => m.t === 'gone') && !on['Bot Ada'].ws.pid);
  assert.equal(r.room.bots().length, 2);
  // Alone with bots, one of them is host for the moment. It can't bring its friends.
  arrive();
  people.forEach(p => p.leave());
  r.tv();
  r.wait(16000);
  on['Bot Bolt'].say({ t: 'addBot' });
  assert.equal(bots(r).length, 2, 'a bot added a bot');
}
// ---- a refusal from rooms.js reaches the phone, and adds nothing
{
  const { r, ann } = start('CCCC', ['Ann'], { admitBot: () => ({ refused: 'No' }) });
  ann.say({ t: 'addBot' });
  assert.equal(ann.error, 'No');
  assert.equal(bots(r).length, 0);
}
// ---- a full room: people first, also in the middle of a game
{
  const { r, ann, arrive } = start('DDDD');
  for (let i = 0; i < 12; i++) ann.say({ t: 'addBot' });
  assert.equal(bots(r).length, 11);
  assert.equal(ann.error, 'The room is full');
  const on = arrive();
  assert.equal(r.bot('Bot Zed').error, 'The room is full');
  ann.say({ t: 'start', game: 'trivia' });
  r.skipTo(ann, s => s.g.phase === 'ask');
  assert.equal(r.g().ids.length, 12);
  const bob = r.join('Bob');
  assert(!bob.error, bob.error);
  assert.equal(bots(r).length, 10);
  assert.equal(r.room.bots().length, 10);
  assert.equal(Object.values(on).filter(c => c.got.some(m => m.t === 'gone')).length, 1);
  assert(/made room for Bob/.test(ann.view.settings.bots.news));
  const colors = r
    .state()
    .players.filter(p => !p.out)
    .map(p => p.color);
  assert(colors.every(Boolean), 'somebody without a color');
  assert.equal(new Set(colors).size, 12, 'two people with one color');
  bob.say({ t: 'sit' });
  r.skipTo(ann, s => s.screen === 'final');
  assert(r.g().ids.includes(r.p('Bob').id));
  ann.say({ t: 'menu' });
  r.wait();
  assert.equal(r.state().players.length, 12, 'the one that left still has a seat');
  // between games as well
  assert(!r.join('Cy').error);
  assert.equal(r.state().players.length, 12);
  for (let i = 0; i < 9; i++) assert(!r.join('P' + i).error);
  assert.equal(bots(r).length, 0);
  assert.equal(r.join('Late').error, 'The room is full');
}
// ...and a person who's away for a moment keeps their seat when there's a bot to go
{
  const { r, ann, arrive } = start('EEEE', ['Ann', 'Bob']);
  for (let i = 0; i < 10; i++) ann.say({ t: 'addBot' });
  arrive();
  ann.leave();
  r.wait(20000);
  assert(!r.join('Cy').error);
  assert(r.p('Ann') && bots(r).length === 9, 'a person went instead of a bot');
}
// A bot of the host's whose program is away isn't somebody else's to take over.
{
  const { r, ann, people } = start('EFEF', ['Ann']);
  ann.say({ t: 'addBot' });
  people[0].leave();
  r.wait(20000);
  assert.equal(r.bot('Bot Ada').error, 'Somebody already has that name');
}
// ---- a game of people keeps counting, whatever a bot does
{
  const { r, people, ann, arrive } = start('FFFF', ['Ann', 'Bob']);
  ann.say({ t: 'start', game: 'trivia' });
  r.skipTo(ann, s => s.g.phase === 'ask');
  ann.say({ t: 'addBot' });
  const robo = arrive()['Bot Ada'];
  robo.say({ t: 'sit' });
  r.wait();
  assert(!r.g().ids.includes(r.p('Bot Ada').id) && !r.g().waiting.length, 'it joined a game that counts');
  assert.equal(list(ann)[0].note, 'Waiting for the next game');
  // Nor may it meddle from outside.
  const bad = robo.view.shop.find(x => x.who);
  assert(bad, 'nothing to test with');
  robo.say({ t: 'buy', item: bad.id, who: r.p('Bob').id });
  assert.equal(r.p('Bot Ada').bank, 2000, 'a waiting bot sabotaged a game that counts');
  people[1].act({ pick: r.g().right, q: r.g().n });
  r.skipTo(ann, s => s.screen === 'final');
  assert.equal(r.games().length, 1);
  assert.equal(r.p('Bob').wins, 1);
  // The next one has it from the start, and changes nothing.
  const before = BANKS(r);
  ann.say({ t: 'start', game: 'trivia' });
  assert.equal(r.g().ids.length, 3);
  r.skipTo(ann, s => s.g.phase === 'ask');
  ann.act({ pick: r.g().right, q: r.g().n });
  // That's practice already, so another one may join in.
  ann.say({ t: 'addBot' });
  arrive()['Bot Bolt'].say({ t: 'sit' });
  r.wait();
  r.skipTo(ann, s => s.g.phase === 'ask');
  assert(r.g().ids.includes(r.p('Bot Bolt').id));
  // Removed in the middle: nobody waits for it, and it stays practice.
  ann.say({ t: 'kick', id: r.p('Bot Ada').id });
  ann.say({ t: 'kick', id: r.p('Bot Bolt').id });
  ann.say({ t: 'kick', id: r.p('Bob').id });
  assert(r.p('Bob'), 'a person was removed in the middle of a game');
  assert.equal(list(ann).length, 0);
  // Their names are free again, but their seats are gone.
  const [old] = r.state().players.filter(p => p.name === 'Bot Ada'),
    cli = r.bot('Bot Ada');
  assert(!cli.error && list(ann).length === 1 && list(ann)[0].id !== old.id);
  ann.say({ t: 'kick', id: list(ann)[0].id });
  ann.act({ pick: 0, q: r.g().n });
  people[1].act({ pick: 0, q: r.g().n });
  r.wait();
  assert.notEqual(r.g().phase, 'ask', 'waiting for bots that were removed');
  r.skipTo(ann, s => s.screen === 'final');
  assert.deepEqual(BANKS(r), before);
  assert.equal(r.games().length, 1);
}
// ---- asleep: they stop, keep their seats, and are back when somebody is
{
  const { r, ann, arrive } = start('GGGG');
  ann.say({ t: 'addBot' });
  arrive();
  ann.say({ t: 'start', game: 'maze' });
  r.wait();
  ann.leave();
  r.wait(3000);
  assert.equal(r.room.bots().length, 1, 'gone after a hiccup');
  r.wait(3000);
  assert.equal(r.room.bots().length, 0, 'still playing in an empty room');
  assert(r.state().pausedAt, 'a bot kept the room awake');
  r.wait(5 * 60000);
  assert.equal(bots(r).length, 1);
  const back = r.join('', { me: ann.me });
  assert.equal(r.room.bots().length, 1);
  arrive();
  r.wait();
  assert(!r.state().pausedAt && !r.p('Bot Ada').sit);
  // The same between games, where they've been away for longer than a phone may be.
  back.say({ t: 'menu' });
  back.leave();
  r.wait(5000);
  arrive()['Bot Ada'].leave();
  const cli = r.bot('Robo');
  r.wait(60000);
  assert.equal(r.room.bots().length, 0, 'a bot woke the room up');
  cli.leave();
  const again = r.join('', { me: ann.me });
  r.wait();
  assert.equal(r.room.bots().length, 1, 'gone before it could come back');
  arrive();
  // A TV that's still on doesn't count as company.
  const tv = r.tv();
  again.leave();
  for (let i = 0; i < 9; i++) r.wait(60000);
  assert.equal(r.room.bots().length, 1);
  for (let i = 0; i < 2; i++) r.wait(60000);
  assert.equal(r.room.bots().length, 0, 'still there after 10 minutes without people');
  assert(tv.view);
  const later = r.join('', { me: ann.me });
  assert(/nobody was here/.test(later.view.settings.bots.news));
  later.say({ t: 'addBot' });
  assert.equal(later.view.settings.bots.news, null, 'old news');
}
// ---- a restart: back if that was quick, and otherwise gone, with a word to the host
{
  const { ann, r } = start('HHHH');
  ann.say({ t: 'addBot' });
  const quick = start('HHHH', []).r;
  assert.equal(quick.join('', { me: ann.me }).view.settings.bots.list.length, 1);
  assert.equal(quick.room.bots().length, 1);
  start('KKKK', []).r.wait(11 * 60000); // only the clock moves on
  const slow = start('HHHH', []).r;
  slow.wait();
  assert.equal(slow.room.bots().length, 0);
  assert(/nobody was here/.test(slow.join('', { me: ann.me }).view.settings.bots.news));
}
// ---- bots that can't be kept running are asked for twice, and gone after 45 seconds. Nobody waits for them meanwhile
{
  const { r, ann, arrive } = start('JJJJ');
  ann.say({ t: 'addBot' });
  const on = arrive();
  r.wait();
  on['Bot Ada'].leave();
  r.wait(10000);
  const again = () => r.room.bots().map(b => b.again);
  assert.deepEqual(again(), [undefined]);
  for (const n of [1, 2]) {
    r.wait(6000);
    assert.deepEqual(again(), [n], 'didn’t ask for it');
    r.wait(9000);
    assert.deepEqual(again(), [n], 'asked too soon');
  }
  // Back in time: it stays, and the next time it gets all its chances again.
  arrive();
  r.wait();
  on['Bot Ada'].leave();
  r.wait(16000);
  assert.deepEqual(again(), [3]);
  r.wait(60000); // the clock stood still for everybody: that isn't two chances
  assert.deepEqual(again(), [4]);
  r.wait(16000);
  assert.equal(bots(r).length, 0);
  assert(/stopped working/.test(ann.view.settings.bots.news));
  assert(logs.some(l => /JJJJ a bot left: it never came back/.test(l)));
}
// ---- no memory left to start their program: the server goes on
{
  const child = require('child_process'),
    { fork } = child,
    said = [];
  child.fork = () => {
    throw Error('spawn ENOMEM');
  };
  const keeper = require('../bots/keeper')({ address: () => '', log: (...a) => said.push(a.join(' ')) });
  child.fork = fork;
  keeper.want([{ code: 'BBBB', bots: [{}] }]);
  assert(/ENOMEM/.test(said[0]) && keeper.works());
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit();
