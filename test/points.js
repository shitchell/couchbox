// How much somebody can bet and spend, in real rooms. The rules: docs/plans/2026-12-27-points-design.md
// "node test/points.js" checks them one by one. "node test/points.js fib" plays that game many times, with people doing anything
// at all, and follows the points in a second way (Model). After every step nothing may be lost, made up or below 0, and the bar has
// to show exactly what can be used.
const { assert } = require('./helpers'),
  { TOWN, dir, logs, open, parts } = require('./pretend-room'),
  { DEFAULTS } = require('../games/every-game'),
  brain = require('../bots/brains/room'),
  play = require('../bots/random'),
  crypto = require('crypto'),
  fs = require('fs'),
  path = require('path');
const [game] = process.argv.slice(2);
// Everything goes by this, the games too, so what went wrong can be played again.
const SEED = +process.env.SEED || 1 + (Date.now() % 1e6);
let x = SEED;
Math.random = () => (x = (x * 48271) % 2147483647) / 2147483647;

let made = 0;
const letters = (n, digits) =>
    String(n)
      .padStart(digits, '0')
      .replace(/\d/g, d => 'BCDFGHJKLM'[d]),
  newCode = () => 'P' + letters(made++, 3);
// Somebody with a phone that has this much.
const person = (name, bank) => {
  const hex = crypto.createHash('sha256').update(name).digest('hex').slice(0, 24);
  return { id: hex.slice(0, 8), token: hex, rev: 5, name, bank };
};
const number = text => (/^\D*$/.test(text) ? 0 : +text.replace(/\D/g, '')),
  bar = c => number(c.view.score);
const stakesOf = S => [...(S.stakes || []), ...((S.g && S.g.side && S.g.side.stakes) || [])];
// Bets as much as asked, or as can be.
const bet = (c, who, amt) => c.say({ t: 'bet', id: (c.view.bet || {}).id, who, amt });

function failed(e) {
  console.error(e, '\nTo see it again: SEED=' + SEED);
  process.exit(1);
}
function done() {
  const errors = logs.filter(l => l.startsWith('!!'));
  assert(!errors.length, errors[0]);
  console.log('PASS');
  process.exit();
}

