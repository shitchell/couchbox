// The TV's game menu with made-up players, games, hearts and votes, at several screen sizes: nothing overlaps or leaves the
// screen, every vote can be seen, and the space around names is even, measured in pixels as they appear.
const { assert, browserTest, shot } = require('./helpers'),
  QR = require('qrcode'),
  fs = require('fs'),
  path = require('path');
const { games, say } = require('../games'),
  ICONS = Object.keys(
    new Function(fs.readFileSync(path.join(__dirname, '../public/avatars.js')) + ';return AVATARS')()
  );
const SIZES = [
    [1280, 640],
    [1920, 1080],
    [960, 540],
  ],
  SMALL = [
    [412, 400],
    [412, 300],
    [850, 380],
  ],
  LONG = [
    ['Doodle Telephone', 'How well do you know each other?'],
    ['Extraordinarily Wide Name', 'Strange true facts, and answers that people made up'],
  ],
  longer = s => s + ' ' + s.slice(0, Math.round(s.length * 0.4) - 1).trim(), // as a translation might be
  range = n => [...Array(n).keys()];

// What games/screens.js would send. hearts, votes: {place in the list: how many}, 'random' being Surprise me.
function view({ players = 4, count = 13, hearts = {}, votes = {}, result, wordy, off = [], names, numbers }) {
  const all = range(players).map(i => ({
      name: names ? names[i % names.length] : ['Wwwwwwwwwwww', 'Mom', 'Zoe', 'Grandmother'][i % 4],
      color: 'hsl(' + i * 30 + ',60%,40%)',
      icon: ICONS[i],
    })),
    real = Object.entries(games).map(([id, g]) => [id, g.name, say.render('en', g.blurb)]),
    list = range(count).map(i => real[i] || ['made-up-' + i, ...LONG[i % 2]]);
  let next = 0; // each player votes once
  const card = ([id, name, sub], key) => ({
    id,
    name: wordy ? longer(name) : name,
    sub: off.includes(key) ? 'Needs 3 players' : wordy ? longer(sub) : sub,
    color: '#a3422b',
    off: off.includes(key),
    fans: all.slice(0, hearts[key] || 0),
    votes: range(votes[key] || 0).map(() => all[next++]),
  });
  return {
    kicker: 'Pick a game!',
    menu: [...list.map(card), card(['random', 'Surprise me', 'Play a random game'], 'random')],
    result: result
      ? { id: result === 'random' ? list[count - 1][0] : list[result][0], random: result === 'random' }
      : null,
    heartCount: !!numbers,
    foot: { url: 'games.somewhere.example:8080', code: 'WMWM' },
    chips: all.map((p, i) => ({ ...p, name: names ? p.name : p.name + '  12,345', done: i !== 1, off: i === 1 })),
  };
}

