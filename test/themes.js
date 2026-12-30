// Plays every theme x level through the real game module (no sockets) and checks each target fits the filter.
process.env.GEO_DIR = process.env.GEO_DIR || require('./helpers').MAP_DIR;
const maps = require('../geo'),
  g = maps.open({ key: maps.latest() }),
  pin = require('../games/pin'),
  assert = require('assert');
assert(g.fresh(), 'run geo-fetch first');
const d = g.data;
for (const theme of ['all', 'streets', 'landmarks', 'food', 'fun', 'photos'])
  for (const level of ['easy', 'normal', 'hard']) {
    const S = { used: {}, prefs: {}, players: [] },
      ps = ['A', 'B'].map(id => ({ id, name: id, color: '#000', score: 0, prefs: { units: 'auto' } })),
      G = { ids: ['A', 'B'] };
    let over = false;
    let now = 0;
    const c = {
      S,
      g: G,
      get now() {
        return now;
      },
      speed: 1,
      players: ps,
      here: ps,
      all: ps,
      host: ps[0],
      lead: ps[0],
      settings: {},
      isOn: () => true,
      geo: g,
      byId: id => ps.find(p => p.id === id),
      finish: () => {
        over = true;
      },
    };
    pin.start(c);
    pin.action(c, ps[1], { set: 'theme', v: 'food' });
    assert.equal(G.opt.theme, 'all', 'non-host changed theme');
    pin.action(c, ps[0], { set: 'theme', v: theme });
    pin.action(c, ps[0], { set: 'level', v: level });
    pin.action(c, ps[0], { go: 1 });
    const kinds = {},
      names = [];
    let n = 0;
    while (!over && n++ < 500) {
      now += 200000;
      pin.tick(c);
      if (G.phase === 'ask' && names.length < G.n) {
        const t = G.t,
          k = t.photo ? 'photo' : t.kind === 'street' ? 'street' : 'place';
        kinds[k] = (kinds[k] || 0) + 1;
        names.push(k + t.name);
        if (k === 'photo') {
          const f = d.photos.find(x => x.title === t.name);
          if (['food', 'fun'].includes(theme)) assert(f.tags.includes(theme), t.name);
          if (theme === 'landmarks') assert(f.tags.includes('landmark'));
          if (level !== 'hard') assert(!f.inside);
        }
        if (k === 'place' && theme === 'food') assert(/restaurant|cafe|ice/.test(t.kind), t.name + t.kind);
        assert.equal(G.deadline - now, level === 'hard' ? 30000 : 60000);
        assert.equal(pin.phone(c, ps[0]).map.bare, level === 'hard');
      }
    }
    assert(over && names.length === 8 && new Set(names).size === 8, theme + level + ' repeats or stalls: ' + names);
    assert.deepEqual(S.chosen.pin, { theme, level });
    console.log(theme.padEnd(10), level.padEnd(7), JSON.stringify(kinds));
  }
console.log('PASS');
process.exit(0);
