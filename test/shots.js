// Usage: node test/shots.js [game ...]. Makes the small pictures of games for the rules screen: shot-<id>.jpg in public/ or in the pack's, 480 x 270.
// Without names: every game that has `shot: true`. Like crowd.js, it plays each game in a pretend room with made-up players and
// shows what the TV got on a real TV page. The players are the bots' own brains, but what they write is from the lists below.
// Which moment of each game is shown: the table MOMENTS. Run it again whenever a game's looks change; it needn't come out the same.
const path = require('path'),
  fs = require('fs');
process.env.GEO_DIR = process.env.GEO_DIR || require('./helpers').MAP_DIR; // before geo/ is loaded
const { chromium } = require('playwright-core'),
  { findChrome, pictureOf, run, startServer, MAP_DIR } = require('./helpers'),
  { games } = require('../games'),
  brains = require('../bots/brains'),
  { draw, strokes } = require('../bots/doodles'),
  { logs, open } = require('./pretend-room');

const NAMES = ['Mom', 'Zoe', 'Uncle Bob', 'Kim', 'Leo', 'Bea'],
  STEP = 100, // ms of the game per step
  SIZE = { w: 480, h: 270 };

// What gets typed. Each list is gone through in turn.
const TEXTS = {
    comeback: [
      'A raccoon in a tiny tuxedo',
      'Grandma’s secret dance moves',
      'My emotional support pickle',
      'Free hugs, some rules apply',
      'The cat did it. Again.',
      'A suspiciously warm sandwich',
      'Interpretive yodeling',
      'Socks with sandals, proudly',
      'One very smug goose',
      'Nap first, questions later',
    ],
    fib: [
      'a rubber duck',
      'seventeen llamas',
      'bubble wrap',
      'a tiny hat',
      'cold spaghetti',
      'the kazoo',
      'a wheel of cheese',
    ],
    oddone: ['Spaghetti', 'A penguin', 'Pancakes', 'My lucky socks', 'Grandma’s attic', 'A kazoo'],
    telephone: [
      'A cat driving a bus',
      'A penguin eating pizza',
      'A dog flying a rocket',
      'A frog in a boat',
      'A cow under a tree',
      'A snail racing a car',
    ],
  },
  // For Doodle Telephone, what people think they see.
  GUESSES = [
    'A very fancy potato',
    'Lunch is running away',
    'Grandpa at the disco',
    'A sad banana',
    'Moon cheese delivery',
  ];

// For Scribble Swap: what each of them starts with, and what whoever gets it makes of it. Shapes as in bots/doodles.js.
const spiral = Array.from({ length: 50 }, (_, i) => {
  const r = 3 + i * 0.42,
    a = i * 0.32;
  return Math.round(58 + r * Math.cos(a)) + ' ' + Math.round(46 + r * Math.sin(a));
}).join(' ');
const ART = [
  {
    // a lion
    start: ['0 o 50 50 22 22'],
    more: [
      ...Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * 6.283,
          at = (r, d) => Math.round(50 + r * Math.cos(a + d)) + ' ' + Math.round(50 + r * Math.sin(a + d));
        return '5 l ' + at(24, -0.15) + ' ' + at(38, 0) + ' ' + at(24, 0.15);
      }),
      ...['0 o 42 44 2 3', '0 o 58 44 2 3', '1 o 50 54 4 3', '0 a 45 58 5 5 0 170', '0 a 55 58 5 5 10 180'],
      ...['0 l 38 55 20 52', '0 l 38 58 22 62', '0 l 62 55 80 52', '0 l 62 58 78 62'],
    ],
  },
  {
    // a sailing boat
    start: ['0 z 52 14 80 62 52 62'],
    more: [
      ...['5 l 50 10 50 72', '1 z 50 10 34 16 50 22', '1 z 48 26 24 62 48 62'],
      ...['5 z 12 70 90 70 76 86 26 86', '2 l 4 90 14 85 26 92 38 85 50 92 62 85 74 92 86 85 96 90'],
      ...['4 o 16 20 8 8', '4 l 16 6 16 2', '4 l 28 20 33 20', '4 l 6 30 3 33'],
    ],
  },
  {
    // a king
    start: ['0 l 24 36 30 12 41 28 50 8 59 28 70 12 76 36'],
    more: [
      ...['4 l 24 36 76 36', '1 o 50 31 3 3', '2 o 36 31 2 2', '2 o 64 31 2 2', '0 a 50 50 26 34 0 180'],
      ...['0 l 24 36 24 50', '0 l 76 36 76 50', '0 o 40 50 3 3', '0 o 60 50 3 3', '1 a 50 62 12 8 20 160'],
      ...['5 l 34 66 40 88 50 76 60 88 66 66'],
    ],
  },
  {
    // a snail
    start: ['0 l ' + spiral],
    more: [
      ...['3 l 80 60 76 74 60 80 14 82 8 74 16 66 18 52 26 48 32 58 36 70 46 66'],
      ...['3 l 18 52 12 34', '3 l 26 48 30 32', '0 o 12 31 3 3', '0 o 30 29 3 3', '0 a 22 60 5 4 20 160'],
      ...['3 l 2 90 20 86 40 92 60 86 80 92 98 87'],
    ],
  },
  {
    // a bicycle
    start: ['0 o 24 66 18 18', '0 o 76 66 18 18'],
    more: [
      ...['1 z 24 66 40 40 66 40 50 66', '1 l 50 66 38 34', '1 l 76 66 64 30 74 28', '0 l 32 34 46 34'],
      ...['0 o 44 14 8 8', '0 l 44 22 46 34 58 46 50 64', '0 l 45 26 68 32'],
      ...['2 l 2 40 12 40', '2 l 4 50 16 50', '3 l 2 88 98 88'],
    ],
  },
  {
    // a flower
    start: ['0 l 50 42 50 90'],
    more: [
      ...[0, 1, 2, 3, 4, 5].map(
        i =>
          '1 o ' + Math.round(50 + 17 * Math.cos(i * 1.047)) + ' ' + Math.round(30 + 17 * Math.sin(i * 1.047)) + ' 9 9'
      ),
      ...['4 o 50 30 9 9', '0 o 47 28 1 1', '0 o 53 28 1 1', '0 a 50 31 4 4 20 160'],
      ...['3 z 50 70 34 58 28 66 40 74', '3 z 50 62 66 50 74 58 62 68', '5 l 28 92 72 92'],
    ],
  },
];

