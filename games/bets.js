// Bets with points (how many somebody can use: points.js), for anyone connected, playing or not:
// - on the game: who's going to win? Open until the rules are over.
// - on a round: who gets the most points in it? A game says which round is open with round(c); see betRound in lib.js.
// Both are a "book": {odds, placed: {player id: {who, amt}}}. A placed bet can be changed until the book closes. Only then do the
// stakes leave the bank (take), and later they're paid out (pay) or go back (giveBack), whichever way the game ends.
// The game's book is S.bet while it's open and S.stakes after that. A round's is g.side: {n, base: scores before it, stakes once closed}.
const { who, num } = require('./lib'),
  points = require('./points'),
  { STANDARD } = require('../config'),
  say = require('./say');
const LEAST = 50, // or everything, if that's less
  ON_GAME = { most: 0.5, start: 0.05 }, // parts of what somebody can use
  ON_ROUND = { most: 0.1, start: 0.02 }; // less, as there are many rounds
const runners = c => c.here.filter(c.isOn);
const oddsNow = c => Math.min(6, runners(c).length);
const book = c => ({ odds: oddsNow(c), placed: {} });

// ---- which book somebody can bet in right now
exports.isOpen = c => !!c.S.bet && c.S.screen === 'game' && ['setup', 'intro'].includes(c.g.phase);
const roundNow = c => {
  const { round } = c.games[c.S.gameId];
  return (round && round(c)) || null;
};
// Rooms saved by older code have {draft, done}, with null for "no bet".
const placedIn = b => {
  if (!b.placed) {
    b.placed = Object.fromEntries(Object.entries(b.done || {}).filter(([, bet]) => bet));
    delete b.draft;
    delete b.done;
  }
  return b.placed;
};
// Who a game lets this player bet on in this round, going by its mayBet(c, p, who).
const allowed = (c, p, list) => {
  const { mayBet } = c.games[c.S.gameId];
  return mayBet ? list.filter(who => mayBet(c, p, who)) : list;
};
// {id, book, size, list: who can be bet on, n: the round} or null.
function offer(c, p) {
  const guest = p.sit || !c.g.ids.includes(p.id),
    list = runners(c);
  if (!points.usable(c, p) || list.length < 2 || (p.bot && guest)) return null; // a bot that waits mustn't meddle
  if (exports.isOpen(c)) return { id: c.g.uid + ' game', book: c.S.bet, size: ON_GAME, list };
  const r = roundNow(c),
    side = c.g.side;
  if (!c.settings.roundBets || !r || !r.open || !side || side.n !== r.n || side.stakes) return null;
  const mine = allowed(c, p, list);
  return mine.length ? { id: c.g.uid + ' ' + r.n, book: side, size: ON_ROUND, list: mine, n: r.n } : null;
}
// The slider: round numbers, and at least LEAST.
function sizes(c, p, size) {
  const most = points.usable(c, p),
    limit = Math.min(most, Math.max(LEAST, most * size.most)),
    step = Math.max(10, 10 ** (Math.floor(Math.log10(limit)) - 1)),
    round = n => Math.floor(n / step) * step,
    max = round(limit) || limit,
    min = Math.min(max, Math.max(LEAST, step));
  return { min, max, step, start: Math.max(min, Math.min(max, round(most * size.start))) };
}

const line = (c, id, { who, amt }) =>
  say('{name}: {n} on {who}', { name: c.byId(id).name, n: num(amt), who: c.byId(who).name });

// ---- a phone's bet: {id: the offer's, who, amt}. Returns 'late' when that one is closed, a text
// (what's wrong), or {tv: for everybody to see} if bets aren't secret.
exports.place = (c, p, m) => {
  const o = offer(c, p);
  if (!o || m.id !== o.id) return 'late';
  if (!Number.isInteger(m.amt)) return;
  if (!o.list.some(x => x.id === m.who)) return say('You can’t bet on them now');
  const { min, max } = sizes(c, p, o.size);
  const placed = placedIn(o.book),
    before = placed[p.id],
    bet = (placed[p.id] = { who: m.who, amt: Math.max(min, Math.min(max, m.amt)) });
  if (!c.settings.secretBets && !(before && before.who === bet.who && before.amt === bet.amt))
    return { tv: line(c, p.id, bet) };
};