// ================ one by one
async function rules() {
  // A room with a game on. banks: {name: what they bring}; the first is the host.
  const start = (game, banks, settings = {}) => {
    const r = open(newCode(), { geo: TOWN }),
      people = Object.entries(banks).map(([name, bank]) => r.join('', { me: person(name, bank) }));
    for (const [id, value] of Object.entries(settings)) people[0].say({ t: 'set', id, value });
    people[0].say({ t: 'start', game });
    return { r, people, ids: people.map(c => c.me.id) };
  };
  const to = (r, host, phase, n) => r.skipTo(host, S => S.g && S.g.phase === phase && (!n || S.g.n === n));
  const ONLY = { spend: 'game' };
  // Everybody in ids has this score now, as if they had won it.
  const scored = (r, scores) => {
    const file = path.join(dir, r.state().code + '.json'),
      S = r.state();
    for (const p of S.players)
      if (p.name in scores) {
        p.score = scores[p.name];
        if (S.g.side) S.g.side.base[p.id] = p.score; // not in this round
      }
    fs.writeFileSync(file, JSON.stringify(S));
    return open(S.code, { geo: TOWN });
  };
  const again = (r, people) => people.map(c => r.join('', { me: c.me }));

  {
    // The bar: the total, before, during and after a game. That was "0" for somebody with 50,000.
    const {
      r,
      people: [ann, bob],
    } = start('trivia', { Ann: 50000, Bob: 300 });
    assert.equal(ann.view.score, '50,000', 'on the rules screen');
    to(r, ann, 'ask');
    assert.equal(ann.view.score, '50,000', 'in the game');
    ann.act({ pick: r.g().right, q: 1 });
    r.wait();
    const { score } = r.p('Ann');
    assert.equal(score, 0, 'not yet');
    to(r, ann, 'reveal');
    const won = r.p('Ann').score;
    assert(won >= 500);
    assert.equal(bar(ann), 50000 + won, 'it goes up as you play');
    assert.equal(r.p('Ann').bank, 50000, 'only at the end');
    r.skipTo(ann, S => S.screen === 'final');
    assert.equal(bar(ann), 50000 + won);
    assert.equal(r.p('Ann').bank, 50000 + won);
    ann.say({ t: 'menu' });
    r.wait();
    assert.deepEqual([bar(ann), bar(bob)], [50000 + won, 300], 'counted once');
  }
  {
    // What was won in this game can be bet and spent with an empty bank, and it isn't counted again at the end.
    for (const end of ['final', 'early']) {
      let { r, people, ids } = start('trivia', { Ann: 0, Bob: 2000, Cy: 2000 }, { wagers: false });
      assert(!people[0].view.bet, 'nothing to bet with');
      to(r, people[0], 'reveal');
      r = scored(r, { Ann: 4000, Bob: 100 });
      people = again(r, people);
      const [ann] = people;
      assert.equal(bar(ann), 4000);
      assert.equal(ann.view.bet.max, 400);
      bet(ann, ids[1], 400);
      assert.equal(bar(ann), 4000, 'not paid yet');
      r.skipTo(ann, S => S.g.phase === 'ask' && S.g.n === 2);
      ann.act({ pick: (r.g().right + 1) % 4, q: 2 });
      people[2].act({ pick: r.g().right, q: 2 });
      ann.say({ t: 'buy', item: 'ice', who: ids[1] });
      assert.equal(bar(ann), 3800, '5% of 4,000');
      to(r, ann, 'reveal');
      assert.deepEqual([bar(ann), r.p('Ann').bank, r.p('Ann').score], [3400, 0, 4000], 'the score is never touched');
      assert.equal(ann.me.bank, 0, 'what isn’t in the bank yet can’t go to another room');
      if (end === 'early') ann.say({ t: 'menu' });
      else r.skipTo(ann, S => S.screen === 'final');
      assert.equal(r.p('Ann').bank, 3400, end);
      assert.equal(bar(ann), 3400, 'nobody’s number drops because the host stopped');
      ann.say({ t: 'menu' });
      assert.equal(r.p('Ann').bank, 3400, 'only once');
    }
  }
  {
    // Ended early, stakes that came from the score go back too.
    let { r, people, ids } = start('oddone', { Ann: 0, Bob: 2000, Cy: 2000 });
    to(r, people[0], 'reveal');
    r = scored(r, { Ann: 1000 });
    people = again(r, people);
    bet(people[0], ids[1], 100);
    to(r, people[0], 'vote', 2);
    assert.equal(bar(people[0]), 900);
    assert.match(people[0].view.ctl.find(x => x.label === 'End game').confirm.note, /^Everybody keeps the points/);
    people[0].say({ t: 'menu' });
    assert.deepEqual(
      r.state().players.map(p => p.bank),
      [1000, 2000, 2000]
    );
    assert.deepEqual([r.games().length, r.p('Ann').wins], [0, 0], 'it isn’t a win');
  }

  // ---- the wager in Brain Freeze, the only thing that takes away from a score
  const wager = (banks, scores, settings) => {
    let { r, people, ids } = start('trivia', banks, settings);
    r.skipTo(people[0], S => S.g.n === 9 && S.g.phase === 'reveal');
    r = scored(r, scores);
    people = again(r, people);
    return { r, people, ids };
  };
  for (const right of [true, false]) {
    // Points in a wager can't be spent meanwhile. Ann has nothing else.
    const { r, people, ids } = wager({ Ann: 0, Bob: 2000 }, { Ann: 4000, Bob: 0 }),
      [ann] = people;
    to(r, ann, 'wager');
    ann.act({ q: 'wager', pick: 1 });
    r.wait();
    assert.equal(bar(ann), 3000);
    people[1].act({ q: 'wager', pick: 0 });
    r.wait();
    assert.equal(r.g().phase, 'ask');
    assert.deepEqual([bar(ann), ann.view.bet.max], [3000, 300]);
    bet(ann, ids[1], 300);
    ann.act({ q: 10, pick: (r.g().right + (right ? 0 : 1)) % 4 });
    people[1].act({ q: 10, pick: (r.g().right + 1) % 4 });
    r.wait();
    assert.equal(r.p('Ann').score, right ? 5000 : 3000);
    // Bob got nothing. With Ann's 1,000 she wins the round; else nobody does and the stake goes back.
    assert.equal(bar(ann), right ? 4700 : 3000);
  }
  for (const right of [true, false]) {
    // Somebody who spent a part of their score can risk the rest, and no more.
    const { r, people, ids } = wager({ Ann: 0, Bob: 2000 }, { Ann: 4000, Bob: 0 }),
      [ann, bob] = people;
    bet(ann, ids[1], 400);
    to(r, ann, 'wager');
    const S = r.state();
    // As if the bet was lost before the wager: 400 of the score is spent.
    S.g.purse = { [ids[0]]: { early: 400, used: 400 } };
    S.g.side = null;
    fs.writeFileSync(path.join(dir, S.code + '.json'), JSON.stringify(S));
    const r2 = open(S.code, { geo: TOWN }),
      [a2, b2] = again(r2, [ann, bob]);
    assert.equal(bar(a2), 3600);
    assert.equal(a2.view.options[3].label, '3,600  (everything!)');
    a2.act({ q: 'wager', pick: 3 });
    b2.act({ q: 'wager', pick: 0 });
    r2.wait();
    assert.equal(bar(a2), 0);
    assert.deepEqual(a2.view.shop, [], 'not for sale, and not free either');
    assert.equal(a2.view.bet, null);
    a2.act({ q: 10, pick: (r2.g().right + (right ? 0 : 1)) % 4 });
    b2.act({ q: 10, pick: (r2.g().right + 1) % 4 });
    r2.wait();
    assert.deepEqual([bar(a2), r2.p('Ann').score], right ? [7200, 7600] : [0, 400]);
    r2.skipTo(a2, s => s.screen === 'final');
    assert.equal(r2.p('Ann').bank, right ? 7200 : 0);
  }
  {
    // Everybody can risk 1,000. Somebody with 900, of which 400 is spent, can only lose the other 500.
    const { r, people, ids } = wager({ Ann: 0, Bob: 2000 }, { Ann: 900, Bob: 0 }),
      S = r.state();
    S.g.purse = { [ids[0]]: { early: 400, used: 400 } };
    fs.writeFileSync(path.join(dir, S.code + '.json'), JSON.stringify(S));
    const r2 = open(S.code, { geo: TOWN }),
      [ann] = again(r2, people);
    to(r2, ann, 'wager');
    ann.act({ q: 'wager', pick: 3 });
    r2.wait();
    assert.equal(r2.g().wager[ids[0]], 1000);
    to(r2, ann, 'reveal');
    assert.deepEqual([bar(ann), r2.p('Ann').score, ann.view.title], [0, 400, 'Ouch. -500']);
    r2.skipTo(ann, s => s.screen === 'final');
    assert.equal(r2.p('Ann').bank, 0);
  }
  {
    // A bet, and then everything in a wager: the bet is off, whatever comes of the wager. Not only when it's lost.
    const { r, people, ids } = wager({ Ann: 0, Bob: 2000 }, { Ann: 4000, Bob: 0 }),
      [ann, bob] = people;
    to(r, ann, 'wager');
    bet(ann, ids[0], 300);
    assert.equal(ann.view.bet.mine.amt, 300);
    ann.act({ q: 'wager', pick: 2 });
    r.wait();
    assert.equal(ann.view.bet.mine.amt, 300, 'there’s still enough');
    bob.act({ q: 'wager', pick: 0 });
    r.wait();
    ann.act({ q: 10, pick: r.g().right });
    bob.act({ q: 10, pick: (r.g().right + 1) % 4 });
    r.wait();
    assert.equal(bar(ann), 6000 + 300);
    const all = wager({ Ann: 0, Bob: 2000 }, { Ann: 4000, Bob: 0 }),
      [a2] = all.people;
    to(all.r, a2, 'wager');
    bet(a2, all.ids[0], 300);
    a2.act({ q: 'wager', pick: 3 });
    all.r.wait();
    assert.equal(a2.view.bet, null);
    a2.say({ t: 'skip' });
    all.r.wait();
    a2.act({ q: 10, pick: all.r.g().right });
    to(all.r, a2, 'reveal');
    assert.equal(bar(a2), 8000, 'no bet, so nothing from it');
  }
  {
    // A wager that's lost in the moment a bet closes doesn't take the stake with it. Ann bets on Bob, who's right.
    const { r, people, ids } = wager({ Ann: 0, Bob: 2000 }, { Ann: 1000, Bob: 0 }),
      [ann, bob] = people;
    to(r, ann, 'wager');
    bet(ann, ids[1], 100);
    ann.act({ q: 'wager', pick: 2 });
    bob.act({ q: 'wager', pick: 3 });
    r.wait();
    ann.act({ q: 10, pick: (r.g().right + 1) % 4 });
    bob.act({ q: 10, pick: r.g().right });
    r.wait();
    assert.equal(r.p('Ann').score, 500);
    assert.equal(bar(ann), 600);
    assert.deepEqual(
      r.g().betNews.all.map(x => x.amt),
      [100]
    );
  }

  // ---- only from this game
  {
    let { r, people, ids } = start('trivia', { Ann: 50000, Bob: 2000, Cy: 120 }, { ...ONLY, wagers: false });
    const shows = () => people.map(bar);
    assert.deepEqual(shows(), [500, 500, 120], 'the same for everybody, if they have it');
    assert.deepEqual([people[0].view.bet.max, people[1].view.bet.max], [250, 250]);
    assert.match(people[0].view.note, /The rest are safe in your bank/);
    assert.equal(people[0].view.bet.note, 'Only with points from this game');
    bet(people[0], ids[1], 99999);
    r.skipTo(people[0], S => S.g.phase === 'choose');
    assert.deepEqual(shows(), [250, 500, 120]);
    assert.equal(r.p('Ann').bank, 49750, 'it does come from the bank');
    // Somebody new, and somebody who watches
    const dee = r.join('', { me: person('Dee', 9000) });
    assert.equal(bar(dee), 500);
    dee.say({ t: 'sit' });
    r.wait();
    assert.equal(bar(dee), 500);
    // Getting up and coming back isn't a new start
    people[0].say({ t: 'sit' });
    assert.equal(bar(people[0]), 250);
    people[0].say({ t: 'sit' });
    assert.equal(bar(people[0]), 250);
    to(r, people[0], 'ask');
    assert(
      people[0].view.shop.every(i => i.cost === '50 points'),
      'priced by what can be used, not by 50,000'
    );
    // The host changes it: what was used is remembered.
    people[0].say({ t: 'set', id: 'spend', value: 'all' });
    assert.deepEqual(shows(), [49750, 2000, 120]);
    people[0].say({ t: 'buy', item: 'half' }); // 5% of 49,750
    assert.equal(bar(people[0]), 47260);
    people[0].say({ t: 'set', id: 'spend', value: 'game' });
    assert.equal(bar(people[0]), 0);
    assert.deepEqual(people[0].view.shop, [], 'using it up doesn’t make things free');
    // Points won add to it, and what a bet pays too.
    to(r, people[0], 'reveal');
    r = scored(r, { Ann: 3000, Bob: 5000, Cy: 0 });
    people = again(r, people);
    assert.deepEqual(shows(), [3500 - 250 - 2490, 5500, 120]);
    bet(people[1], ids[0], 200);
    r.skipTo(people[0], S => S.g.phase === 'ask' && S.g.n === 2);
    people[0].act({ pick: r.g().right, q: 2 });
    to(r, people[0], 'reveal');
    assert.equal(bar(people[1]), 5500 + 200 * 3);
    // Back to everything after the game
    people[0].say({ t: 'menu' });
    assert.equal(bar(people[0]), r.p('Ann').bank);
    assert(bar(people[0]) > 47000);
  }
  {
    // A bet that's open when the host turns it on shrinks to what can be used, on the phone too.
    const { r, people, ids } = start('fib', { Ann: 50000, Bob: 2000 });
    bet(people[0], ids[1], 20000);
    people[0].say({ t: 'set', id: 'spend', value: 'game' });
    r.wait();
    assert.equal(people[0].view.bet.mine.amt, 500);
    to(r, people[0], 'lie');
    assert.deepEqual([r.p('Ann').bank, bar(people[0])], [49500, 0]);
  }
  {
    // Points Poker: all of them, whatever the setting, and one number: the chips and the rest of the bank.
    const { r, people } = start('poker', { Ann: 50000, Bob: 2000 }, ONLY),
      [ann, bob] = people;
    assert.deepEqual([bar(ann), bar(bob)], [50000, 2000]);
    ann.act({ set: 'buy', v: 'small' });
    r.skipTo(ann, S => S.g.phase === 'bet');
    const { bought, h } = r.g();
    assert.equal(bought[ann.me.id], 1000);
    assert.equal(bar(ann), 50000 - (h.put[ann.me.id] || 0), 'all but what’s in the pot');
    ann.say({ t: 'menu' });
    assert.equal(bar(ann), 50000);
  }
  {
    // With "Bring 1,000" your phone also says how many of them are on the table.
    const c = { g: { stack: { a: 900 }, bought: { a: 1000 } } };
    const { has, chipsNote } = require('../games').games.poker._.table;
    assert.equal(has(c, { id: 'a', bank: 50000 }), 49900);
    assert.deepEqual(require('./helpers').english(chipsNote(c, { id: 'a', bank: 50000 })), 'You have 900 on the table');
    assert.equal(chipsNote(c, { id: 'a', bank: 1000 }), '', 'the same number twice');
    assert.equal(has(c, { id: 'b', bank: 70 }), 70, 'not at the table');
  }

  // ---- other rooms, phones and versions
  {
    // Spent elsewhere while a part of the score here is spent: also from the score, and never below 0.
    let { r, people, ids } = start('trivia', { Ann: 2000, Bob: 100 });
    to(r, people[0], 'reveal');
    r = scored(r, { Bob: 1000 });
    people = again(r, people);
    const bob = people[1];
    bob.leave();
    const back = r.join('', { me: { ...bob.me, rev: 50, bank: 0 } });
    assert.deepEqual([r.p('Bob').bank, bar(back)], [0, 1000]);
    // And that phone, which hadn't heard about a stake, says it spent more than there is in the bank.
    const S = r.state();
    S.players.find(p => p.name === 'Bob').brought = { rev: 60, bank: 700 };
    fs.writeFileSync(path.join(dir, S.code + '.json'), JSON.stringify(S));
    r = open(S.code, { geo: TOWN });
    const [ann] = again(r, [people[0]]),
      b3 = r.join('', { me: { ...bob.me, told: undefined, rev: 61, bank: 400 } });
    assert.deepEqual([r.p('Bob').bank, bar(b3)], [0, 700]);
    b3.leave();
    const b4 = r.join('', { me: { ...bob.me, told: undefined, rev: 70, bank: 900 } });
    assert.deepEqual([r.p('Bob').bank, bar(b4)], [200, 1200], 'what was won there makes up for it first');
    ann.say({ t: 'menu' });
    assert.equal(r.p('Bob').bank, 1200);
    assert(ids);
  }
  {
    // Two phones, one player: one number.
    const { r, people } = start('trivia', { Ann: 5000, Bob: 100 }, ONLY),
      other = r.join('', { me: people[0].me });
    to(r, people[0], 'ask');
    other.say({ t: 'buy', item: 'half' });
    assert.deepEqual([bar(people[0]), bar(other)], [450, 450]);
    people[0].say({ t: 'buy', item: 'half' });
    assert.equal(bar(other), 450, 'sold twice');
  }
  {
    // A room saved by the version before, in the middle of a game, with a stake out and a wager made.
    const { r, people, ids } = wager({ Ann: 2000, Bob: 2000 }, { Ann: 4000, Bob: 0 });
    to(r, people[0], 'wager');
    people[0].act({ q: 'wager', pick: 3 });
    r.wait();
    const S = r.state();
    delete S.g.purse;
    delete S.settings.spend;
    S.stakes = [{ id: ids[0], who: ids[1], amt: 300, odds: 2 }];
    S.players[0].bank -= 300;
    fs.writeFileSync(path.join(dir, S.code + '.json'), JSON.stringify(S));
    const later = open(S.code, { geo: TOWN }),
      [ann] = again(later, people);
    assert.equal(later.settings().spend, 'all', 'as it always was');
    assert.equal(bar(ann), 1700, 'the bank, without the wager');
    ann.say({ t: 'menu' });
    assert.equal(later.p('Ann').bank, 6000, 'the wager never happened, and the stake is back');
  }
  {
    // Bots only ever ask for what they're offered, so they stay within the limit.
    const { r, people } = start('trivia', { Ann: 50000, Bob: 2000 }, ONLY),
      sent = [],
      b = { v: people[0].view, mem: {}, speed: 1e6, chance: () => true, pick: l => l.at(-1), send: m => sent.push(m) };
    brain.extras(b);
    to(r, people[0], 'ask');
    b.v = people[0].view;
    brain.extras(b);
    await new Promise(done => setTimeout(done, 50));
    assert.deepEqual(
      sent.map(m => m.t),
      ['buy', 'buy'],
      'the bet was for the rules screen'
    );
    for (const m of sent) people[0].say(m);
    assert.deepEqual([bar(people[0]), r.p('Ann').bank], [400, 49900]);
    b.v = { bet: { id: 'x game', who: people.map(c => ({ id: c.me.id, name: c.me.name })), start: 50 } };
    brain.extras(b);
    await new Promise(done => setTimeout(done, 50));
    assert.equal(sent[2].amt, 50);
  }
}

