// "Who's going to win?" before a game. Anyone connected can bet, playing or not. Stakes leave the bank when the game starts.
const { who } = require('./lib');
const WAIT = 25,
  SHARES = [0.05, 0.1, 0.25, 0.5],
  num = n => Math.round(n).toLocaleString('en-US');
const amount = (p, i) => {
  const b = p.bank || 0;
  return Math.min(b, Math.max(50, Math.round((b * SHARES[i]) / 10) * 10));
};
const runners = c => c.all.filter(c.isOn);
exports.worth = (c, game) =>
  c.settings.bets && !c.games[game].ownBank && runners(c).length > 1 && c.near.some(p => p.bank > 0);
exports.open = (c, game) => {
  c.S.bet = {
    game,
    deadline: c.now + (WAIT * 1000) / c.speed,
    draft: {},
    done: {},
    odds: Math.min(6, runners(c).length),
  };
};
exports.action = (c, p, a) => {
  const b = c.S.bet;
  if (!b || p.id in b.done) return;
  const d = (b.draft[p.id] = b.draft[p.id] || { who: null, amt: 0 });
  if (a.set === 'who' && runners(c).some(x => x.id === a.v)) d.who = a.v;
  if (a.set === 'amt' && SHARES[a.v] != null) d.amt = +a.v;
  if (a.pass) b.done[p.id] = null;
  if (a.place) {
    if (!d.who) return 'Pick who you think will win';
    const n = amount(p, d.amt);
    if (n < 1) return 'Your bank is empty';
    b.done[p.id] = { who: d.who, amt: n };
  }
};
exports.ready = c => c.now >= c.S.bet.deadline || c.near.every(p => p.id in c.S.bet.done || !(p.bank > 0));
exports.lock = c => {
  // take the stakes
  const b = c.S.bet;
  c.S.stakes = [];
  c.S.results = null;
  if (!b) return;
  for (const p of c.all) {
    const x = b.done[p.id];
    if (!x || !c.S.g.ids.includes(x.who)) continue;
    const amt = Math.min(x.amt, p.bank);
    p.bank -= amt;
    c.S.stakes.push({ id: p.id, who: x.who, amt, odds: b.odds });
  }
  c.S.bet = null;
};
exports.refund = c => {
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
    if (st.length) c.S.results.push('Nobody won, so all bets are returned');
    return exports.refund(c);
  }
  for (const s of st) {
    const p = c.all.find(x => x.id === s.id);
    if (!p) continue;
    const got = win.includes(s.who) ? Math.max(s.amt, Math.round((s.amt * s.odds) / win.length)) : 0;
    p.bank += got;
    c.S.results.push(
      p.name +
        ' bet ' +
        num(s.amt) +
        ' on ' +
        (s.who === s.id ? 'themself' : c.byId(s.who).name) +
        (got ? ' and won ' + num(got - s.amt) + '!' : ' and lost it')
    );
  }
  c.S.stakes = [];
};
exports.tv = c => {
  const b = c.S.bet,
    L = c.all
      .filter(p => b.done[p.id])
      .map(p => p.name + ': ' + num(b.done[p.id].amt) + ' on ' + c.byId(b.done[p.id].who).name);
  return {
    kicker: 'Place your bets!',
    title: 'Who’s going to win ' + c.games[b.game].name + '?',
    lines: L.slice(0, 8),
    note: 'A winning bet pays ' + b.odds + ' times what you put in',
    chips: c.near.map(p => ({ ...who(p), done: p.id in b.done })),
  };
};
exports.phone = (c, p) => {
  const b = c.S.bet,
    d = b.draft[p.id] || { who: null, amt: 0 },
    x = b.done[p.id];
  if (p.id in b.done)
    return {
      title: x ? num(x.amt) + ' on ' + (x.who === p.id ? 'yourself' : c.byId(x.who).name) + '!' : 'No bet this time',
      note: 'Starting soon…',
    };
  if (!(p.bank > 0)) return { title: 'No points to bet', note: 'Win some in this one!' };
  return {
    title: 'Who’s going to win?',
    picks: [
      { key: 'who', options: runners(c).map(r => ({ v: r.id, label: r === p ? 'Me!' : r.name, on: d.who === r.id })) },
      { key: 'amt', options: SHARES.map((_, i) => ({ v: i, label: num(amount(p, i)), on: d.amt === i })) },
    ],
    note: 'Pays ' + b.odds + ' to 1 on ' + c.games[b.game].name + '. You have ' + num(p.bank) + '.',
    buttons: [
      { label: 'Place bet', send: { t: 'act', a: { place: 1 } } },
      { label: 'No bet', send: { t: 'act', a: { pass: 1 } } },
    ],
  };
};
