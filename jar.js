// The cookie jar: everybody secretly takes 1, 3 or 5. Then the jar hands them out, the smallest hands first, until there aren't enough
// for everybody who took as many: those get nothing, nor does anybody who took more. All of it is to be seen on a field, without reading.
module.exports = ({ rounds, arena, say, allDone, award, choices, picked, played, secretly, shuffle, who }) => {
  const TAKE = [1, 3, 5],
    LATE = 3, // the group of those who took none
    // Cookies for each person, from and to: twice hardly enough for 1 each, once for about 2, twice for 3 or even 5. With the same
    // every round, 3 would always be the best.
    JARS = [[1, 1.6], [1.2, 1.9], [1.8, 2.6], [3.2, 4], [3.8, 4.6]], // prettier-ignore
    GREEN = '#4be08a',
    FLY = 0.45, // seconds from the jar to somebody
    HOP = 0.35;

  // ---- pictures: what goes in a 100 x 100 svg. Dots are lines without a length, so that many cookies are only three paths.
  const dots = (at, w, color) =>
      `<path d="${at.map(([x, y]) => `M${x} ${y}h.01`).join('')}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`,
    cookies = (at, r) => {
      const chips = at.flatMap(([x, y]) => [[-0.4, -0.3], [0.35, -0.4], [0.05, 0.15], [-0.35, 0.45], [0.5, 0.35]].map(([a, b]) => [+(x + a * r).toFixed(1), +(y + b * r).toFixed(1)])); // prettier-ignore
      return dots(at, r * 2, '#6b3a12') + dots(at, r * 1.72, '#e0a055') + dots(chips, r * 0.36, '#4a2409');
    },
    cross = (x, y, r) => {
      const d = `<path d="M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}" fill="none" stroke-linecap="round" `;
      return d + `stroke="#fff" stroke-width="${r * 0.85}"/>` + d + `stroke="#e5132e" stroke-width="${r * 0.55}"/>`;
    },
    tick = (x, y, r) => {
      const d = `<path d="M${x - r} ${y}l${r * 0.7} ${r * 0.8}l${r * 1.3} ${-r * 1.6}" fill="none" stroke-linecap="round" stroke-linejoin="round" `;
      return d + `stroke="#fff" stroke-width="${r * 0.95}"/>` + d + `stroke="#12a150" stroke-width="${r * 0.6}"/>`;
    },
    // In the jar, from the bottom up
    SLOTS = [23, 41, 59, 77, 32, 50, 68].flatMap((x, i, all) => [0, 1, 2].map(k => [x, (i > 3 ? 72 : 83) - k * 22, k * all.length + i])).sort((a, b) => a[2] - b[2]), // prettier-ignore
    FULL = [0, 1, 2, 3, 4, 5, 6, 9, 13, 17, 21], // as many as these can be seen in it
    jarOf = n =>
      '<path d="M22 14h56v6c0 6 12 8 12 20v44q0 12-12 12H22q-12 0-12-12V40c0-12 12-14 12-20z" fill="#d9f1ff" fill-opacity=".5"/>' +
      (n ? cookies(SLOTS.slice(0, n), 9.5) : '') +
      '<path d="M22 14h56v6c0 6 12 8 12 20v44q0 12-12 12H22q-12 0-12-12V40c0-12 12-14 12-20z" fill="none" stroke="#fff" stroke-width="4"/>' +
      '<rect x="17" y="6" width="66" height="10" rx="5" fill="#ff7a59"/>',
    HAND = { 1: [[50, 50]], 3: [[29, 64], [71, 64], [50, 30]], 5: [[26, 28], [74, 28], [50, 50], [26, 72], [74, 72]] }, // prettier-ignore
    plate = n => '<rect x="4" y="4" width="92" height="92" rx="18" fill="#fff6e0" stroke="#6b3a12" stroke-width="4"/>' + cookies(HAND[n], n === 1 ? 26 : n === 3 ? 19 : 14); // prettier-ignore

  // Over a head (holds): the middle of the svg is just above the face, so what's in it stays in its upper half.
  const kinds = {
    cookie: { picture: 'cookie', r: 26 },
    sum: { svg: '<g/>', r: 46 },
    done: { svg: tick(50, 33, 14), r: 75 },
    asleep: { svg: '<path d="M36 28h26L36 52h26M68 12h16L68 27h16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', r: 60 }, // prettier-ignore
    no: { svg: cross(50, 50, 28), r: 62 },
    yes: { svg: tick(50, 50, 32), r: 40 },
  };
  for (const n of FULL) kinds['jar' + n] = { svg: jarOf(n), r: 150 };
  for (const n of TAKE) kinds['take' + n] = { svg: plate(n), r: 62 };
  // In two sizes: BIG when there's room. 0: nothing for you.
  const BIG = 1.2;
  for (const [name, r] of [['got', 75], ['big', 98]]) kinds[name + 0] = { svg: cookies([[50, 36]], 14) + cross(50, 36, 12), r }; // prettier-ignore
  for (const [name, r] of [
    ['got', 75],
    ['big', 98],
  ])
    for (let n = 1; n <= 5; n++) {
      const wide = n > 3 ? 19 : 25;
      kinds[name + n] = { svg: cookies(Array.from({ length: n }, (_, i) => [50 + (i - (n - 1) / 2) * wide, 37]), wide / 2), r }; // prettier-ignore
    }
  // How full it looks: exact when there are few, or else for its part of what was in it.
  const jarKind = ({ jar, left }) => {
    const n = left <= 6 ? left : 6 + ((left - 6) * 15) / Math.max(15, jar - 6);
    return 'jar' + FULL.filter(x => x <= Math.max(n, Math.min(left, 6))).pop();
  };

  // ---- who gets what, and the show of it: a list of what happens when, in seconds
  function handOut(c) {
    const { g } = c,
      of = {}, // person -> group
      plan = [];
    for (const { id } of field.people(c)) of[id] = id in g.took ? g.took[id] : LATE;
    const group = i => Object.keys(of).filter(id => of[id] === i),
      win = {};
    let left = g.jar,
      bad = -1,
      all = 0; // that fly
    TAKE.forEach((n, i) => {
      const k = group(i).length;
      if (!k || bad >= 0) return;
      if (k * n > left) {
        bad = i;
        all += left;
        return;
      }
      left -= k * n;
      all += k * n;
      for (const id of group(i)) win[id] = n;
    });
    const gap = Math.max(0.05, Math.min(0.2, (bad < 0 ? 1.8 : 2.2) / Math.max(1, all)));
    let t = 0.9; // until everybody is in their place
    const add = (what, more, secs) => {
      plan.push({ at: t, what, ...more });
      t += secs;
    };
    TAKE.forEach((n, i) => {
      const ids = group(i);
      if (!ids.length || (bad >= 0 && i > bad)) return;
      add('turn', { i, sum: ids.length * n }, 0.5);
      let has = i === bad ? left : ids.length * n;
      for (const id of ids) for (let k = 0; k < n && has > 0; k++, has--) add('fly', { id }, gap);
      t += FLY;
      if (i !== bad) return add('good', { i }, 0.35);
      add('empty', {}, 0.9); // not enough: the jar shakes...
      add('back', { i }, left ? 0.6 : 0.1); // ...so they go back in
      add('bad', { i }, 0);
    });
    add('end', { happy: bad < 0 }, bad < 0 ? 1.5 : 2.1);
    return { t0: g.t, jar: g.jar, left: g.jar, at: 0, plan, secs: t, of, win, bad, rest: left, want: bad < 0 ? 0 : TAKE[bad] * group(bad).length, more: bad >= 0 && TAKE.some((_, i) => i > bad && group(i).length) }; // prettier-ignore
  }
  const taken = (b, n) => {
    b.has = n;
    b.tag = n ? '+' + n * 100 : null;
  };
  // One moment of the plan
  function happen(c, { what, id, i, sum, happy }) {
    const { g } = c,
      { out } = g,
      people = field.people(c),
      sign = field.things(c).find(o => o.group === i);
    if (what === 'turn') {
      sign.size = 1.25;
      sign.sum = sum;
      field.sound(c, 'hop');
    } else if (what === 'fly') {
      out.left--;
      field.add(c, 'cookie', { x: 190, y: 330, to: id, fx: 190, fy: 330 });
    } else if (what === 'good') {
      sign.size = 1;
      sign.mark = 'yes';
      for (const b of people) if (out.of[b.id] === i) b.ring = GREEN;
      field.sound(c, 'ding');
    } else if (what === 'empty') {
      out.shake = g.t + 0.9;
      field.sound(c, 'sad');
    } else if (what === 'back') {
      for (const b of people) {
        if (out.of[b.id] !== i || !b.has) continue;
        for (let k = 0; k < b.has; k++) field.add(c, 'cookie', { x: b.x + k * 20, y: b.y - 60, to: '', fx: b.x + k * 20, fy: b.y - 60 }); // prettier-ignore
        taken(b, 0);
      }
      field.sound(c, 'slideDown');
    } else if (what === 'bad') {
      out.left = out.rest;
      for (const o of field.things(c)) if (o.group >= i && o.group < LATE) Object.assign(o, { size: 1, mark: 'no' });
      for (const b of people) if (out.of[b.id] >= i) nothing(c, b);
      field.sound(c, 'bonk');
    } else if (what === 'end') {
      for (const b of people) if (out.of[b.id] === LATE) nothing(c, b);
      if (happy) field.sound(c, 'hooray');
    }
  }
  const nothing = (c, b) => {
    b.has = 0;
    b.none = true;
    b.tag = 0;
    b.pale = c.g.t + 0.6;
  };

  // ---- where everybody is
  // Around the jar, or with many in columns next to it, so that nobody's name is on somebody else.
  const ring = (i, n) => {
    if (n > 6) return { x: [140, 1460, 420, 1180][Math.floor(i / 3)], y: 185 + (i % 3) * 285, size: 1.1 };
    const a = ((i + 0.5) / n) * 2 * Math.PI;
    return { x: 800 + Math.sin(a) * 570, y: 500 - Math.cos(a) * 270, size: 1.1 };
  };
  // A row for each group, or more than one when it's a big group; the smallest hands at the top.
  function rows(c, people) {
    const { out } = c.g,
      groups = TAKE.concat(0).map((_, i) => people.filter(b => (out.of[b.id] ?? LATE) === i)),
      count = per => groups.reduce((n, list) => n + Math.ceil(list.length / per), 0);
    const places = {},
      signs = [];
    // Just one who took none stands below the jar, so that the others can be bigger.
    if (groups[LATE].length === 1) {
      places[groups[LATE].pop().id] = { x: 225, y: 795, size: 0.9 };
      signs.push({ i: LATE, x: 95, y: 790 });
    }
    let per = 6;
    while (count(per) > 4) per++;
    const lines = count(per),
      high = Math.min(290, 900 / lines),
      long = Math.max(...groups.map(list => Math.min(per, list.length))),
      apart = Math.min(250, 900 / Math.max(1, long - 1)),
      size = high < 260 ? 0.8 : apart < 240 ? 1.05 : BIG;
    let y = 450 - (lines * high) / 2;
    groups.forEach((list, i) => {
      if (!list.length) return;
      const tall = Math.ceil(list.length / per) * high;
      signs.push({ i, x: 450, y: y + tall / 2 - 14 });
      list.forEach((b, k) => {
        places[b.id] = { x: 640 + (k % per) * apart, y: y + (Math.floor(k / per) + 0.63) * high, size }; // prettier-ignore
      });
      y += tall;
    });
    return { places, signs };
  }

  const field = arena({
    back: '#2a6078',
    kinds,
    place: (c, p, i, n) => ring(i, n),
    step(c, dt) {
      const { g } = c,
        { out } = g,
        people = field.people(c),
        near = 1 - Math.exp(-7 * dt),
        [jar] = field.things(c).filter(o => o.jar);
      let places = {};
      if (out) {
        const r = rows(c, people);
        places = r.places;
        for (const s of r.signs) {
          let o = field.things(c).find(x => x.group === s.i);
          if (!o) o = field.add(c, s.i === LATE ? 'asleep' : 'take' + TAKE[s.i], { x: s.x, y: s.y, group: s.i });
          Object.assign(o, { x: s.x, y: s.y });
          // What belongs to a sign: how many they want together, and how that went
          for (const [name, kind, dx, dy] of [
            ['sum', 'sum', 0, 100],
            ['mark', o.mark, o.mark === 'yes' ? 52 : 0, o.mark === 'yes' ? -46 : 0],
          ]) {
            // prettier-ignore
            if (o[name] == null) continue;
            const x = field.things(c).find(x => x.part === name + s.i) || field.add(c, kind, { x: 0, y: 0, part: name + s.i }); // prettier-ignore
            Object.assign(x, { x: s.x + dx, y: s.y + dy }, name === 'sum' && { word: '= ' + o.sum });
          }
        }
        for (const o of field.things(c)) if (o.group != null && !r.signs.some(s => s.i === o.group)) o.gone = true; // they left
        while (out.at < out.plan.length && g.t - out.t0 >= out.plan[out.at].at) {
          const now = out.plan[out.at++];
          // Everybody of a group may have left before it was their turn.
          if (now.i == null || field.things(c).some(o => o.group === now.i)) happen(c, now);
        }
      }
      people.forEach((b, i) => {
        const at = places[b.id] || ring(i, people.length);
        b.bx = (b.bx ?? b.x) + (at.x - (b.bx ?? b.x)) * near;
        b.by = (b.by ?? b.y) + (at.y - (b.by ?? b.y)) * near;
        b.size = b.size + (at.size - b.size) * near || at.size;
        // A hop, or a wiggle where there's no room above
        const jump = g.t - b.hop < HOP ? (g.t - b.hop) / HOP : 0;
        b.x = b.bx + (out ? Math.sin(jump * 4 * Math.PI) * 12 : 0);
        b.y = b.by - (out ? 0 : Math.sin(jump * Math.PI) * 26);
        b.faint = b.pale > g.t;
        if (!out && b.id in g.took) Object.assign(b, { holds: 'done', ring: GREEN });
        if (!out) return;
        if (b.holds === 'done') b.ring = null;
        b.holds = b.has || b.none ? (at.size === BIG ? 'big' : 'got') + (b.has || 0) : null;
      });
      // Cookies on their way, in a bow
      for (const o of field.things(c, 'cookie')) {
        const b = o.to && g.b[o.to],
          sign = field.things(c).find(x => x.group === (out.of[o.to] ?? 0)),
          to = !o.to ? { x: 190, y: 330 } : b ? { x: b.x, y: b.y - 70 } : sign || o,
          k = Math.min(1, (g.t - o.born) / FLY);
        o.x = o.fx + (to.x - o.fx) * k;
        o.y = o.fy + (to.y - o.fy) * k - Math.sin(k * Math.PI) * 110;
        if (k < 1) continue;
        o.gone = true;
        if (!o.to) out.left++;
        else if (b) {
          taken(b, (b.has || 0) + 1);
          b.hop = g.t;
          if (!(g.t - out.popped < 0.09)) {
            field.sound(c, 'pop');
            out.popped = g.t;
          }
        }
      }
      const at = out ? { x: 190, y: 450 } : { x: 800, y: 420 };
      jar.home = jar.home + (at.x - jar.home) * near;
      jar.x = jar.home + (out && out.shake > g.t ? Math.sin(g.t * 45) * 16 : 0);
      jar.y += (at.y - jar.y) * near;
      jar.kind = jarKind(out || { jar: g.jar, left: g.jar });
      jar.word = out ? out.left : g.jar;
    },
  });

  const done = c => p => p.id in c.g.took,
    // What the phone says about the result: only when the TV has shown it
    news = (c, p) => {
      const { out, b } = c.g,
        me = b && b[p.id];
      if (!(p.id in c.g.took)) return say('You took none');
      if (me && me.none) return say('Not enough! Nothing for you');
      if (me && out && me.ring && out.win[p.id]) return '+' + out.win[p.id] * 100;
      return say('Shh! You took {n}', { n: TAKE[c.g.took[p.id]] });
    };
  return {
    ...rounds({
      total: JARS.length,
      ready: 0,
      secs: 20,
      show: 6,
      begin(c) {
        const { g } = c;
        g.jars = g.jars || shuffle(JARS);
        const [min, max] = g.jars[g.n - 1];
        g.took = {};
        g.out = null;
        g.jar = Math.max(2, Math.round(c.here.length * (min + Math.random() * (max - min))));
        field.begin(c);
        field.add(c, jarKind({ jar: g.jar, left: g.jar }), { x: 800, y: 420, jar: true, home: 800, word: g.jar });
      },
      during(c) {
        // The clock is only for choosing.
        if (c.g.step && !c.g.noClock) secretly(c, 'play', c.g.secs - played(c));
      },
      over: c => (c.g.step ? c.g.t - c.g.out.t0 > c.g.out.secs : allDone(c, done(c), { grace: 8 })),
      then(c) {
        if (c.g.step) return 0;
        const out = handOut(c);
        c.g.out = out;
        return out.plan.some(x => x.what === 'turn') ? out.secs + 2 : 0; // it ends by itself, in over()
      },
      end(c) {
        const { win } = c.g.out;
        for (const id of Object.keys(win)) if (c.byId(id)) award(c, c.g.gain, id, win[id] * 100);
      },
      tv: field.tv,
      title(c) {
        const { bad, rest, want, win } = c.g.out;
        if (bad >= 0 && !rest) return say('The jar was empty: nothing for the {n}s', { n: TAKE[bad] });
        if (bad >= 0) return say('{left} left, but the {n}s wanted {want}: nothing for them', { left: rest, n: TAKE[bad], want }); // prettier-ignore
        return Object.keys(win).length ? say('Enough for everybody!') : say('Nobody took a cookie');
      },
      after: c => (c.g.out.more ? { lines: [say('Whoever took more gets nothing too')] } : {}),
      phone: (c, p) =>
        c.g.step || p.id in c.g.took
          ? { title: news(c, p), tap: { ...who(p), picture: 'cookie' } }
          : {
              title: say('How many do you take?'),
              options: choices(
                c,
                TAKE.map(n => '🍪'.repeat(n) + ' ' + n)
              ),
            },
    }),
    ...field.parts,
    action(c, p, a) {
      const i = c.g.step ? -1 : picked(c, a, TAKE);
      if (i >= 0 && !(p.id in c.g.took)) c.g.took[p.id] = i;
    },
    // Only for fun: your face hops or wiggles.
    input(c, p, m) {
      const b = c.g.b && c.g.b[p.id];
      if (m.tap && b && !(c.g.t - b.hop < HOP)) b.hop = c.g.t;
    },
    name: 'Cookie Jar',
    min: 2,
    color: '#b45309',
    icon: '<path d="M14 8h20M16 8v4c0 3-6 4-6 10v14q0 5 5 5h18q5 0 5-5V22c0-6-6-7-6-10V8"/><circle cx="19" cy="33" r="4"/><circle cx="29" cy="33" r="4"/><circle cx="24" cy="25" r="4"/>',
    blurb: say('Take a few, but don’t be greedy'),
    legend: [
      { svg: jarOf(4), word: 4 },
      { svg: plate(1) + tick(76, 74, 18), word: '+100' },
      { svg: plate(3) + tick(76, 74, 18), word: '+300' },
      { svg: plate(5) + cross(76, 74, 16), word: '0' },
    ],
    thumb: 'pick',
    rules: [
      { text: say('Secretly take 1, 3 or 5 cookies.'), pic: 'secret' },
      { text: say('The smallest hands get theirs first.'), pic: 'cookie' },
      { text: say('Not enough for your whole group? Nothing for you, or for anybody who took more!'), pic: 'oops' },
    ],
    scoring: [{ n: '+100', what: say('each cookie you get') }],
    look: { page: ['#8a5a34', '#4a2b17'], pattern: 'dots', accent: '#ffd23f', field: 'wide', players: 'hidden', phone: '#3d2314' }, // prettier-ignore
  };
};