// ================ anything at all
// What should be there, worked out from what happened rather than from what the room says it has.
// had: what somebody would have in the bank without this game. out: paid for things. won: what bets that are settled came to.
class Model {
  constructor(r) {
    this.of = {};
    this.meet(r.state());
    this.count = { bets: 0, sales: 0, early: 0, risks: 0, visits: 0, empty: 0 };
  }
  meet(S) {
    for (const p of S.players) this.of[p.id] = this.of[p.id] || { had: p.bank, out: 0, won: 0 };
  }
  // Of player p: {bank, score: in this game, early, free, usable}
  now(S, p) {
    const { had, out, won } = this.of[p.id],
      on = S.screen === 'game',
      staked = stakesOf(S).reduce((n, s) => n + (s.id === p.id ? s.amt : 0), 0),
      { g } = S,
      score = on ? p.score : 0,
      rest = had - out + won - staked, // below 0: that much comes from the score
      early = Math.max(0, -rest),
      wagered = on && S.gameId === 'trivia' && g.n === 10 && /wager|ask/.test(g.phase) && (g.wager || {})[p.id],
      risk = Math.min(wagered || 0, score - early),
      free = rest + score - risk;
    const used = out - won + staked,
      only = on && S.settings.spend === 'game';
    return {
      bank: Math.max(0, rest),
      score,
      early,
      free,
      usable: only ? Math.max(0, Math.min(free, 500 + score - used - risk)) : free,
    };
  }
}