// ---- the money
// Takes the stakes, and returns them as a list.
function take(c, b) {
  const stakes = [],
    placed = placedIn(b);
  if (c.here.length < 2) return stakes; // nobody left to lose to
  for (const p of c.all) {
    const x = placed[p.id];
    if (!x || !c.here.some(r => r.id === x.who)) continue;
    const amt = Math.min(x.amt, points.usable(c, p));
    if (amt <= 0) continue;
    points.spend(c, p, amt);
    stakes.push({ id: p.id, who: x.who, amt, odds: b.odds });
  }
  return stakes;
}
const owner = (c, s) => c.all.find(p => p.id === s.id);
const giveBack = (c, stakes) => {
  for (const s of stakes) if (owner(c, s)) points.earn(c, owner(c, s), s.amt);
};
// worth(p): the points that count for this bet. The most wins, and a tie splits it. Returns what there is to say:
// {mine: {player id: text}, all: [{id, who, amt, net}]}, best first. net: won or lost, 0 if it was returned.
function pay(c, stakes, worth) {
  const out = { mine: {}, all: [] };
  if (!stakes.length) return out;
  const top = Math.max(0, ...c.players.map(p => worth(p))),
    win = c.players.filter(p => worth(p) === top).map(p => p.id);
  if (top <= 0) {
    giveBack(c, stakes);
    for (const s of stakes) {
      out.mine[s.id] = say('Nobody scored, so you get your bet back');
      out.all.push({ ...s, net: 0 });
    }
    return out;
  }
  for (const s of stakes) {
    const p = owner(c, s);
    if (!p) continue;
    const right = win.includes(s.who),
      got = right ? Math.max(s.amt, Math.round((s.amt * s.odds) / win.length)) : 0,
      self = s.who === s.id,
      values = { who: c.byId(s.who).name, n: num(right ? got - s.amt : s.amt) };
    points.earn(c, p, got);
    out.mine[s.id] = right
      ? got === s.amt
        ? say('A tie, so you get your bet back')
        : say(self ? 'Your bet on yourself won {n}!' : 'Your bet on {who} won {n}!', values)
      : say(self ? 'Your bet on yourself lost {n}' : 'Your bet on {who} lost {n}', values);
    out.all.push({ ...s, net: got - s.amt });
  }
  out.all.sort((a, b) => b.net - a.net);
  return out;
}

// ---- from start to end
exports.open = c => {
  c.S.stakes = [];
  c.S.results = null;
  const worth =
    c.settings.bets &&
    !c.games[c.S.gameId].ownBank &&
    runners(c).length > 1 &&
    c.near.some(p => points.usable(c, p) > 0);
  c.S.bet = worth ? book(c) : null;
};
const closeRound = c => {
  c.g.side.stakes = c.g.side.stakes || take(c, c.g.side);
};
// Bets that can't stand any more: on somebody who left, or by somebody who turns out to know too much, such as when the next question
// is about them because somebody left. And a bet is never more than its owner can still pay: they may have bought something since.
const stands = (c, id, bet, side) =>
  c.here.some(p => p.id === bet.who) &&
  (!side || !c.here.some(p => p.id === id) || allowed(c, c.byId(id), c.here).length > 0);