// players: how many of NAMES. phase: the one to show. after: seconds into it, at least. when(g, frame): and only if this is so.
// options: what the host picks on the setup screen. wait: ms the TV gets to animate before the picture.
// cut: the part of the 1280 x 720 TV to show, if not all of it (16:9).
const MOMENTS = {
  comeback: {
    phase: 'reveal',
    when: g => new Set(Object.values(g.matches[g.i].votes)).size > 1,
    wait: 3000,
  },
  // only with a title there's plenty to draw for
  doodle: {
    players: 5,
    phase: 'reveal',
    when: g => draw(g.r.truth).length > 16 && Object.keys(g.r.votes).length > 2,
    wait: 3500,
  },
  fib: { phase: 'reveal', wait: 3500 },
  trivia: { phase: 'reveal', wait: 3000 },
  telephone: { phase: 'show', when: g => g.j === 1 && g.chains[g.i][1].d, wait: 5000 },
  oddone: { phase: 'reveal', wait: 3000 },
  mindreader: { phase: 'reveal', when: g => g.truth !== null, wait: 3000 },
  // the place not at the edge of the map, or the pins would be hard to see
  pin: { phase: 'reveal', when: g => g.t.pts && g.t.pts.length === 1 && Math.hypot(...g.t.pts[0]) < 3500, wait: 6000 },
  poker: {
    phase: 'show',
    when: g => g.h && g.h.board.length === 5 && g.h.order.filter(id => !g.h.folded[id]).length >= 3,
    wait: 4000,
  },
  // somebody just got shoved
  brawl: {
    phase: 'fight',
    cut: { x: 160, y: 108, width: 960, height: 540 }, // closer: the floe is all there is
    after: 5,
    when: g => Object.values(g.b).filter(b => !b.out).length >= 4 && Object.values(g.b).some(b => g.t < b.at + 0.2),
  },
  // much of it lit up, and most still looking for the way out
  maze: {
    phase: 'run',
    after: 8,
    when: g => g.lit.filter(Boolean).length > g.lit.length * 0.55 && Object.values(g.b).filter(b => !b.out).length >= 4,
  },
  // something just blew up, and more is in the air
  blast: { phase: 'fly', when: (g, f) => g.shots.length >= 1 && f && f.e && f.e.some(x => x[3] === 'b') },
  snake: { phase: 'play', after: 35, when: g => Object.values(g.s).filter(s => s.body.length > 8).length >= 4 },
  farm: { phase: 'play', after: 25 },
  hop: { phase: 'play', after: 17 },
  scribble: { phase: 'show', wait: 9500 },
  battle: { phase: 'turn', when: g => g.round >= 3, wait: 1500 },
  tag: { phase: 'play', after: 12 },
  catch: { phase: 'play', after: 12 },
  // the carabao on the road. SHHH! is the one word that needs no translation
  jeepney: { phase: 'play', when: g => g.event && g.event.kind === 'hush' && g.event.teased },
  frog: { phase: 'play', when: g => g.quick.out, wait: 1200 },
};