const SPENDERS = 'trivia fib doodle oddone mindreader comeback pin'.split(' ');
async function manyGames(game) {
  assert(
    Object.hasOwn(Object(parts.games), game),
    'usage: node test/points.js [' + Object.keys(parts.games).join('|') + ']'
  );
  const chance = p => Math.random() < p,
    upTo = n => Math.floor(Math.random() * n),
    oneOf = list => list[upTo(list.length)];
  const total = {
      bets: 0,
      sales: 0,
      early: 0,
      risks: 0,
      visits: 0,
      empty: 0,
      restarts: 0,
      joined: 0,
      switched: 0,
      few: 0,
    },
    { ownBank, min } = parts.games[game],
    moving = !!parts.games[game].frame,
    TIMES = 12;
  // A few more when something this is about hasn't happened yet: that's up to chance.
  const missing = () => (min > 1 && !total.few) || (game === 'trivia' && !total.risks);
  for (let round = 0; round < TIMES || (missing() && round < TIMES * 5); round++) {
    const id = newCode(),
      finish = round % 3 > 0,
      bots = round % 4 === 3;
    let r = open(id, { geo: TOWN }),
      people = [
        ['Ann', 2000],
        ['Bob', 0],
        ['Cy', round % 2 ? 50000 : 90],
        ['Dee', 0],
      ].map(([name, bank]) => r.join('', { me: person(name, bank) })),
      robo = bots && round % 8 === 3 ? r.bot('Robo') : null,
      tv = r.tv();
    people[0].say({ t: 'set', id: 'spend', value: round % 2 ? 'game' : 'all' });
    const model = new Model(r),
      { count } = model;
    let before = r.state(),
      news = null,
      practice = !!robo;
    const real = Object.fromEntries(before.players.map(p => [p.id, p.bank]));

    // Everything that can have happened since the last look, and what should be there now.
    const check = (what, { visit } = {}) => {
      const S = r.state(),
        where = [game, 'game ' + round, (S.g || {}).phase, what].join(', ');
      for (const p of S.players) if (!(p.id in real)) real[p.id] = p.bank;
      model.meet(S);
      if (S.g) practice = S.g.ids.some(id => S.players.find(p => p.id === id).bot);
      if (visit) {
        const { free } = model.now(
          before,
          before.players.find(p => p.id === visit.id)
        );
        model.of[visit.id].had += Math.max(-free, visit.n);
        real[visit.id] = Math.max(0, real[visit.id] + visit.n);
        count.visits++;
      }
      // Paid by bets. Every settled round is shown once; at the end there are also the bets on the game.
      const text = S.g && S.g.betNews ? JSON.stringify([S.g.uid, S.g.betNews]) : null,
        paid = [...(text && text !== news ? S.g.betNews.all : [])];
      news = text; // null in between, as two rounds can end with exactly the same bets
      if (S.screen === 'final' && before.screen === 'game' && S.results) paid.push(...S.results.all);
      for (const s of paid) model.of[s.id].won += s.net;
      count.bets += paid.length;
      const ended = before.screen === 'game' && S.screen !== 'game';
      if (ended)
        for (const was of Object.values(model.of)) {
          was.had += was.won - was.out;
          was.won = was.out = 0; // the next game starts afresh
        }
      if (ended && !ownBank && !practice)
        // Home with the score: from here on it's in the bank. (Ended early, S.g is gone, so who was in it is in the one before.)
        for (const p of S.players) {
          const was = model.of[p.id];
          was.had += (S.g || before.g).ids.includes(p.id) ? p.score : 0;
        }
      if (practice && S.screen !== 'game') {
        for (const p of S.players) assert.equal(p.bank, real[p.id], where + ': practice changed the bank of ' + p.name);
        before = S;
        return;
      }
      for (const p of S.players) {
        const is = where + ', ' + p.name,
          c = [...people, ...(robo ? [robo] : [])].find(c => c.me.id === p.id && c.ws.pid);
        assert(Number.isInteger(p.bank) && p.bank >= 0, is + ': a bank of ' + p.bank);
        if (ownBank) {
          const at = S.g && S.screen === 'game' && S.g.stack && p.id in S.g.stack;
          if (c)
            assert.equal(
              bar(c),
              at ? Math.max(0, p.bank - S.g.bought[p.id]) + S.g.stack[p.id] : p.bank,
              is + ': the bar'
            );
          continue;
        }
        const should = model.now(S, p),
          { early = 0 } = ((S.screen === 'game' && S.g.purse) || {})[p.id] || {};
        assert.equal(p.bank, should.bank, is + ': the bank');
        assert.equal(early, should.early, is + ': spent of the score');
        assert(early <= Math.max(0, p.score), is + ': spent more than they won');
        assert(should.free >= 0 && should.usable >= 0, is + ': below 0');
        if (early) count.early++;
        if (early && should.free < p.score - early) count.risks++;
        if (!c) continue;
        assert.equal(bar(c), should.usable, is + ': the bar');
        if (!should.usable) count.empty++;
        const { bet, shop } = c.view;
        assert(!bet || (bet.max > 0 && bet.max <= should.usable), is + ': can bet more than there is');
        for (const i of shop || []) assert(number(i.cost) <= should.usable, is + ': can’t pay for that');
        assert(!(shop || []).some(i => i.cost === 'free') || should.free === 0, is + ': free');
      }
      before = S;
    };
    // Somebody does something: that never changes a score by itself, but for pressing what gives points at once.
    const AT_ONCE = ['jeepney'];
    const still = (what, more) => {
      const scores = before.players.map(p => p.score).join();
      check(what, more);
      if (!ownBank)
        assert.equal(
          before.players
            .slice(0, scores.split(',').length)
            .map(p => p.score)
            .join(),
          scores,
          what
        );
    };
    const buy = c => {
      const item = oneOf(c.view.shop || []);
      if (!item) return;
      const mine = S => JSON.stringify(((S.g || {}).shop || {})[c.me.id] || {}),
        was = mine(before),
        price = number(item.cost);
      c.say({ t: 'buy', item: item.id, who: item.who && oneOf(item.who).id });
      if (mine(r.state()) !== was) {
        model.of[c.me.id].out += price;
        count.sales++;
      }
      still('buys ' + item.id);
    };
    check('before');
    for (let nth = 0; nth < 2; nth++) {
      for (const c of people) if (r.p(c.me.name).sit) c.say({ t: 'sit' });
      people[0].say({ t: 'start', game });
      for (const p of r.state().players) real[p.id] = p.bank;
      check('starts');
      const stop = 60 + upTo(150);
      for (let i = 0; r.state().screen === 'game' && (finish || i < stop); i++) {
        assert(i < 9000, game + ' never ends');
        if (r.g().phase === 'setup' && i % 8 === 7) {
          if (ownBank) people[0].act({ set: 'kind', v: ['holdem', 'draw', 'blackjack'][round % 3] });
          if (ownBank) people[0].act({ set: 'buy', v: round % 2 ? 'small' : 'all' });
          people[0].act({ go: 1 });
        }
        // Everybody but the host has had enough, so there may be too few left to play.
        const deserted = round % 4 === 2 && i > 15; // early: a short game is soon over
        if (deserted && i === 16)
          for (const c of people.slice(1)) if (!r.p(c.me.name).sit) (c.say({ t: 'sit' }), check('has had enough'));
        for (const c of deserted ? people.slice(0, 1) : people) {
          if (c.view.bet && chance(0.3)) {
            bet(c, oneOf(c.view.bet.who).id, chance(0.3) ? c.view.bet.max : 10 * upTo(80));
            still('bets');
          }
          if (chance(0.25)) buy(c);
          if (chance(0.35)) {
            const one = { v: c.view, name: c.me.name, send: c.say };
            play.answers(one);
            play.thumbs(one);
            if (ownBank || AT_ONCE.includes(game)) check('answers');
            else still('answers');
          }
        }
        if (!deserted && chance(0.03)) (oneOf(people).say({ t: 'sit' }), check('leaves or comes back'));
        if (chance(0.01) && people.length < 7) {
          people.push(r.join('', { me: person('New' + letters(made * 10 + people.length, 5), oneOf([0, 40, 3000])) }));
          total.joined++;
          check('somebody new');
        }
        if (bots && !robo && i > 20 && chance(0.1)) {
          robo = r.bot('Robo');
          robo.say({ t: 'sit' });
          r.wait();
          check('a bot'); // which may have to wait before it's in
        }
        if (chance(0.03)) {
          const [sid, values] = oneOf([
            ['spend', ['all', 'game']],
            ['spend', ['all', 'game']],
            ['roundBets', [true, false, true]],
            ['wagers', [true, true, false]],
            ['sabotage', [true, true, false]],
          ]);
          people[0].say({ t: 'set', id: sid, value: oneOf(values) });
          total.switched++;
          still('switches ' + sid);
        }
        if (chance(0.02))
          (people[0].say({ t: 'pause' }), still('pauses'), people[0].say({ t: 'pause' }), still('goes on'));
        if (chance(0.02)) {
          // To another room and back, on whichever phone: with more, or less, than it had.
          const k = 1 + upTo(people.length - 1),
            c = people[k],
            n = Math.max(-c.me.bank, oneOf([-2000, -300, 0, 250, 4000]));
          if (chance(0.5)) c.leave();
          people[k] = r.join('', { me: { ...c.me, rev: c.me.rev + 10, bank: c.me.bank + n } });
          if (c.ws.pid) c.leave();
          assert(!people[k].error, people[k].error);
          if (ownBank) check('back from another room', { visit: { id: c.me.id, n } });
          else still('back from another room', { visit: { id: c.me.id, n } });
        }
        if (chance(0.015)) {
          const list = people.map(c => c.me);
          r = open(id, { geo: TOWN });
          people = list.map(me => r.join('', { me }));
          if (robo) robo = r.bot('', { me: robo.me });
          tv = r.tv();
          total.restarts++;
          check('restart');
        }
        if (moving) r.frame(0.1);
        if (chance(0.25)) people[0].say({ t: 'skip' });
        r.wait(chance(0.1) ? 5000 : 400);
        check('next');
      }
      assert(tv.view);
      if ((r.g() || {}).few) total.few++;
      if (chance(0.5) || r.state().screen === 'game') (people[0].say({ t: 'menu' }), check('to the menu'));
      if (practice) break; // all of it was undone
    }
    for (const k of Object.keys(count)) total[k] += count[k];
    for (const c of people) c.leave();
  }
  console.log(game, JSON.stringify(total));
  // It has to have been about something.
  assert(total.restarts + total.visits + total.switched + total.joined > 15, 'too little happened');
  // How much is spent of the score is chance, and little in a short game or one with few points: those there are show it often enough.
  if (parts.games[game].round !== DEFAULTS.round && !moving) {
    assert(total.bets > 20, 'too few bets');
    assert(total.early > 0 || !SPENDERS.includes(game), 'too little was spent of the score');
  }
  if (min > 1) assert(total.few > 0, 'never ended for having too few people');
  if (game === 'trivia') assert(total.risks > 0, 'nobody risked what was left of their score');
  done();
}

if (game) manyGames(game).catch(failed);
else rules().then(done, failed);
