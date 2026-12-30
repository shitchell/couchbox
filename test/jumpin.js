// Usage: node test/jumpin.js <game>. Somebody connects partway through every phase of a game and jumps in: they start
// with 0 points, nothing breaks for anyone, and they get to play.
const { assert, run, sleep, startServer, TOWN, until } = require('./helpers'),
  WebSocket = require('ws'),
  play = require('../bots/random');
const { games } = require('../games'),
  { DEFAULTS } = require('../games/every-game'),
  id = process.argv[2];
assert(Object.hasOwn(Object(games), id), 'usage: node test/jumpin.js ' + Object.keys(games).join('|'));
run(
  async cleanup => {
    const s = await startServer({ SPEED: 12, BETS: '0' });
    cleanup.push(s.stop);
    const code = await s.openRoom();
    let n = 0;
    const seen = {};
    const player = name => {
      const c = { name, did: new Set() },
        ws = new WebSocket('ws://127.0.0.1:' + s.port),
        act = a => ws.send(JSON.stringify({ t: 'act', a }));
      c.say = m => ws.send(JSON.stringify(m));
      ws.on('open', () => c.say({ t: 'join', name, code }));
      ws.on('message', d => {
        const m = JSON.parse(d);
        if (m.t === 'me') c.token = m.me.token;
        if (m.t !== 'view') return;
        const v = (c.view = m.v);
        for (const k of ['input', 'draw', 'map', 'sling', 'stick', 'swipe', 'tap', 'paper', 'poker', 'options'])
          if (v[k]) c.did.add(k);
        if (v.input) act({ key: v.input.key, text: name + ' says ' + n++ });
        if (v.draw) act({ key: v.draw.key, drawing: [{ c: 1, p: [1, 1, 500, 500] }] });
        if (v.locate) c.say(TOWN);
        if (v.map) act({ n: v.map.n, pin: [n++ * 100, 0] });
        if (v.sling) act({ fire: 1, k: v.sling.k, weapon: 'rocket', x: Math.random() - 0.5, y: -0.5 });
        if (v.swipe) c.say({ t: 'j', x: 0, y: Math.random() < 0.5 ? 1 : -1 });
        if (v.tap) c.say({ t: 'j', tap: 1, k: v.tap.key, ms: 300 });
        if (v.stick) c.say({ t: 'j', x: Math.random() - 0.5, y: Math.random() - 0.5 });
        if (v.paper) play({ v, name, send: c.say });
        if (v.poker && v.poker.turn) act({ k: v.poker.turn.k, do: 'call' });
        if (v.poker && v.poker.draw) act({ swap: [] });
        if (v.options) {
          const open = v.options.filter(o => !o.mine),
            o = open[n++ % open.length];
          act({ pick: o.pick, q: o.q });
        }
      });
      return c;
    };
    const crowd = [];
    for (const name of ['Ann', 'Bob', 'Cy']) {
      crowd.push(player(name));
      await until(() => crowd.at(-1).view, name);
    }
    crowd[0].say({ t: 'start', game: id });
    await until(() => s.state().screen === 'game', 'the game');
    // a new face in each new phase
    const late = [];
    while (s.state().screen === 'game') {
      const { g } = s.state();
      if (g && !seen[g.phase] && late.length < 8) {
        seen[g.phase] = true;
        const c = player('Late' + late.length);
        late.push(c);
        await until(() => c.view && !c.view.join, 'the newcomer', 5000);
        if (s.state().screen !== 'game') break;
        assert.equal(c.view.title, 'There’s a game on!');
        c.say({ t: 'sit' });
        await until(() => !/game on|watching/.test(c.view.title), 'a way in (' + g.phase + ')', 3000);
        const st = s.state(),
          p = st.players.find(p => p.name === c.name);
        if (st.screen === 'game' && !games[id].ownBank && st.g.waiting.includes(p.id))
          assert(games[id].busy !== DEFAULTS.busy, 'left waiting');
        c.phase = g.phase;
      }
      await sleep(15);
      assert(!s.log().includes('!!'), s.log());
    }
    const { players } = s.state();
    assert(late.length >= 2, 'the game ended too soon to test');
    assert(
      players.every(p => Number.isFinite(p.score) && Number.isInteger(p.bank) && p.bank >= 0),
      JSON.stringify(players)
    );
    assert(late[0].did.size, 'the first newcomer never got to play');
    console.log(
      id + ': joined during',
      late.map(c => c.phase + ' (' + ([...c.did].join('+') || 'watched it out') + ')').join(', ')
    );
  },
  id === 'battle' ? 200 : 100
); // turns for up to eleven people take 50 to 85 s, and more when the machine is busy