// In the page: what's wrong with the menu, and where its cards are.
function look() {
  const problems = [],
    rect = e => {
      const r = e.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    },
    ink = e => {
      const range = document.createRange();
      range.selectNodeContents(e);
      return rect(range);
    },
    seen = e => e && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0,
    within = (a, b, by = 1) => a.l >= b.l - by && a.r <= b.r + by && a.t >= b.t - by && a.b <= b.b + by,
    apart = (what, list) =>
      list.forEach(([n, a], i) =>
        list.slice(i + 1).forEach(([k, b]) => {
          const w = Math.min(a.r, b.r) - Math.max(a.l, b.l),
            h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
          if (w > 1 && h > 1)
            problems.push(what + ': ' + n + ' and ' + k + ' overlap by ' + w.toFixed() + 'x' + h.toFixed());
        })
      ),
    screen = { l: 0, t: 0, r: innerWidth, b: innerHeight },
    all = [...document.querySelectorAll('.card')],
    cards = all,
    qr = document.querySelector('.scan'),
    foot = document.getElementById('foot'),
    pager = document.querySelector('.pager');
  const parts = [
    ...cards.map(e => [e.querySelector('.name').textContent, rect(e)]),
    ['the QR code', rect(qr)],
    ['the address bar', rect(foot)],
  ];
  if (seen(pager)) parts.push(['the line below the games', rect(pager)]);
  document.querySelectorAll('.chip').forEach(e => parts.push([e.textContent, rect(e)]));
  parts.push(['the heading', rect(document.getElementById('top'))]);
  apart('screen', parts);
  parts.forEach(([n, r]) => within(r, screen, 0) || problems.push(n + ' is off the screen'));
  const drawn = [['the heading', rect(document.getElementById('kicker'))]],
    badges = [];
  cards.forEach(e => {
    const name = e.querySelector('.name').textContent,
      inside = [['icon', rect(e.querySelector('.icon'))]];
    for (const c of ['name', 'sub'])
      if (seen(e.querySelector('.' + c))) inside.push([c, ink(e.querySelector('.' + c))]);
    if (seen(e.querySelector('.votes'))) inside.push(['votes', ink(e.querySelector('.votes'))]);
    apart(name, inside);
    inside.forEach(([n, r]) => within(r, rect(e)) || problems.push(name + ': ' + n + ' sticks out of the card'));
    drawn.push(...inside.map(([n, r]) => [name + '’s ' + n, r]));
    // The hearts sit in a notch in the top left corner.
    const hearts = e.querySelector('.fans'),
      card = rect(e);
    if (!hearts) return;
    const h = rect(hearts);
    badges.push([name, h]);
    if (Math.abs(h.l - card.l) > 1 || h.t > card.t || h.b < card.t || h.r > ink(e.querySelector('.name')).l)
      problems.push(name + ': hearts aren’t in their corner');
    // (a line of text is taller than its digits)
    for (const x of hearts.children) {
      const r = rect(x),
        spare = x.tagName === 'B' ? (r.b - r.t) * 0.15 : 0;
      within({ ...r, t: r.t + spare, b: r.b - spare }, h, 0) ||
        problems.push(name + ': ' + x.className + ' sticks out of the hearts');
    }
  });
  // ...and touch nothing, on their own card or the one above.
  for (const [name, h] of badges) for (const d of drawn) apart('hearts of ' + name, [['they', h], d]);
  // One line, readable, across the whole bottom edge.
  const [address, code] = [...foot.children].map(ink),
    bar = rect(foot);
  apart('address bar', [
    ['address', address],
    ['code', code],
  ]);
  for (const r of [address, code]) within(r, bar) || problems.push('the address or code sticks out of its bar');
  const full = document.getElementById('full');
  if (seen(full)) {
    apart('address bar', [
      ['full screen', rect(full)],
      ['address', address],
      ['code', code],
    ]);
    if (!within(rect(full), bar)) problems.push('the full screen button isn’t in the bar');
  }
  if (bar.l > 0 || bar.r < innerWidth || Math.abs(bar.b - innerHeight) > 1)
    problems.push('the bar isn’t along the bottom');
  const px = s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize);
  return {
    problems,
    shown: cards.map(e => e.querySelector('.name').textContent),
    voters: cards.reduce((n, e) => n + e.querySelectorAll('.votes .v').length, 0),
    where: cards.map(e => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight].join()).join(' '),
    dots: document.querySelectorAll('.dots i').length,
    numbers: {
      scale: +parseFloat(document.documentElement.style.fontSize).toFixed(2),
      qr: Math.round(rect(qr).r - rect(qr).l),
      name: px('.card .name').toFixed(1),
      sub: px('.card .sub').toFixed(1),
      foot: px('#foot').toFixed(1),
      chip: px('.chip').toFixed(1),
    },
  };
}

