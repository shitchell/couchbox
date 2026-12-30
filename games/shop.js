// Power-ups and sabotage: one of each per person per game, priced at 5% of the points you can use (so it costs the leader most).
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
// Paper Army: has pieces left, and the battle is on
const fighting = (c, t) => ['turn', 'look'].includes(c.g.phase) && c.g.men.some(m => m.s < 2 && c.g.who[m.w] === t.id);
const ITEMS = {
  brawl: [
    {
      id: 'turbo',
      icon: '⚡',
      label: say('Turbo dash'),
      did: names => say('{name} bought a turbo dash!', names),
      ok: (c, t) => ['ready', 'fight'].includes(c.g.phase) && c.g.b[t.id] && !c.g.b[t.id].out,
      use: (c, t) => {
        fx(c.g, 'turbo')[t.id] = 1;
      },
    },
    { ...flip, ok: (c, t) => c.g.phase === 'fight' && c.g.b[t.id] && !c.g.b[t.id].out },
  ],
  maze: [
    {
      id: 'boots',
      icon: '👟',
      label: say('Speed boots'),
      did: names => say('{name} bought speed boots!', names),
      ok: (c, t) => ['ready', 'run'].includes(c.g.phase) && c.g.b[t.id] && !c.g.b[t.id].out,
      use: (c, t) => {
        fx(c.g, 'boots')[t.id] = 1;
      },
    },
    { ...flip, ok: (c, t) => c.g.phase === 'run' && c.g.b[t.id] && !c.g.b[t.id].out },
  ],
  snake: [
    {
      id: 'ghost',
      icon: '👻',
      label: say('Ghost mode'),
      did: names => say('{name} turned into a ghost!', names),
      ok: (c, t) => c.g.phase === 'play' && !!c.g.s[t.id] && c.g.s[t.id].body.length > 0,
      use: (c, t) => {
        fx(c.g, 'ghost')[t.id] = soon(c);
      },
    },
    { ...flip, ok: (c, t) => c.g.phase === 'play' && !!c.g.s[t.id] && c.g.s[t.id].body.length > 0 },
  ],
  blast: [
    {
      id: 'ammo',
      icon: '📦',
      label: say('+1 Big One, +1 Cluster'),
      did: names => say('{name} restocked the big guns!', names),
      ok: (c, t) => c.g.phase === 'aim' && c.g.b[t.id] && c.g.b[t.id].hp > 0 && !c.g.b[t.id].fired,
      use: (c, t) => {
        c.g.b[t.id].ammo.big++;
        c.g.b[t.id].ammo.cluster++;
      },
    },
    {
      id: 'wobble',
      bad: true,
      icon: '🥴',
      label: say('Wobble their next shot'),
      did: names => say('{name} gave wobbly hands to {who}!', names),
      to: say('Your next shot will wobble!'),
      ok: (c, t) => c.g.phase === 'aim' && c.g.b[t.id] && c.g.b[t.id].hp > 0,
      use: (c, t) => {
        fx(c.g, 'wobble')[t.id] = 1;
      },
    },
  ],
  battle: [
    {
      id: 'steady',
      icon: '📏',
      label: say('Ruler: a dead straight shot'),
      did: names => say('{name} fires with a ruler!', names),
      ok: (c, t) => fighting(c, t) && !exports.has(c, 'steady', t.id),
      use: (c, t) => {
        fx(c.g, 'steady')[t.id] = 1;
      },
    },
    {
      id: 'shaky',
      bad: true,
      icon: '🥴',
      label: say('Bump their elbow'),
      did: names => say('{name} bumped {who}’s elbow!', names),
      to: say('Somebody bumped your elbow! Your next shot will wobble.'),
      ok: (c, t) => fighting(c, t) && !exports.has(c, 'shaky', t.id),
      use: (c, t) => {
        fx(c.g, 'shaky')[t.id] = 1;
      },
    },
  ],
  trivia: [
    {
      id: 'half',
      icon: '✂️',
      label: say('50/50'),
      did: names => say('{name} used a 50/50!', names),
      ok: (c, t) => c.g.phase === 'ask' && !c.g.votes[t.id],
      use: (c, t) => {
        const g = c.g,
          bad = g.opts
            .map((_, i) => i)
            .filter(i => i !== g.right)
            .sort(() => Math.random() - 0.5)
            .slice(0, 2);
        fx(g, 'half')[t.id] = { n: g.n, bad };
      },
    },
    {
      id: 'ice',
      bad: true,
      icon: '❄️',
      label: say('Freeze their buttons'),
      did: names => say('{name} froze {who}!', names),
      to: say('You’re frozen!'),
      ok: (c, t) => c.g.phase === 'ask' && !c.g.votes[t.id],
      use: (c, t) => {
        fx(c.g, 'ice')[t.id] = soon(c);
      },
    },
  ],
  doodle: [mono((c, t) => c.g.phase === 'draw' && !c.g.art[t.id])],
  telephone: [mono(c => c.g.phase === 'make' && c.g.s % 2 === 1)],
};
exports.until = until;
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
  return (ITEMS[c.S.gameId] || [])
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
  const i = (ITEMS[c.S.gameId] || []).find(x => x.id === m.item),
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
