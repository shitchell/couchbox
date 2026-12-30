// Power-ups and sabotage: one of each per person per game, priced at 5% of the points you can use (so it costs the leader most).
// A game says what can be bought in it: exports.sells = [{ id, icon, label, did, ok, use }], and bad and to for sabotage.
// did({name, who}): what the TV says when it's bought. to: what the victim's phone says.
// fx lives in g.fx[effect][playerId]. ok(c, target) says when it can be used.
const { num, who } = require('./lib'),
  points = require('./points'),
  say = require('./say');
const fx = (g, k) => {
  g.fx = g.fx || {};
  return (g.fx[k] = g.fx[k] || {});
};
const SECS = 6,
  soon = c => c.now + (SECS * 1000) / c.speed,
  until = (c, k, id) => ((c.g.fx || {})[k] || {})[id] > c.now;
const flip = {
  id: 'flip',
  bad: true,
  icon: '🔄',
  label: say('Flip their controls'),
  did: names => say('{name} flipped the controls on {who}!', names),
  to: say('Your controls are backwards!'),
  use: (c, t) => {
    fx(c.g, 'flip')[t.id] = soon(c);
  },
};
const mono = ok => ({
  id: 'mono',
  bad: true,
  icon: '🖍️',
  label: say('Only one color'),
  did: names => say('{name} took away the crayons from {who}!', names),
  to: say('You only get one color!'),
  ok,
  use: (c, t) => {
    fx(c.g, 'mono')[t.id] = 1 + Math.floor(Math.random() * 5);
  },
});
Object.assign(exports, { flip, fx, mono, soon, until });
exports.has = (c, k, id) => ((c.g.fx || {})[k] || {})[id];
// Free for somebody who has nothing at all. Whoever only can't use their points now, because they're in a wager for instance, can't buy.
const cost = (c, p) => {
    const most = points.usable(c, p);
    return Math.min(most, Math.max(50, Math.round((most * 0.05) / 10) * 10));
  },
  canPay = (c, p) => cost(c, p) > 0 || !points.any(c, p),
  slot = i => (i.bad ? 'bad' : 'good');
const targets = (c, p, i) => c.here.filter(t => t !== p && c.isOn(t) && i.ok(c, t));
exports.list = (c, p) => {
  const used = (c.g.shop || {})[p.id] || {},
    playing = c.g.ids.includes(p.id) && !p.sit,
    price = cost(c, p);
  if (!canPay(c, p)) return [];
  return c.game.sells
    .filter(
      i =>
        c.settings[i.bad ? 'sabotage' : 'powerups'] &&
        !used[slot(i)] &&
        (i.bad ? targets(c, p, i).length : playing && i.ok(c, p))
    )
    .map(i => ({
      id: i.id,
      bad: !!i.bad,
      label: say.join(' ', i.icon, i.label),
      cost: price ? say('{n} points', { n: num(price) }) : say('free'),
      ask: !i.bad
        ? null
        : price
          ? say('Costs {n} points. Who’s getting it?', { n: num(price) })
          : say('It’s free. Who’s getting it?'),
      who: i.bad ? targets(c, p, i).map(t => ({ id: t.id, ...who(t) })) : null,
    }));
};
exports.buy = (c, p, m) => {
  // returns a text (what's wrong), or {tv, to, say}
  const i = c.game.sells.find(x => x.id === m.item),
    offer = i && exports.list(c, p).find(x => x.id === i.id);
  if (!offer) return say('Too late for that one');
  const t = i.bad ? targets(c, p, i).find(x => x.id === m.who) : p;
  if (!t) return say('You can’t get them right now');
  points.spend(c, p, cost(c, p));
  c.g.shop = c.g.shop || {};
  (c.g.shop[p.id] = c.g.shop[p.id] || {})[slot(i)] = i.id;
  i.use(c, t);
  return {
    tv: i.did({ name: p.name, who: t.name }),
    color: p.color,
    to: i.bad ? t.id : null,
    say: i.bad ? i.to : null,
  };
};