function cancel(c, b, side) {
  const placed = placedIn(b);
  for (const id of Object.keys(placed)) {
    const p = c.all.find(x => x.id === id),
      most = p ? points.usable(c, p) : 0;
    if (!most || !stands(c, id, placed[id], side)) delete placed[id];
    else if (placed[id].amt > most) placed[id].amt = most;
  }
}
function endRound(c) {
  const { side } = c.g;
  closeRound(c);
  c.g.betNews = { phase: c.g.phase, ...pay(c, side.stakes, p => p.score - (side.base[p.id] || 0)) };
  c.g.side = null;
}
// Straight after the game's own tick, so before anything else can change the scores.
exports.tick = c => {
  const g = c.g;
  if (!c.settings.bets) c.S.bet = null; // the host switched them off, and nobody has paid yet
  if (c.S.bet) cancel(c, c.S.bet);
  if (c.S.bet && !exports.isOpen(c)) {
    c.S.stakes = take(c, c.S.bet);
    c.S.bet = null;
  }
  const r = roundNow(c);
  if (g.betNews && g.betNews.phase !== g.phase) g.betNews = null;
  if (g.side && !c.settings.roundBets && !g.side.stakes) g.side = null; // the host switched them off
  if (g.side && r && r.n === g.side.n) cancel(c, g.side, true);
  if (g.side && (!r || r.n !== g.side.n)) endRound(c);
  if (g.side && r && !r.open) closeRound(c);
  if (c.settings.roundBets && !g.side && r && r.open && runners(c).length > 1)
    g.side = { ...book(c), n: r.n, base: Object.fromEntries(c.players.map(p => [p.id, p.score])) };
};
// Somebody jumped in: whatever they start with isn't won in this round.
exports.joined = (c, p) => {
  if (c.g.side) c.g.side.base[p.id] = p.score;
};
exports.refund = c => {
  giveBack(c, c.S.stakes || []);
  if (c.g && c.g.side) giveBack(c, c.g.side.stakes || []);
  if (c.g) c.g.side = null;
  c.S.bet = null;
  c.S.stakes = [];
};
// The game ended before anybody could win it.
exports.cutShort = c => {
  const stakes = [...(c.S.stakes || []), ...((c.g.side && c.g.side.stakes) || [])],
    back = say('The game ended early, so you get your bet back');
  exports.refund(c);
  c.S.results = {
    mine: Object.fromEntries(stakes.map(s => [s.id, back])),
    all: stakes.map(s => ({ ...s, net: 0 })),
  };
};
exports.settle = c => {
  if (c.g.side && c.g.side.stakes) endRound(c);
  c.g.side = null; // or a round that never came: nobody has paid for that
  const all = pay(c, c.S.stakes || [], p => p.score),
    last = (c.config || STANDARD).lastBreather ? null : c.g.betNews; // of the round nobody saw the end of
  c.S.results = last ? { mine: { ...last.mine, ...all.mine }, all: [...all.all, ...last.all] } : all;
  c.S.stakes = [];
};
// Does this player have points in a bet that isn't settled yet?
exports.staked = (S, id) =>
  [...(S.stakes || []), ...((S.g && S.g.side && S.g.side.stakes) || [])].some(s => s.id === id);

// ---- what screens show
// What the TV gets: how many bets there are now, and once they're settled, who bet what and how it went. Never who has bet, or
// what, before that: with secretBets nobody should find it in the page either.
exports.tv = c => {
  const open = c.S.bet || c.g.side,
    { results } = c.S,
    done = c.S.screen === 'final' ? results && results.all : c.g.betNews && c.g.betNews.all;
  return {
    bets: c.S.screen === 'game' && open ? Object.keys(placedIn(open)).length : 0,
    chips: (done || []).map(s => ({
      ...who(c.byId(s.id)),
      name: line(c, s.id, s),
      points: !s.net ? say('returned') : (s.net > 0 ? '+' : '−') + num(Math.abs(s.net)),
      won: s.net > 0,
      done: true,
    })),
  };
};
// What the bet sheet needs (public/play-bets.js), or null when this player can't bet now.
exports.phone = (c, p) => {
  const o = offer(c, p);
  if (!o) return null;
  const placed = placedIn(o.book)[p.id],
    bet = placed && stands(c, p.id, placed) ? placed : null;
  return {
    id: o.id,
    title: o.n ? say('Who’ll get the most points in round {n}?', { n: o.n }) : say('Who’s going to win?'),
    note: points.onlyGame(c) ? say('Only with points from this game') : null,
    who: o.list.map(r => ({ id: r.id, name: r === p ? say('Me!') : r.name })),
    odds: o.book.odds,
    ...sizes(c, p, o.size),
    mine: bet
      ? {
          ...bet,
          text:
            bet.who === p.id
              ? say('{n} on yourself!', { n: num(bet.amt) })
              : say('{n} on {who}!', { n: num(bet.amt), who: c.byId(bet.who).name }),
        }
      : null,
    closedSecs: (c.config || STANDARD).betsClosedSecs,
  };
};
// How this player's own bet went: on the round, for as long as the TV shows it, or on the game, on the results screen.
exports.news = (c, p) => {
  const { results } = c.S;
  if (c.S.screen === 'final') return (results && results.mine && results.mine[p.id]) || null;
  return (c.g.betNews && c.g.betNews.mine[p.id]) || null;
};
