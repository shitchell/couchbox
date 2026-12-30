// A game ends when fewer people are left than it needs: when, when not, what it does to points and bets, and what everybody sees.
// And in the games with a field, whoever has left isn't put on it. Time is pretend.
const { assert, english } = require('./helpers'),
  { logs, open, parts } = require('./pretend-room');
let rooms = 0;
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
// A room with these people, a TV, and that game past its rules. Everybody has 2,000 in the bank.
function playing(game, names, { bets, ...options } = {}) {
  const code = 'FE' + LETTERS[Math.floor(rooms / 20)] + LETTERS[rooms++ % 20],
    r = open(code, { release: ws => (ws.pid = null), ...options }),
    tv = r.tv(),
    people = names.map(n => r.join(n));
  r.wait();
  people[0].say({ t: 'menu' });
  people[0].say({ t: 'start', game });
  if (bets) bets(people);
  r.skipTo(people[0], s => !['setup', 'intro'].includes(s.g.phase));
  return { r, tv, people, code };
}
// Time goes by in steps, as for real. Returns after how many seconds the results were there, or null.
function secondsLeft(r, most, frames) {
  for (let ms = 0; ms <= most * 1000; ms += 200) {
    if (r.state().screen !== 'game') return ms / 1000;
    if (frames) for (let i = 0; i < 6; i++) r.frame(1 / 30);
    r.wait();
  }
  return null;
}
const sit = c => c.say({ t: 'sit' }),
  back = (r, c) => r.join('', { me: c.me }),
  bank = (r, name) => r.p(name).bank,
  close = (n, least, most, what) => assert(n !== null && n >= least && n <= most, what + ': ' + n);

// ---- everybody but one leaves, in every game that needs more: it ends soon, with a reason, and nobody wins
for (const [id, { min, ownBank }] of Object.entries(parts.games)) {
  if (min < 2) continue;
  const { r, tv, people } = playing(id, ['Ann', 'Bob', 'Cy', 'Dee']);
  sit(people[3]);
  if (min < 4) assert.equal(secondsLeft(r, 1), null, id + ' ended with enough people');
  people.slice(1, 3).forEach(sit);
  // A reveal is always shown to its end.
  close(secondsLeft(r, 40, true), 5, 30, id);
  assert.equal(english(tv.view.title), 'Not enough players', id);
  assert.equal(tv.view.lines[0], 'It needs ' + min + ' players, so it ended here');
  assert.equal(tv.view.lines.length, ownBank ? 1 : 2);
  for (const p of people) assert.equal(p.view.title, 'Not enough players');
  assert(people[0].view.buttons.some(b => /again/.test(b.label)));
  assert(r.state().players.every(p => !p.wins));
  assert.deepEqual(r.games(), []);
}
assert(logs.some(l => /ended early/.test(l)));

