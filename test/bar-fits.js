// The bar at the bottom covers nothing: every screen of every game, on small and large phones, upright and sideways, with and without
// the TV on top. Everything is measured, not looked at.
const { assert, bringTo, browserTest, spills } = require('./helpers'),
  { playAll } = require('./pretend-room');
const SIZES = [
    [360, 640],
    [390, 844],
    [844, 390],
    [320, 568],
    [667, 375],
    [1024, 768],
  ],
  ME = { name: 'Wwwwwwwwwwww', color: '#e83e9c', icon: 'ghost' },
  LONG = 'Draw: a very nervous octopus who is late for its own surprise party',
  weapons = ['Rocket', 'Big one', 'Triple', 'Digger', 'Roller'].map((name, i) => ({
    id: name,
    name,
    icon: '🚀',
    left: i ? 2 : null,
  })),
  shop = [1, 2, 3].map(i => ({ id: 'x' + i, label: 'Double points ' + i, cost: '1,500', bad: i > 1, who: [] }));
// Paper Army, with the buttons and the piece from close by.
const PAPER = {
    w: 1440,
    h: 900,
    r: 28,
    dash: 64,
    shot: [150, 820],
    flick: [0.3, 2.6],
    line: 1900,
    doodle: 700,
    map: true,
    base: 0,
  },
  SHEET = {
    e: 0,
    k: 1,
    ink: [
      ['c', 0, 0, 200, 300],
      ['c', 1, 1, 900, 500],
    ],
    who: [ME, { ...ME, color: '#2f7fff' }],
    do: 'turn',
    turn: 0,
    me: 0,
    left: 5,
    shot: false,
    coffee: null,
  };
// More than the games happened to show: long questions, everything in the shop, a host's buttons.
const HOST = ['Pause', 'Skip ahead', 'End game'].map(label => ({ label, send: { t: label } })),
  base = { me: ME, score: '999,999', horn: true, shop, ctl: HOST },
  WORST = {
    'worst drawing': { ...base, title: LONG, draw: { key: 'a', mono: null } },
    'worst sabotaged drawing': { ...base, title: LONG, draw: { key: 'a', mono: 1 } },
    'worst made from a start': {
      ...base,
      title: LONG,
      draw: { key: 'b', turns: true, start: { drawing: [{ c: 0, p: [300, 300, 700, 700] }] } },
    },
    'worst start': { ...base, title: LONG, draw: { key: 'c', plain: true } },
    'worst map': {
      ...base,
      title: 'Where is the old water tower?',
      note: 'A closer guess is more points',
      map: { id: 0, n: 1 },
    },
    'worst stick': { ...base, stick: { color: '#e83e9c', travel: 60, hint: 'Push', button: { label: 'DASH!' } } },
    'worst long button': { ...base, stick: { color: '#e83e9c', travel: 60, tall: 1, hint: 'Drag anywhere here to roll', button: { label: 'SNOWBALLS!' } } }, // prettier-ignore
    'worst tall stick': { ...base, stick: { color: '#e83e9c', travel: 60, tall: 1, hint: 'Push' } },
    'worst big button': { ...base, tap: { ...ME, picture: 'turn' } },
    'worst swipe': { ...base, swipe: { color: '#e83e9c' } },
    'worst silly': { ...base, title: 'Tap it!', silly: true },
    'worst sling': { ...base, sling: { k: 1, hp: 100, color: '#e83e9c', weapons } },
    'worst sheet': { ...base, paper: PAPER, sheet: SHEET },
    'worst sheet with giving up': { ...base, paper: PAPER, sheet: SHEET, ctl: [...HOST, { label: 'Give up', send: { t: 'act' }, own: true }] }, // prettier-ignore
    'worst sheet without the map': { ...base, paper: { ...PAPER, map: false }, sheet: SHEET },
    'worst pictures': {
      ...base,
      title: 'Lick the ice cream!',
      show: { picture: 'iceCream' },
      options: ['hand', 'iceCream', 'chicken', 'egg'].map((picture, pick) => ({
        label: pick ? 'Ice cream' : 'Bentilador',
        pick,
        picture,
      })),
    },
    'worst pictures, pressed': {
      ...base,
      title: 'Smell the flower!',
      show: { picture: 'flower' },
      options: ['hand', 'iceCream', 'chicken', 'egg'].map((picture, pick) => ({ label: 'Ice cream', pick, picture, flash: pick < 2 && { n: pick + 1, text: 'YES!', good: !pick } })), // prettier-ignore
    },
    'worst text': { ...base, title: LONG, input: { key: 'k', max: 80, placeholder: 'x' } },
  };

// One of each kind of screen: the same fields, as every player of every game saw it.
const seen = { ...WORST };
playAll(['Ann', 'Bob', 'Cy', 'Dee'], (game, crowd) => {
  for (const c of crowd)
    for (const m of c.got.splice(0))
      if (m.t === 'view') {
        const v = m.v,
          kind = Object.keys(v).filter(k => v[k] && (!Array.isArray(v[k]) || v[k].length));
        seen[[game, ...kind.sort(), (v.title || '').length >> 4, (v.shop || []).length, (v.ctl || []).length]] = v;
      }
});

