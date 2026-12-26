// "Who's going to win?", taken while the rules are on screen. Anyone connected can bet, playing or not.
// Stakes leave the bank when the rules end; ending the game early gives them back.
const { who, num, valid } = require('./lib'),
  say = require('./say');
const SHARES = [0.05, 0.1, 0.25, 0.5];
const amount = (p, i) => {
  const b = p.bank || 0;
  return Math.min(b, Math.max(50, Math.round((b * SHARES[i]) / 10) * 10));
};
const HURRY = 3; // seconds left on the rules once everybody has answered
const runners = c => c.here.filter(c.isOn);
exports.isOpen = c => !!c.S.bet && c.S.screen === 'game' && ['setup', 'intro'].includes(c.g.phase);
exports.open = c => {
  c.S.stakes = [];
  c.S.results = null;
  const worth =
    c.settings.bets && !c.games[c.S.gameId].ownBank && runners(c).length > 1 && c.near.some(p => p.bank > 0);
  c.S.bet = worth ? { draft: {}, done: {}, odds: Math.min(6, runners(c).length) } : null;
};
exports.action = (c, p, a) => {
  const b = c.S.bet;
  if (!b || p.id in b.done) return;
  const d = (b.draft[p.id] = b.draft[p.id] || { who: null, amt: 0 });
  if (a.set === 'who' && runners(c).some(x => x.id === a.v)) d.who = a.v;
  if (a.set === 'amt' && valid(SHARES, a.v)) d.amt = a.v;
  if (a.pass) b.done[p.id] = null;
  if (a.place) {
    if (!d.who) return say('Pick who you think will win');
    const n = amount(p, d.amt);
    if (n < 1) return say('Your bank is empty');
    b.done[p.id] = { who: d.who, amt: n };
  }
};
const canBet = p => p.bank > 0;
exports.tick = c => {
  if (!c.S.bet) return;
  if (!exports.isOpen(c)) return lock(c);
  const waiting = c.near.filter(p => canBet(p) && !(p.id in c.S.bet.done));
  if (c.g.phase === 'intro' && !waiting.length) c.g.deadline = Math.min(c.g.deadline, c.now + (HURRY * 1000) / c.speed);
};
function lock(c) {
  // take the stakes
  const b = c.S.bet;
  for (const p of c.all) {
    const x = b.done[p.id];
    if (!x || !c.S.g.ids.includes(x.who)) continue;
    const amt = Math.min(x.amt, p.bank);
    p.bank -= amt;
    c.S.stakes.push({ id: p.id, who: x.who, amt, odds: b.odds });
  }
  c.S.bet = null;
}
exports.refund = c => {
  c.S.bet = null;
  for (const s of c.S.stakes || []) {
    const p = c.all.find(x => x.id === s.id);
    if (p) p.bank += s.amt;
  }
  c.S.stakes = [];
};
exports.settle = c => {
  const st = c.S.stakes || [],
    top = Math.max(0, ...c.players.map(p => p.score)),
    win = c.players.filter(p => p.score === top).map(p => p.id);
  c.S.results = [];
  if (top <= 0) {
    if (st.length) c.S.results.push(say('Nobody won, so all bets are returned'));
    return exports.refund(c);
  }
  for (const s of st) {
    const p = c.all.find(x => x.id === s.id);
    if (!p) continue;
    const got = win.includes(s.who) ? Math.max(s.amt, Math.round((s.amt * s.odds) / win.length)) : 0;
    p.bank += got;
    const self = s.who === s.id,
      values = { name: p.name, n: num(s.amt), who: c.byId(s.who).name, won: num(got - s.amt) };
    c.S.results.push(
      got
        ? say(self ? '{name} bet {n} on themself and won {won}!' : '{name} bet {n} on {who} and won {won}!', values)
        : say(self ? '{name} bet {n} on themself and lost it' : '{name} bet {n} on {who} and lost it', values)
    );
  }
  c.S.stakes = [];
};
// Extra fields for the rules screen on the TV.
exports.tv = c => {
  const { done, odds } = c.S.bet;
  const label = p => {
    const bet = done[p.id];
    return bet ? say('{name}: {n} on {who}', { name: p.name, n: num(bet.amt), who: c.byId(bet.who).name }) : p.name;
  };
  return {
    note: say('Who’s going to win? Bet on your phone, and get {odds} times your bet back', { odds }),
    chips: c.near.map(p => ({ ...who(p), name: label(p), done: p.id in done })),
  };
};
// What a phone shows during the rules, or null when there's nothing to ask.
exports.phone = (c, p) => {
  const { draft, done, odds } = c.S.bet,
    mine = done[p.id],
    chosen = draft[p.id] || { who: null, amt: 0 };
  if (p.id in done) {
    const title = !mine
      ? say('No bet this time')
      : mine.who === p.id
        ? say('{n} on yourself!', { n: num(mine.amt) })
        : say('{n} on {who}!', { n: num(mine.amt), who: c.byId(mine.who).name });
    return { title, note: say('Read the rules on the TV') };
  }
  if (!canBet(p)) return null;
  return {
    title: say('Who’s going to win?'),
    picks: [
      {
        key: 'who',
        options: runners(c).map(r => ({ v: r.id, label: r === p ? say('Me!') : r.name, on: chosen.who === r.id })),
      },
      { key: 'amt', options: SHARES.map((_, i) => ({ v: i, label: num(amount(p, i)), on: chosen.amt === i })) },
    ],
    note: say('Pays {odds} to 1. You have {n}. The rules are on the TV.', { odds, n: num(p.bank) }),
    buttons: [
      { label: say('Place bet'), send: { t: 'act', a: { place: 1 } } },
      { label: say('No bet'), send: { t: 'act', a: { pass: 1 } } },
    ],
  };
};