// In the page: what's wrong with who voted. Nobody is cut off, no icon covers its ring, and icons without names are equal circles.
function voters() {
  const problems = [],
    inside = (a, b, by) =>
      a.left >= b.left + by && a.right <= b.right - by && a.top >= b.top + by && a.bottom <= b.bottom - by;
  document.querySelectorAll('.votes').forEach(votes => {
    const all = [...votes.children],
      box = votes.getBoundingClientRect(),
      first = all[0].getBoundingClientRect(),
      circles = votes.classList.contains('crowd');
    all.forEach((e, i) => {
      const r = e.getBoundingClientRect(),
        icon = e.querySelector('.face').getBoundingClientRect(),
        ring = parseFloat(getComputedStyle(e).borderTopWidth),
        n = i + 1 + ' of ' + all.length;
      if (!inside(r, box, -0.2)) problems.push('voter ' + n + ' is cut off');
      if (!inside(icon, r, ring)) problems.push('the icon of voter ' + n + ' touches its ring');
      if (circles && (Math.abs(r.width - r.height) > 0.1 || Math.abs(r.width - first.width) > 0.1))
        problems.push('voter ' + n + ' is ' + r.width.toFixed(1) + 'x' + r.height.toFixed(1));
      if (circles && Math.abs(icon.left + icon.right - r.left - r.right) > 0.4)
        problems.push('the icon of voter ' + n + ' isn’t in the middle');
    });
  });
  return problems;
}

// Space around what's drawn inside each pill, in pixels of a picture: [left, right, icon top, icon bottom, text top, text bottom].
async function gaps(tv, selector) {
  const boxes = await tv.evaluate(
      s =>
        [...document.querySelectorAll(s)].map(e => {
          const r = e.getBoundingClientRect(),
            f = e.querySelector('.face').getBoundingClientRect(),
            line = parseFloat(getComputedStyle(e).borderTopWidth);
          return {
            what: s + ' ' + e.textContent,
            x: r.left + line,
            y: r.top + line,
            w: r.width - 2 * line,
            h: r.height - 2 * line,
            split: f.right - r.left - line,
          };
        }),
      selector
    ),
    png = 'data:image/png;base64,' + (await tv.screenshot()).toString('base64');
  return tv.evaluate(
    async ([boxes, png]) => {
      const img = new Image();
      img.src = png;
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const x = cv.getContext('2d', { willReadFrequently: true }),
        k = img.width / innerWidth;
      x.drawImage(img, 0, 0);
      return boxes.map(b => {
        const X = Math.ceil(b.x * k),
          Y = Math.ceil(b.y * k),
          W = Math.floor(b.w * k) - 1,
          H = Math.floor(b.h * k) - 1,
          d = x.getImageData(X, Y, W, H).data,
          mid = 4 * (Math.floor(H / 2) * W + 3), // the pill's own color: just inside its left edge
          // Where there's something light drawn, between two columns.
          drawn = (from, to) => {
            const r = { l: 1e9, r: -1, t: 1e9, b: -1 };
            for (let j = 0; j < H; j++)
              for (let i = from; i < to; i++) {
                // The corners outside the round ends aren't part of the pill.
                const q = Math.min(i, W - 1 - i),
                  R = H / 2;
                if (q < R && Math.hypot(R - q, R - j) > R - 2) continue;
                const p = 4 * (j * W + i);
                if (d[p] + d[p + 1] + d[p + 2] - d[mid] - d[mid + 1] - d[mid + 2] < 150) continue;
                r.l = Math.min(r.l, i);
                r.r = Math.max(r.r, i);
                r.t = Math.min(r.t, j);
                r.b = Math.max(r.b, j);
              }
            return r;
          },
          split = Math.round(b.split * k),
          a = drawn(0, split),
          t = drawn(split, W);
        return {
          what: b.what,
          gaps: [a.l, W - 1 - t.r, a.t, H - 1 - a.b, t.t, H - 1 - t.b].map(v => +(v / k).toFixed(1)),
        };
      });
    },
    [boxes, png]
  );
}
const uneven = (list, by) =>
  list
    .filter(({ gaps: g }) => [0, 2, 4].some(i => !(Math.abs(g[i] - g[i + 1]) <= by)))
    .map(
      ({ what, gaps: g }) =>
        what + ': left ' + g[0] + ' right ' + g[1] + ', icon ' + g[2] + '/' + g[3] + ', text ' + g[4] + '/' + g[5]
    );