const pick = list => list[Math.floor(Math.random() * list.length)];

// Somebody playing: the brain of the game's bots, with our own words and drawings.
function player(id, c, tv, texts, scribble) {
  const own = brains.of(id).slice(1), // the first is about the room, not the game
    b = {
      v: null,
      board: { v: null, f: null, at: 0 },
      game: id,
      me: null,
      mem: {},
      skill: 0.8,
      speed: 1,
      tries: 0,
      refused: null,
      chance: p => Math.random() < p,
      pick,
      left: () => 30,
      send: m => c.say(m),
    };
  let key = null,
    due = 0;
  return function step(i) {
    const v = c.view;
    if (!v) return;
    Object.assign(b, { v, me: c.me, board: { v: tv.v, f: tv.f, at: Date.now() } });
    const brain = own.find(x => x.asks && x.asks(b)),
      asked = v.input ? v.input.key : v.draw ? v.draw.key : brain && brain.asks(b);
    if (asked !== key) [key, due] = [asked, i + 3 + Math.floor(Math.random() * 25)];
    if (key && i >= due) {
      due = i + 50;
      if (v.input) c.act({ key: v.input.key, text: texts(v).slice(0, v.input.max) });
      else if (v.draw && id === 'scribble') c.act({ key: v.draw.key, drawing: scribble(v.draw.start) });
      else if (v.draw && (id === 'doodle' || id === 'telephone'))
        c.act({ key: v.draw.key, drawing: draw(String(v.title).replace(/^Draw: /, ''), { wobble: 3 }) });
      else if (brain) for (const m of [].concat(brain.answer(b) || [])) c.say(m);
      else if (v.options) {
        const o = pick(v.options.filter(x => !x.mine));
        if (o) c.act({ pick: o.pick, q: o.q });
      }
    }
    const steering = own.find(x => x.steers && x.steers(b));
    if (steering) for (const m of [].concat(steering.steer(b) || [])) c.say({ t: 'j', ...m });
    else if (v.stick && i % 9 === 0) {
      const a = Math.random() * 6.28;
      c.say({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
    }
  };
}

// Where the pins go: around the right place, some close and some not.
function pins(c, g, i) {
  const v = c.view;
  if (!v || !v.map || i < 10 || g.pins[c.me.id]) return;
  const t = g.t,
    at = t.pts ? t.pts[0] : t.lines[0],
    far = 150 + Math.random() ** 2 * 2500,
    a = Math.random() * 6.28;
  c.act({ n: v.map.n, pin: [at[0] + far * Math.cos(a), at[1] + far * Math.sin(a)] });
}

// A room of its own each time: one with a code that was used would carry on from there.
let rooms = 0;
const code = () => 'SH' + [Math.floor(rooms / 20), rooms++ % 20].map(k => 'BCDFGHJKLMNPQRSTVWXZ'[k]).join('');

// Plays a game until its moment. Returns what the TV got: the view, and the last few seconds of movement.
function play(id) {
  const m = MOMENTS[id] || { phase: 'play', after: 10 }, // a new game: a guess
    maps = require('../geo'),
    r = open(code(), {
      geo: { open: () => maps.open({ key: maps.latest() }) },
    }),
    screen = r.tv(),
    tv = { v: null, f: null },
    frames = [],
    crowd = NAMES.slice(0, m.players || 6).map(name => r.join(name)),
    counts = {};
  screen.ws.bufferedAmount = 0; // or it gets no movement
  const texts = v => {
    const list = id === 'telephone' && v.drawing !== undefined ? GUESSES : TEXTS[id] || GUESSES;
    counts[list === GUESSES] = (counts[list === GUESSES] || 0) + 1;
    return list[(counts[list === GUESSES] - 1) % list.length];
  };
  // Their own start, or what goes with the one they were dealt.
  const scribble = (c, k) => start => {
    const g = r.g(),
      by = start && g.starts[g.hand[c.me.id]].by,
      from = start ? crowd.findIndex(x => x.me.id === by) : k;
    return strokes(ART[Math.max(0, from)][start ? 'more' : 'start'], { wobble: 4 });
  };
  const hands = crowd.map((c, k) => player(id, c, tv, texts, scribble(c, k)));
  crowd[0].say({ t: 'start', game: id });
  let phase,
    since = 0;
  for (let i = 0; i < 15000; i++) {
    const S = r.state();
    if (S.screen !== 'game') break;
    const g = S.g;
    if (g.phase !== phase) {
      [phase, since] = [g.phase, i];
      if (phase === 'ready' || phase === 'intro') frames.length = 0;
    }
    if (phase === m.phase && i - since >= Math.max(2, ((m.after || 0) * 1000) / STEP) && (!m.when || m.when(g, tv.f))) {
      for (const c of crowd) c.leave();
      return { view: { ...tv.msg, now: Date.now() }, frames: frames.slice(-90), wait: m.wait, cut: m.cut };
    }
    if (phase === 'setup') {
      for (const [set, v] of Object.entries(m.options || {})) crowd[0].act({ set, v });
      if (i - since > 2) crowd[0].act({ go: 1 });
    } else
      crowd.forEach((c, k) => {
        if (id === 'pin') pins(c, g, i - since);
        else hands[k](i);
      });
    for (let f = 0; f < 3; f++) r.frame(STEP / 3000);
    r.wait(STEP);
    for (const msg of screen.got) {
      if (msg.t === 'view') [tv.msg, tv.v] = [msg, msg.v];
      if (msg.t === 'f' && !msg.f.hearts) {
        frames.push(msg);
        tv.f = msg.f;
      }
    }
    screen.got = [];
    if (frames.length > 200) frames.splice(0, 100);
    for (const c of crowd) c.got = [];
  }
  return null;
}

// Until it comes out: somebody may win before the moment we want.
function scene(id) {
  for (let n = 0; n < 20; n++) {
    const s = play(id);
    const failed = logs.find(l => l.startsWith('!!'));
    if (failed) throw Error(failed);
    if (s) return s;
  }
  throw Error(id + ': never got to ' + JSON.stringify(MOMENTS[id]));
}

run(async cleanup => {
  const all = Object.keys(games).filter(id => games[id].shot),
    wanted = process.argv.slice(2),
    ids = wanted.length ? wanted : all;
  for (const id of ids) if (!games[id]) throw Error('usage: node test/shots.js [' + all.join(' ') + ']');
  if (ids.includes('pin') && !fs.existsSync(MAP_DIR)) throw Error('no test map: node test/geo-fetch.js');

  const server = await startServer({ GEO_DIR: process.env.GEO_DIR }),
    browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
  cleanup.push(server.stop, () => browser.close());
  const small = await browser.newPage(); // only to make pictures smaller

  async function picture(id, s) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } }),
      page = await context.newPage();
    page.on('pageerror', e => console.log(id + ': error in the page:', e.message));
    await page.addInitScript(() => {
      window.WebSocket = function () {
        window.sock = this;
        this.readyState = 1;
        this.close = this.send = () => {};
      };
      window.show = m => window.sock.onmessage({ data: JSON.stringify(m) });
    });
    await page.goto(server.url + '/tv');
    await page.waitForFunction(() => window.sock && window.sock.onmessage);
    // Without the bar with the address, everything has the whole 16:9 screen.
    await page.addStyleTag({ content: '#quiet, #full, #foot { display: none !important; }' });
    await page.evaluate(() => document.fonts.ready);
    // The clocks in here ran ahead of the browser's.
    await page.evaluate(m => {
      if (m.deadline) m.deadline += Date.now() - m.now;
      m.now = Date.now();
      m.ver = 1;
      window.show(m);
    }, s.view);
    await page.waitForFunction(() => window.scriptsReady());
    await page.waitForTimeout(s.wait || 600);
    // The last seconds of movement, about as fast as they happened.
    await page.evaluate(async frames => {
      for (const f of frames) {
        window.show(f);
        await new Promise(r => setTimeout(r, 33));
      }
    }, s.frames);
    const png = await page.screenshot(s.cut ? { clip: s.cut } : {});
    await context.close();
    const url = await small.evaluate(
      async ({ src, w, h }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const canvas = (width, height, from) => {
            const c = document.createElement('canvas');
            Object.assign(c, { width, height });
            const x = c.getContext('2d');
            x.imageSmoothingQuality = 'high';
            x.drawImage(from, 0, 0, width, height);
            return c;
          },
          out = canvas(w, h, canvas(w * 2, h * 2, img));
        let url;
        // as good as fits in 25 KB
        for (let q = 1; q > 0.3; q -= 0.04) {
          url = out.toDataURL('image/jpeg', q);
          if (url.length * 0.75 <= 25000) break;
        }
        return url;
      },
      { src: 'data:image/png;base64,' + png.toString('base64'), ...SIZE }
    );
    const file = pictureOf(id),
      data = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(file, data);
    console.log(file, Math.round(data.length / 102.4) / 10 + ' KB');
  }

  for (const id of ids)
    try {
      await picture(id, scene(id));
    } catch (e) {
      console.log(id + ': ' + e.message);
    }
}, 900);
