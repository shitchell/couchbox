// Scribble Swap's rules: who gets which start, turning the page, what's kept of a drawing, hearts, and people who come and go.
const assert = require('assert'),
  { open } = require('./pretend-room'),
  { drawing } = require('../games/lib'),
  { POINTS } = require('../games/scribble')._;
let made = 0;
const LINE = n => [{ c: 1, p: [n, 1, n, 900] }];
// A room with the game past its rules. set: options, such as { deal: 'pick' }
function game(names, set = {}) {
  const r = open('SCR' + 'BCDFGHJKLMNPQRSTVWXYZ'[made++]),
    all = names.map(name => r.join(name));
  r.tvs = r.tv();
  all[0].say({ t: 'start', game: 'scribble' });
  for (const k in set) all[0].act({ set: k, v: set[k] });
  r.skipTo(all[0], S => S.g.phase !== 'setup' && S.g.phase !== 'intro');
  r.id = c => c.me.id;
  r.all = all;
  r.send = (c, more) => c.act({ key: c.view.draw.key, drawing: LINE(5), ...more });
  // Until it's that phase, without skipping
  r.until = (phase, ms = 200) => {
    for (let i = 0; r.g().phase !== phase; i++) {
      assert(i < 3000, 'never got to ' + phase + ', at ' + r.g().phase);
      r.wait(ms);
    }
  };
  return r;
}

// ---- dealt at random: never your own, and everybody a different one
for (let i = 0; i < 8; i++) {
  const r = game(['Ann', 'Bob', 'Cy', 'Dee'].slice(0, 2 + (i % 3)));
  r.all.forEach((c, k) => r.send(c, { drawing: LINE(100 + k) }));
  r.wait();
  assert.equal(r.g().phase, 'gallery', 'everybody was done, so it goes on');
  assert.deepEqual(
    r.tvs.view.deal.cards.map(c => c.who.name),
    r.all.map(c => c.view.me.name)
  );
  r.until('make');
  const { hand, starts } = r.g();
  assert.equal(new Set(Object.values(hand)).size, r.all.length);
  for (const c of r.all) {
    assert.notEqual(starts[hand[r.id(c)]].by, r.id(c), 'got their own');
    assert.deepEqual(c.view.draw.start.drawing, starts[hand[r.id(c)]].d);
  }
}

// ---- making something: a turned page, parts, changing your mind, and nothing at all
{
  const r = game(['Ann', 'Bob', 'Cy', 'Dee'], { rounds: '1' }),
    [ann, bob, cy, dee] = r.all;
  assert.equal(r.g().phase, 'start');
  ann.act({ key: 'x', drawing: LINE(1) });
  assert(!r.g().sent[r.id(ann)], 'another question’s answer');
  r.send(ann, { drawing: [] });
  assert.equal(ann.error, 'Draw something first!');
  r.send(ann);
  r.send(bob, { part: 1 });
  assert(ann.view.title === 'Done!' && bob.view.draw, 'a part isn’t the end of it');
  ann.say({ t: 'skip' }); // the host is in a hurry
  r.wait();
  const starts = r.g().starts;
  assert.deepEqual(
    starts.map(s => s.by),
    [r.id(ann), r.id(bob), null, null],
    'ours for whoever drew nothing'
  );
  assert.notDeepEqual(starts[2].d, starts[3].d);
  r.until('make');
  r.send(ann, { turn: 3 });
  assert.deepEqual([ann.view.title, ann.view.art.turn], ['Done!', 3]);
  ann.say(ann.view.buttons[0].send);
  assert(ann.view.draw, 'can draw some more');
  r.send(ann, { drawing: LINE(7), turn: 9 });
  assert.deepEqual(r.g().work[r.id(ann)], { d: LINE(7), turn: 0 }, 'an odd turn is none');
  r.send(bob, { drawing: [], turn: 1 }); // a K on its side is a table
  const before = bob.got.length;
  r.send(cy, { part: 1 });
  assert.equal(bob.got.length, before, 'others’ drawings aren’t sent around');
  dee.leave();
  r.wait(20000); // away, so nobody waits for them; but Cy is still at it
  assert.equal(r.g().phase, 'make');
  r.wait(170000);
  r.wait(3000);
  assert.equal(r.g().phase, 'show', 'time’s up');
  const { show, starts: s, hand } = r.g();
  assert.deepEqual([...show].sort(), [ann, bob, cy].map(r.id).sort(), 'Dee made nothing, so there’s nothing to show');

  // ---- hearts: one each, not for yourself, and not for an earlier one
  const people = [ann, bob, cy],
    artist = people.find(c => r.id(c) === show[0]),
    fans = people.filter(c => c !== artist);
  assert.deepEqual(r.tvs.view.art.start.drawing, s[hand[show[0]]].d);
  assert.equal(artist.view.title, 'This one is yours!');
  for (const c of [artist, fans[0], fans[0], fans[1]]) c.act({ heart: 0 });
  fans[0].act({ heart: 1 });
  assert.deepEqual(r.g().work[show[0]].hearts, fans.map(r.id));
  assert.equal(r.tvs.view.hearts.length, 2);
  assert(fans[0].view.heart.on);
  r.until('wall');
  assert.equal(r.p(artist.view.me.name).score, POINTS.made + 2 * POINTS.heart);
  assert.equal(r.tvs.view.deal.cards.length, 3);
  assert(people.every(c => r.p(c.view.me.name).score >= POINTS.made));
  r.wait(6000);
  assert.equal(r.state().screen, 'final');
}