// ---- dropping out for a moment doesn't end it, for long does
{
  const { r, people } = playing('brawl', ['Ann', 'Bob']);
  people[1].leave();
  assert.equal(secondsLeft(r, 40), null, 'didn’t wait for a phone');
  const bob = back(r, people[1]);
  r.wait();
  bob.leave();
  assert.equal(secondsLeft(r, 40), null, 'didn’t start counting again');
  back(r, people[1]).leave();
  close(secondsLeft(r, 60), 44, 60, 'a phone that stays away');
}
// ---- no new round for somebody alone, while the other one may still come back
{
  const { r, tv, people } = playing('brawl', ['Ann', 'Bob']),
    [ann] = people;
  r.skipTo(ann, s => s.g.phase === 'reveal');
  people[1].leave();
  r.wait(16000);
  assert.equal(secondsLeft(r, 15), null);
  assert.deepEqual([r.g().n, r.g().phase], [1, 'reveal']);
  assert.equal(tv.view.note, 'Waiting for players to come back…');
  assert.equal(ann.view.note, tv.view.note);
  ann.say({ t: 'skip' });
  r.wait();
  assert.equal(r.g().n, 2, 'the host can’t go on');
  r.skipTo(ann, s => s.g.phase === 'reveal');
  assert.equal(secondsLeft(r, 7), null);
  back(r, people[1]);
  r.wait();
  r.wait();
  assert.deepEqual([r.g().n, r.g().phase], [3, 'ready'], 'didn’t go on with everybody back');
}
// ---- leaving by mistake, and coming straight back
{
  const { r, people } = playing('trivia', ['Ann', 'Bob']);
  sit(people[1]);
  assert.equal(secondsLeft(r, 5), null);
  sit(people[1]);
  assert.equal(secondsLeft(r, 15), null, 'ended with everybody back');
}
// ---- somebody who waits to jump in is as good as playing
{
  const { r, people } = playing('telephone', ['Ann', 'Bob', 'Cy']);
  const dee = r.join('Dee');
  sit(dee);
  assert.deepEqual(r.g().waiting, [r.p('Dee').id]);
  sit(people[2]);
  assert.equal(secondsLeft(r, 20), null, 'ended with somebody about to jump in');
}
// ---- everybody gone: asleep, and resumes. Or with only the TV on: they may all be back in a moment
for (const tvToo of [true, false]) {
  const { r, tv, people } = playing('blast', ['Ann', 'Bob']);
  people.forEach(p => p.leave());
  if (tvToo) tv.leave();
  for (let i = 0; i < 100; i++) r.wait(1000);
  assert.equal(r.state().screen, 'game', 'ended with nobody there');
  assert.equal(r.state().asleep, tvToo);
  const ann = back(r, people[0]);
  assert.equal(secondsLeft(r, 25), null, 'no time for the second one to come back');
  back(r, people[1]);
  assert.equal(secondsLeft(r, 25), null);
  ann.leave();
}
// ---- after a restart too
{
  const { r, people, code } = playing('blast', ['Ann', 'Bob']);
  r.wait();
  const later = open(code);
  back(later, people[0]);
  assert.equal(secondsLeft(later, 40), null);
  close(secondsLeft(later, 10), 0, 8, 'the other one never came');
}
// ---- paused: for as long as they like
{
  const { r, people } = playing('brawl', ['Ann', 'Bob']);
  people[0].say({ t: 'pause' });
  sit(people[1]);
  assert.equal(secondsLeft(r, 90), null, 'ended while paused');
  people[0].say({ t: 'pause' });
  assert.equal(secondsLeft(r, 5), null, 'no time after the pause');
  close(secondsLeft(r, 20), 0, 8, 'after the pause');
}
// ---- games for one: fine alone, but not with nobody
for (const game of ['maze', 'snake', 'farm']) {
  const { r, tv, people } = playing(game, ['Ann']);
  assert.equal(secondsLeft(r, 20), null, 'alone');
  sit(people[0]);
  close(secondsLeft(r, 15), 5, 11, game);
  assert.equal(tv.view.lines[0], 'Nobody is left to play, so it ended here');
}
// ---- somebody alone with bots: they count, until they go
{
  const { r, tv, people } = playing('maze', ['Ann']),
    [ann] = people;
  ann.say({ t: 'menu' });
  for (let i = 0; i < 2; i++) ann.say({ t: 'addBot' });
  const phones = r.room.bots().map(({ token }) => r.join('', { token, bot: true }));
  ann.say({ t: 'start', game: 'brawl' });
  r.skipTo(ann, s => s.g.phase === 'fight');
  assert.equal(secondsLeft(r, 20), null, 'bots don’t count');
  for (const b of r.room.bots()) ann.say({ t: 'kick', id: b.id });
  assert(phones.every(p => !p.ws.pid));
  close(secondsLeft(r, 20, true), 5, 12, 'without its bots');
  assert.equal(tv.view.lines[0], 'It needs 2 players, so it ended here');
  assert(/^Just practice/.test(tv.view.lines[1]), 'points weren’t kept, so don’t say they were');
  assert.equal(bank(r, 'Ann'), 2000);
}
// ---- points stay, bets on the winner go back, a round that was over has been paid
{
  const { r, tv, people } = playing('brawl', ['Ann', 'Bob', 'Cy'], {
      bets: ([ann, bob]) => {
        ann.say({ t: 'bet', id: ann.view.bet.id, who: ann.view.bet.who[0].id, amt: 500 });
        bob.say({ t: 'bet', id: bob.view.bet.id, who: bob.view.bet.who[0].id, amt: 300 });
      },
    }),
    [ann, bob, cy] = people;
  assert.equal(bank(r, 'Ann'), 1500);
  r.skipTo(ann, s => s.g.phase === 'fight');
  sit(cy);
  sit(bob); // so Ann is the last one standing
  while (r.g().phase === 'fight') {
    r.frame(0.1);
    r.wait();
  }
  const { score } = r.p('Ann');
  assert(score >= 500);
  close(secondsLeft(r, 10), 5, 7, 'the next round came, or the reveal was cut short');
  assert.equal(bank(r, 'Ann'), 2000 + score);
  assert.equal(bank(r, 'Bob'), 2000 + r.p('Bob').score);
  assert.equal(ann.view.news, 'The game ended early, so you get your bet back');
  assert.equal(cy.view.news, null);
  assert(tv.view.chips.every(c => c.points === 'returned') && tv.view.chips.length === 2);
  const banks = () => r.state().players.map(p => p.bank),
    before = banks();
  assert.equal(ann.view.score, before[0].toLocaleString('en-US'), 'the bar');
  ann.say({ t: 'menu' });
  r.wait();
  assert.deepEqual(banks(), before, 'counted twice');
}
// ---- the last round is decided: it ends as always, with a winner, a win and history
{
  const { r, tv, people } = playing('brawl', ['Ann', 'Bob']);
  r.skipTo(people[0], s => s.g.n === 5 && s.g.phase === 'fight');
  sit(people[1]);
  assert(secondsLeft(r, 20, true) !== null);
  assert.equal(tv.view.title, 'Ann wins!');
  assert.equal(r.p('Ann').wins, 1);
  assert.equal(r.games().length, 1);
}
// ---- poker: the hand is played out, so leaving doesn't save a bad one, and then no new one is dealt to somebody who's away
{
  const { r, tv, people } = playing('poker', ['Ann', 'Bob']);
  assert.equal(r.g().phase, 'bet');
  const { put } = r.g().h,
    pot = Object.values(put).reduce((a, b) => a + b);
  assert(pot > 0);
  people[1].leave();
  for (let i = 0; r.state().screen === 'game'; i++) {
    assert(i < 450, 'went on without him');
    if (r.g().phase === 'bet') people[0].act({ k: r.g().n + '.' + r.g().h.seq, do: 'raise', to: 400 });
    r.wait();
  }
  assert(r.g().n < 6, 'played all its hands with nobody there');
  const { bank: a } = r.p('Ann'),
    { bank: b } = r.p('Bob');
  assert(a > 2000 && b < 2000, 'his blinds came back');
  assert.equal(a + b, 4000);
  assert.equal(tv.view.lines[0], 'It needs 2 players, so it ended here');
}
// ---- blackjack goes on with one
{
  const { r, people } = playing('brawl', ['Ann', 'Bob']);
  people[0].say({ t: 'menu' });
  people[0].say({ t: 'start', game: 'poker' });
  people[0].act({ set: 'kind', v: 'blackjack' });
  r.skipTo(people[0], s => s.g.phase === 'stake');
  sit(people[1]);
  assert.equal(secondsLeft(r, 30), null);
}