browserTest(
  async ({ browser, server }) => {
    const page = async ([width, height], deviceScaleFactor = 1) => {
      const tv = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage();
      tv.on('pageerror', e => problems.add(e.message));
      await tv.addInitScript(() => {
        window.WebSocket = function () {
          window.socket = this;
          this.send = this.close = () => {};
        };
        window.beeps = 0;
      });
      await tv.goto(server.url + '/tv');
      await tv.evaluate(() => {
        const was = tone;
        tone = function () {
          window.beeps++;
          return was.apply(null, arguments);
        };
      });
      const qr =
        'data:image/svg+xml;base64,' +
        Buffer.from(await QR.toString('http://192.168.100.200:8080/?c=WMWM', { type: 'svg', margin: 1 })).toString(
          'base64'
        );
      tv.feed = v =>
        tv.evaluate(v => window.socket.onmessage({ data: JSON.stringify({ t: 'view', ver: 1, now: Date.now(), v }) }), {
          ...v,
          qr,
        });
      return tv;
    };
    const problems = new Set(),
      add = (where, list) => list.forEach(p => problems.add(where + ' | ' + p));

    const cases = {
      'one player': { players: 1 },
      'nobody voted': {},
      'hearts 1, 5, 12': { players: 12, hearts: { 0: 12, 1: 5, 2: 1, 5: 12 } },
      'with numbers': { players: 12, hearts: { 0: 12, 1: 5, 2: 1, 5: 9 }, numbers: true },
      'five hearts each': { players: 5, hearts: Object.fromEntries(range(13).map(i => [i, 5])) },
      'all votes on one': { players: 12, hearts: { 5: 12 }, votes: { 5: 12 } },
      'a vote each': { players: 12, hearts: { 0: 5 }, votes: Object.fromEntries(range(12).map(i => [i, 1])) },
      '1, 2 and 4 votes': { players: 12, hearts: { 0: 5, 1: 1 }, votes: { 0: 2, 1: 1, 6: 4, random: 2 } },
      'too few players': { players: 1, off: [0, 3, 5], votes: { 1: 1 } },
      winner: { players: 12, hearts: { 5: 12 }, votes: { 5: 7, 12: 5 }, result: 5 },
      'longer words': { players: 12, wordy: true, hearts: { 0: 12 }, votes: { 0: 6, 5: 1 } },
    };
    for (const count of [20, 30])
      Object.assign(cases, {
        [count + ' games']: { count, players: 4, hearts: { 0: 5 } },
        [count + ' games, votes for the last ones']: {
          count,
          players: 12,
          votes: { [count - 1]: 3, [count - 2]: 1, 17: 2 },
        },
        [count + ' games, a vote each']: {
          count,
          players: 12,
          votes: Object.fromEntries(range(12).map(i => [count - 1 - i, 1])),
        },
        [count + ' games, the last one wins']: { count, players: 12, votes: { 0: 1 }, result: count - 1 },
        [count + ' games, longer words']: { count, players: 12, wordy: true, votes: { [count - 1]: 3 } },
      });
    const measured = async size => {
      const tv = await page(size);
      for (const [name, c] of Object.entries(cases)) {
        const v = view(c),
          where = size.join('x') + ' ' + name;
        await tv.feed(v);
        const r = await tv.evaluate(look),
          hidden = v.menu.length - r.shown.length;
        add(where, r.problems);
        add(where, await tv.evaluate(voters));
        for (const g of v.menu)
          if ((g.votes.length || g.id === 'random' || (v.result && v.result.id === g.id)) && !r.shown.includes(g.name))
            add(where, [g.name + ' has to be visible']);
        if (!c.count && !c.wordy && hidden) add(where, [hidden + ' of today’s games are left out']);
        if (hidden > 0 !== r.dots > 1) add(where, [r.dots + ' dots with ' + hidden + ' left out']);
        if (r.voters !== v.menu.reduce((n, g) => n + (g.off ? 0 : g.votes.length), 0))
          add(where, ['votes are missing']);
        if (size === SIZES[0] || c.wordy || name === '20 games')
          console.log(where, 'shows', r.shown.length, JSON.stringify(r.numbers));
        else if (name === 'nobody voted') console.log(where, JSON.stringify(r.numbers));
      }

      // Votes and hearts leave every card where it was, with one sound per change.
      await tv.feed(view({ players: 12 }));
      const before = await tv.evaluate(look);
      await tv.evaluate(() => (window.beeps = 0));
      const busy = { players: 12, hearts: { 0: 5, 3: 12 }, votes: { 0: 4, 3: 1, 9: 7 } };
      await tv.feed(view(busy));
      await tv.feed(view(busy));
      const after = await tv.evaluate(look);
      if (before.where !== after.where) add(size.join('x'), ['cards moved when people voted']);
      const beeps = await tv.evaluate(() => window.beeps);
      if (beeps !== 1) add(size.join('x'), [beeps + ' sounds for one change']);

      // The random spin only lights up games that can be seen.
      await tv.feed(view({ count: 30, players: 4, votes: { random: 4 }, result: 'random' }));
      let lit = 0;
      for (let i = 0; i < 24; i++) {
        await tv.waitForTimeout(100);
        const r = await tv.evaluate(look);
        add(size.join('x') + ' spin', r.problems);
        lit += await tv.evaluate(() => document.querySelectorAll('.card.lit').length);
      }
      if (lit < 15) add(size.join('x') + ' spin', ['nothing lit up']);
      const winner = await tv.evaluate(() => document.querySelector('.card.lit .name').textContent);
      if (winner !== LONG[1][0]) add(size.join('x') + ' spin', ['ended on ' + winner]);
      await tv.context().close();
    };

    // Too many games: the pages turn by themselves, and everything has its turn. What has votes or hearts stays, and nothing that stays moves.
    const turning = async size => {
      const tv = await page(size),
        where = size.join('x') + ' pages',
        places = () => tv.evaluate(() => [...document.querySelectorAll('.tiles .name')].map(e => e.textContent)),
        turn = () => tv.evaluate(() => turnPage()),
        c = { count: 31, players: 6, hearts: { 0: 2, 2: 6, 7: 1 } },
        v = view(c);
      v.hidden = '2 more: Farm. Mom, tap “More games”';
      v.menu.forEach((g, i) => (g.name = i === 31 ? g.name : 'Game ' + i));
      await tv.feed(v);
      let now = await places();
      const seen = new Set(now),
        first = now,
        { dots } = await tv.evaluate(look);
      for (let i = 1; i < dots; i++) {
        await turn();
        const next = await places(),
          r = await tv.evaluate(look);
        add(where, r.problems);
        if (next.length !== now.length) add(where, ['a page with ' + next.length + ' cards after ' + now.length]);
        next.forEach((g, k) => now.includes(g) && now[k] !== g && add(where, [g + ' moved']));
        for (const g of ['Game 0', 'Game 2', 'Game 7', 'Surprise me'])
          if (!next.includes(g)) add(where, [g + ' has to stay']);
        if (r.dots !== dots) add(where, [r.dots + ' dots after ' + dots]);
        next.forEach(g => seen.add(g));
        now = next;
      }
      if (seen.size !== 32) add(where, ['only ' + seen.size + ' of 32 were there']);
      await turn();
      if ((await places()).slice().sort().join() !== first.slice().sort().join())
        add(where, ['it doesn’t start again']);

      // A vote for one that isn't there brings it, in one place, and then nothing turns for a while.
      now = await places();
      const gone = v.menu.findIndex((g, i) => i < 31 && !now.includes(g.name));
      v.menu[gone].votes = v.chips.slice(0, 1);
      await tv.feed(v);
      const voted = await places();
      if (voted.filter((g, k) => g !== now[k]).join() !== 'Game ' + gone) add(where, ['a vote changed ' + voted]);
      const wait = await tv.evaluate(() => pages.due - Date.now());
      if (wait < 15000) add(where, ['it turns ' + wait + ' ms after a vote']);

      // By itself, and only the cards that change are new.
      v.menu[gone].votes = [];
      await tv.feed(v);
      await tv.evaluate(() => {
        [...document.querySelectorAll('.tiles .card')].forEach(e => (e.old = true));
        pages.due = Date.now() + 300;
        waitToTurn();
      });
      now = await places();
      await tv.waitForTimeout(700);
      const later = await places(),
        fresh = await tv.evaluate(() => [...document.querySelectorAll('.tiles .card')].map(e => !e.old));
      if (later.join() === now.join()) add(where, ['it doesn’t turn by itself']);
      later.forEach((g, k) => fresh[k] !== (g !== now[k]) && add(where, [g + ' was drawn again, or wasn’t']));
      // Not while the winner is shown, nor when something else is on
      await tv.feed({ ...v, result: { id: v.menu[3].id, random: false } });
      await tv.evaluate(() => (pages.due = 0));
      const last = await places();
      await tv.waitForTimeout(300);
      if ((await places()).join() !== last.join()) add(where, ['it turned with a winner']);
      await tv.feed(v);
      await tv.feed({ title: 'Scores' });
      if (await tv.evaluate(() => pages !== null)) add(where, ['it goes on after the menu']);
      await tv.context().close();
    };

    // Even space, for every icon. No letters or commas that hang below the line, so what's measured is what's centered.
    const even = async size => {
      const tv = await page(size, 2),
        by = 1 + size[0] / 1280, // pixels
        names = ['Mom', 'Zoe', 'HHH', 'Uncle Ed 2000', 'W'],
        check = async (selector, from) => {
          const list = await gaps(tv, selector);
          if (!list.length) add(selector, ['nothing to measure']);
          if (!from) console.log(size.join('x'), selector, JSON.stringify(list[0]));
          add(size.join('x') + ' uneven', uneven(list, selector === '.row' ? by * 3 : by));
        },
        people = from =>
          range(5).map(i => ({ name: names[i], color: '#3a4a8a', icon: ICONS[(from + i) % ICONS.length] }));
      for (let from = 0; from < ICONS.length; from += 5) {
        const v = view({ votes: {} });
        v.menu[4].votes = people(from).slice(0, 1);
        v.menu[5].votes = people(from).slice(1, 2);
        v.chips = people(from).map(p => ({ ...p, done: true }));
        await tv.feed(v);
        await check('.chip', from);
        await check('.v', from);
        await tv.feed({
          title: 'Scores',
          rows: people(from).map((p, i) => ({ ...p, score: 'H' })),
          chips: v.chips,
        });
        await check('.row', from);
        await check('.chip', from);
      }
      await tv.evaluate(p => {
        document.head.appendChild(document.createElement('style')).textContent = '.honk{animation:none!important}';
        honk(Object.assign({ id: 1, n: 1 }, p));
      }, people(3)[0]);
      await check('.honk');
      await tv.context().close();
    };
    // Who voted, with any number of them, also in a small window (a phone with a split screen), and after its size changes.
    const crowded = async () => {
      const tv = await page(SMALL[0], 2.625);
      for (let n = 1; n <= 20; n++) {
        await tv.feed(view({ players: 20, votes: { 1: n, 6: 20 - n } }));
        for (const [width, height] of [...SMALL, SIZES[1]]) {
          await tv.setViewportSize({ width, height });
          await tv.evaluate(() => fit()); // the page's own turn may come after ours
          add(width + 'x' + height + ' ' + n + ' votes', await tv.evaluate(voters));
        }
      }
      await tv.context().close();
    };
    await Promise.all([...SIZES.map(measured), ...SIZES.map(turning), ...SIZES.slice(0, 2).map(even), crowded()]);
    for (const [name, c] of [
      ['tv-menu', { players: 12, hearts: { 0: 5, 1: 12, 4: 1 }, votes: { 0: 2, 3: 5, 8: 1 } }],
      ['tv-menu-30', { count: 30, players: 5, hearts: { 0: 3, 2: 1 }, votes: { 1: 1, 25: 2 } }],
    ]) {
      const tv = await page(name === 'tv-menu' ? SIZES[0] : SIZES[1]);
      await tv.feed(view(c));
      await shot(tv, name);
    }
    assert(!problems.size, [...problems].slice(0, 60).join('\n'));
  },
  { secs: 100 }
);