// ---- taking turns: a circle that begins one further each round
{
  const r = game(['Ann', 'Bob', 'Cy'], { deal: 'pick' }),
    names = Object.fromEntries(r.all.map(c => [r.id(c), c.view.me.name])),
    orders = [];
  for (let n = 1; n <= 3; n++) {
    r.until('start');
    r.all.forEach(c => r.send(c));
    r.until('pick');
    orders.push(
      r
        .g()
        .order.map(id => names[id])
        .join(' ')
    );
    const [first] = r.g().order.map(id => r.all.find(c => r.id(c) === id)),
      { k, list } = first.view.pictures,
      own = list.find(x => r.g().starts[x.i].by === r.id(first));
    assert(own.off && list.length === 3);
    first.act({ k, take: own.i });
    first.act({ k: k + 1, take: list.find(x => !x.off).i });
    first.act({ k, take: 'constructor' });
    r.all.find(c => c !== first).act({ k, take: 0 });
    assert.equal(r.g().at, 0, 'none of that is allowed');
    first.act({ k, take: list.find(x => !x.off).i });
    assert.equal(r.g().at, 1);
    r.until('make'); // the others are too slow, or have only one left
    assert.equal(new Set(Object.values(r.g().hand)).size, 3);
    r.all.forEach(c => r.send(c));
    r.wait();
    r.skipTo(r.all[0], S => S.screen !== 'game' || S.g.n > n);
  }
  assert.deepEqual(orders, ['Ann Bob Cy', 'Bob Cy Ann', 'Cy Ann Bob']);
}

// ---- somebody goes while it's their turn, and somebody new comes
{
  const r = game(['Ann', 'Bob', 'Cy'], { deal: 'pick' }),
    [ann, bob] = r.all;
  r.all.forEach(c => r.send(c));
  r.until('pick');
  const eve = r.join('Eve');
  eve.say({ t: 'sit' });
  assert.equal(eve.view.title, 'Almost there!');
  ann.say({ t: 'sit' });
  r.wait();
  assert.equal(r.g().order[r.g().at], r.id(bob));
  // Ann is back before the last card is gone: the order isn't changed for her, but she does get to draw
  ann.say({ t: 'sit' });
  r.until('make');
  assert(ann.view.draw.start.drawing.length);
  ann.say({ t: 'sit' });
  r.wait();
  r.wait();
  assert(eve.view.draw.start.drawing.length, 'the newcomer gets one of ours');
  const zoe = r.join('Zoe');
  r.wait(170000);
  zoe.say({ t: 'sit' });
  assert.equal(zoe.view.title, 'You’re in the next round');
  bob.say({ t: 'sit' });
  r.all[2].say({ t: 'sit' });
  r.send(eve);
  r.wait();
  assert.equal(r.g().phase, 'show', 'nobody waits for Zoe or for those who left');
}

// ---- alone: our starts, and three rounds
{
  const r = game(['Ann']),
    [ann] = r.all;
  assert.deepEqual([r.g().phase, r.g().total, r.g().starts.length], ['gallery', 3, 4]);
  r.until('deal');
  assert.equal(r.tvs.view.deal.cards.filter(c => c.spare).length, 3);
  r.until('make');
  r.send(ann);
  r.wait();
  assert.equal(r.g().phase, 'show');
}

// ---- twelve people drawing all they can: what goes to a screen at once stays small
{
  const wild = Array.from({ length: 30 }, () => ({
    c: 1,
    p: Array.from({ length: 1000 }, () => Math.floor(Math.random() * 1000)),
  }));
  assert(JSON.stringify(drawing(wild, 1200)).length < 9000);
  const r = game(
    Array.from({ length: 12 }, (_, i) => 'P' + i),
    { rounds: '1' }
  );
  r.all.forEach(c => r.send(c, { drawing: wild }));
  r.until('make');
  r.all.forEach(c => r.send(c, { drawing: wild }));
  r.until('wall', 1000);
  const largest = Math.max(...r.tvs.got.map(m => JSON.stringify(m).length));
  assert(largest < 400000, 'a TV got ' + largest);
}
console.log('PASS');