// ---- nobody who has left is on the field, or in the way of the others
for (const [game, field] of Object.entries({ brawl: 'b', blast: 'b', maze: 'b', snake: 's', farm: 'v', hop: 'v' })) {
  const { r, tv, people } = playing(game, ['Ann', 'Bob', 'Cy']),
    { id } = r.p('Cy');
  assert(r.g()[field][id], game);
  sit(people[2]);
  r.skipTo(people[0], s => s.g.n === 2 && ['ready', 'aim', 'fight', 'run', 'play'].includes(s.g.phase));
  assert.deepEqual(Object.keys(r.g()[field]).sort(), [r.p('Ann').id, r.p('Bob').id].sort(), game);
  tv.got = [];
  tv.ws.bufferedAmount = 0; // or it gets no frames
  r.frame(0.2);
  const f = tv.got.find(m => m.t === 'f').f;
  assert.equal((f[field] || f.t).length, 2, game + ' shows somebody who left');
  // Coming back in the middle is fine.
  sit(people[2]);
  for (let i = 0; i < 20; i++) {
    r.frame(0.1);
    r.wait();
  }
  if (!['snake', 'farm', 'hop'].includes(game)) assert.equal(people[2].view.title, 'You’re in!');
  r.skipTo(people[0], s => s.screen === 'final' || s.g.phase === 'reveal');
  r.wait();
}
assert.deepEqual(
  logs.filter(l => l.startsWith('!!')),
  []
);
console.log('PASS');
process.exit(0);