browserTest(
  async ({ server, browser }) => {
    const problems = [];
    let looked = 0;
    async function check([width, height], tvOn) {
      const p = await (
        await browser.newContext({
          viewport: { width, height },
          hasTouch: true,
          isMobile: true,
          reducedMotion: 'reduce',
        })
      ).newPage();
      p.on('pageerror', e => problems.push(e.message));
      await p.addInitScript(tvOn => {
        if (tvOn) localStorage.tvtop = '1';
        window.WebSocket = function () {
          window.sock = this;
          this.readyState = 1;
          this.close = this.send = () => {};
        };
        window.show = v => {
          const m = { t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v };
          window.sock.onmessage({ data: JSON.stringify(m) });
        };
      }, tvOn);
      await p.goto(server.url);
      await p.evaluate(() => window.sock.onmessage({ data: '{"t":"me","room":"BCDF","me":{"id":"a","rev":1}}' }));
      await bringTo(p, 'play'); // or the first screens would be measured without them
      for (const [what, v] of Object.entries(seen)) {
        looked++;
        const found = await p.evaluate(v => {
          const width = innerWidth;
          const out = [],
            box = e => e.getBoundingClientRect(),
            hit = (a, b) =>
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
          window.show(v);
          scrollTo(0, 0);
          const tv = document.querySelector('#tvtop iframe'),
            fixed = () => {
              const bar = box($('bar'));
              if (Math.abs(bar.bottom - innerHeight) > 1) out.push('the bar ends at ' + bar.bottom);
              if (bar.height > 70) out.push('a tall bar: ' + bar.height);
              if (tv && (box(tv).top !== 0 || box(tv).left !== (width > 1000 ? (width - 560) / 2 : 0)))
                out.push('the TV moved to ' + box(tv).top);
              return [['the bar', bar], ...(tv ? [['the TV', box(tv)]] : [])];
            };
          // Controls that are held or swiped on, and what's used with them: all in view without scrolling.
          const parts = [
            ...document.querySelectorAll(
              '.stick, .tap, .silly, .second, .swap, .arms, .sling, .paper, .guns, .mapwrap, .mapwrap + button, .drawing > canvas, .tools, .shown, .pics, .pics .opt, .pics .pic'
            ),
          ];
          for (const e of parts) {
            const r = box(e),
              name = e.className || e.tagName;
            for (const [other, b] of fixed())
              if (hit(r, b))
                out.push(other + ' covers ' + name + ' by ' + Math.round(Math.min(r.bottom - b.top, b.bottom - r.top)));
            if (r.top < 0 || r.bottom > innerHeight) out.push(name + ' is out of view');
            for (const o of parts)
              if (o !== e && !o.contains(e) && !e.contains(o) && hit(r, box(o)))
                out.push(name + ' is on ' + o.className);
            if (e.matches('.pics .opt') && (r.height < 60 || r.width < 60 || e.scrollHeight > e.clientHeight + 1))
              out.push(name + ' is only ' + r.width + ' x ' + r.height);
            if (e.matches('.pics .pic') && r.height < 24) out.push(name + ' is only ' + r.height + ' high');
            if (e.matches('.stick, .tap, .silly, .sling, .paper, .mapwrap, .drawing > canvas')) {
              if (r.height < 110 || r.width < 150) out.push(name + ' is only ' + r.width + ' x ' + r.height);
              const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              if (!e.contains(top)) out.push(name + ' is under ' + (top && top.id));
            }
          }
          // At the end of the page, the last of it is above the bar.
          scrollTo(0, 1e6);
          const last = [...document.querySelectorAll('#main > *, #shop button, #ctl button')].map(box);
          for (const [other, b] of fixed())
            for (const r of last)
              if (other === 'the bar' && r.bottom > b.top)
                out.push('the bar covers the end of the page by ' + Math.round(r.bottom - b.top));
          return out;
        }, v);
        found.push(...(await spills(p)));
        for (const f of new Set(found))
          problems.push([width + 'x' + height, tvOn ? 'TV on top' : '', what.slice(0, 60), f].join(' | '));
      }
      await p.context().close();
    }
    await Promise.all(
      SIZES.map(async size => {
        for (const tvOn of [false, true]) await check(size, tvOn);
      })
    );
    console.log(Object.keys(seen).length + ' screens, looked at ' + looked + ' times');
    for (const part of ['stick', 'swipe', 'tap', 'sling', 'paper', 'map', 'draw', 'input', 'options', 'poker'])
      assert(
        Object.keys(seen).some(k => k.split(',').includes(part)),
        'no game showed ' + part
      );
    assert(!problems.length, problems.length + ' problems:\n' + problems.slice(0, 60).join('\n'));
  },
  { secs: 150 }
);
