// Halo-Halo Hayop: the folded paper game. Everybody draws a head, folds it away and passes it on; somebody else draws the body, a third one the
// legs, and nobody sees what's above the fold. Then the papers are opened, one by one, and out come animals that nobody thought of. Everybody
// runs to their favorite, and all of them get mixed up once more: any head fits on any body, as the two lines over a fold are always in the same
// place. Halo-halo is Tagalog for "mix-mix", and a dessert.
// What's on the TV is worked out from the time only (scene() below), so a pause or a restart changes nothing.
module.exports = ({ rounds, arena, say, allDone, award, drawing, asking, choices, picked, who, played, secretly, shuffle }) => {
  // ---- three languages. The ## is never shown.
  const TEXTS = {
    'Everybody draws a head': ['Mag-drawing kayo ng ulo', '每个人画一个头'],
    'Now a body. No peeking!': ['Katawan naman. Walang silipan!', '现在画身体，不许偷看！'],
    'And now the legs!': ['Mga paa naman!', '最后画腿！'],
    'Fold it, and pass it on!': ['Itupi, tapos ipasa!', '折起来，传给下一个人！'],
    'What came out?': ['Ano kaya ang lumabas?', '会是什么怪东西？'],
    'Run to your favorite!': ['Takbo sa paborito mo!', '快跑到你最喜欢的那只！'],
    'One more time, all mixed up!': ['Isa pa, paghaluin lahat!', '再来一次，全部混在一起！'],
    'And everybody’s favorite is…': ['At ang paborito ng lahat ay…', '大家最喜欢的是……'],
    '{pet} Draw a head': ['{pet} Mag-drawing ng ulo', '{pet} 画一个头'],
    '{pet} Draw a body': ['{pet} Mag-drawing ng katawan', '{pet} 画身体'],
    '{pet} Draw the legs': ['{pet} Mag-drawing ng paa', '{pet} 画腿'],
    'Or anything! The neck ends at the two lines.': ['O kahit ano! Hanggang sa dalawang guhit ang leeg.', '画别的也行！脖子连到两条线。'],
    'From the two lines down to the two lines': ['Mula sa 2 guhit sa taas hanggang sa 2 sa baba', '从上面两条线画到下面两条线'],
    'They hang on the two lines': ['Nakakabit sa dalawang guhit', '从两条线往下画'],
    'Folded away!': ['Naitupi na!', '折好了！'],
    'Shh! Tap to hop while you wait': ['Shh! I-tap para tumalon habang naghihintay', '嘘！等的时候点一下，你会跳起来'],
    'You drew the head!': ['Ikaw ang nag-drawing ng ulo!', '头是你画的！'],
    'You drew the body!': ['Ikaw ang nag-drawing ng katawan!', '身体是你画的！'],
    'You drew the legs!': ['Ikaw ang nag-drawing ng mga paa!', '腿是你画的！'],
    'Run to the one you like': ['Takbo sa gusto mo', '跑到你喜欢的那只下面'],
    '{name} is the favorite!': ['Si {name} ang paborito!', '{name}最受欢迎！'],
    '{names}: all favorites!': ['{names}: lahat paborito!', '{names}，都最受欢迎！'],
    'Nobody could choose!': ['Walang makapili!', '谁都选不出来！'],
    'Which part do you love most?': ['Aling parte ang pinakagusto mo?', '你最喜欢哪一部分？'],
    'The most loved part!': ['Ang pinakagustong parte!', '最受喜爱的部分！'],
    '🙂 The head': ['🙂 Ang ulo', '🙂 头'],
    '👕 The body': ['👕 Ang katawan', '👕 身体'],
    '👟 The legs': ['👟 Ang mga paa', '👟 腿'],
    'Three people draw one animal, without looking': ['Tatlong tao, isang hayop, walang silipan', '三个人画一只动物，不许偷看'],
    'Draw a head, and fold it away. Nobody may see it!': ['Mag-drawing ka ng ulo, tapos itupi. Bawal ipakita!', '画一个头，然后折起来。不能让人看见！'],
    'Pass it on: somebody else draws the body, and another one the legs.': ['Ipasa: iba ang magdo-drawing ng katawan, iba rin sa mga paa.', '传下去：换个人画身体，再换个人画腿。'],
    'Open the papers, and meet the new animals!': ['Buksan ang mga papel, at kilalanin ang mga bagong hayop!', '打开纸，认识一下新动物！'],
    'Run to your favorite. All three who drew it get points.': ['Takbo sa paborito mo. May points ang tatlong nag-drawing.', '跑到你最喜欢的那只。画它的三个人都得分。'],
    'each fan of it': ['bawat fan nito', '每个喜欢它的人'],
    'the favorite': ['ang paborito', '最受欢迎'],
  }; // prettier-ignore
  for (const [en, [tl, zh]] of Object.entries(TEXTS)) {
    say.words.tl.ui[en + '##halo'] = tl;
    say.words.zh.ui[en + '##halo'] = zh;
  }
  const t = (en, values) => {
    if (!TEXTS[en]) throw Error('no such text: ' + en);
    return say(en + '##halo', values);
  };

  // ---- animals: an idea for whoever draws, and a piece of the name. Kala(baw) + manok + (pugi)ta
  const PETS = [
    [['🐃', 'Kala'], ['🐘', 'Ele'], ['🐱', 'Pusa'], ['🐸', 'Pala'], ['🐵', 'Unggo'], ['🐷', 'Babo'], ['🐰', 'Kune'], ['🦁', 'Leo'], ['🐊', 'Buwa'], ['🐴', 'Kaba'], ['🐭', 'Daga'], ['🐔', 'Mano'], ['🐶', 'Aso'], ['🐟', 'Isda']],
    [['🐔', 'mano'], ['🐢', 'pago'], ['🐟', 'isda'], ['🐷', 'babo'], ['🐝', 'buyo'], ['🐯', 'tigi'], ['🐧', 'pengu'], ['🐘', 'lepa'], ['🐍', 'aha'], ['🐱', 'musa'], ['🐸', 'lala'], ['🐻', 'oso'], ['🐴', 'kaba']],
    [['🐙', 'gita'], ['🐔', 'manok'], ['🐸', 'laka'], ['🐵', 'nggoy'], ['🐱', 'pus'], ['🐘', 'pante'], ['🦀', 'mango'], ['🐰', 'neho'], ['🐢', 'gong'], ['🐴', 'bayo'], ['🐷', 'boy'], ['🐧', 'guin'], ['🐃', 'baw']],
  ]; // prettier-ignore
  const petOf = (paper, k) => PETS[k][paper.pet[k]],
    nameOf = (paper, upto = 3) =>
      [0, 1, 2]
        .slice(0, upto)
        .map(k => petOf(paper, k)[1])
        .join('');

  // ---- drawings: lists of strokes { c, p } on 0-1000, one square for each part. NECK and HIP are where they go over the fold.
  const PEN = ['#1b1b2f', '#e6194b', '#2f7fff', '#14a44d', '#f7b500', '#8b5a2b'],
    NECK = [440, 560],
    HIP = [400, 600],
    TOP = [null, NECK, HIP], // what sticks over the fold at the top of a head, a body, legs
    END = [NECK, HIP, null],
    STUB = 55;
  const stubs = k => [
      ...(TOP[k] || []).map(x => ({ c: 0, p: [x, 0, x, STUB] })),
      ...(END[k] || []).map(x => ({ c: 0, p: [x, 1000 - STUB, x, 1000] })),
    ],
    round = (cx, cy, rx, ry, from = 0, to = 6.3) => {
      const p = [];
      for (let a = from; a <= to + 0.01; a += (to - from) / 18) p.push(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry)); // prettier-ignore
      return p;
    },
    line = (c, ...p) => ({ c, p });
  // For a part that nobody drew: a potato, a barrel, a chicken's legs
  const OURS = [
    [line(5, ...round(500, 520, 270, 330)), line(0, ...round(400, 440, 34, 44)), line(0, ...round(610, 430, 50, 60)), line(0, 405, 445, 410, 450), line(0, 600, 445, 606, 450), line(1, ...round(500, 610, 120, 90, 0.2, 2.9)), line(3, 480, 190, 440, 60), line(3, 510, 190, 530, 40), line(3, 540, 200, 620, 80)],
    [line(2, 440, 60, 300, 160, 220, 400, 230, 640, 320, 860, 400, 945), line(2, 560, 60, 700, 160, 780, 400, 770, 640, 680, 860, 600, 945), line(4, 235, 380, 765, 380), line(4, 235, 620, 765, 620), line(1, ...round(500, 270, 24, 24)), line(1, ...round(500, 500, 24, 24)), line(0, 250, 300, 90, 420, 60, 330), line(0, 750, 300, 910, 200, 960, 280)],
    [line(5, 400, 50, 380, 420, 400, 860), line(5, 400, 860, 250, 930), line(5, 400, 860, 380, 960), line(5, 400, 860, 500, 930), line(5, 600, 50, 640, 420, 620, 860), line(5, 620, 860, 520, 950), line(5, 620, 860, 650, 960), line(5, 620, 860, 760, 920)],
  ]; // prettier-ignore

  // The ink closest to where a line goes over the fold: along x if there is any, or else wherever it is
  function reach(list, x, y) {
    let best = null;
    for (const s of list)
      for (let i = 0; i < s.p.length; i += 2) {
        const [ax, ay] = [s.p[i], s.p[i + 1]],
          [bx, by] = i + 3 < s.p.length ? [s.p[i + 2], s.p[i + 3]] : [ax, ay],
          n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 25));
        for (let k = 0; k < n; k++) {
          const X = ax + ((bx - ax) * k) / n,
            Y = ay + ((by - ay) * k) / n,
            far = Math.abs(Y - y) + Math.max(0, Math.abs(X - x) - 30) * 1.6;
          if (!best || far < best.far) best = { far, x: Math.round(X), y: Math.round(Y), c: s.c };
        }
      }
    return best;
  }
  // So that the parts always meet: every line over a fold grows until it touches what was drawn. A head that floats gets a long neck.
  function joined(list, k) {
    const out = [];
    for (const [xs, y, way] of [
      [TOP[k], 0, 1],
      [END[k], 1000, -1],
    ]) {
      if (!xs) continue;
      for (const x of xs) {
        const to = reach(list, x, y),
          p = [x, y, x, y + way * STUB];
        if (Math.abs(to.y - y) > STUB || Math.abs(to.x - x) > 12) {
          const mid = (to.y + y + way * STUB) / 2;
          if (Math.abs(to.y - y) > STUB) p.push(Math.round(x + (to.x - x) * 0.15), Math.round(mid));
          p.push(to.x, to.y);
        }
        out.push({ c: to.c, p });
      }
    }
    return [...out, ...list];
  }

  // As an svg: with a white edge, as if it was cut out. What goes all the way round is white inside.
  const from = (p, far) => {
      let d = `M${p[0]} ${p[1]}`,
        [x, y] = p;
      for (let i = 2; i < p.length; i += 2) {
        if (i < p.length - 2 && Math.hypot(p[i] - x, p[i + 1] - y) < far) continue;
        d += `l${p[i] - x} ${p[i + 1] - y}`;
        [x, y] = [p[i], p[i + 1]];
      }
      return d + (p.length < 4 ? 'h1' : '');
    },
    closed = p => {
      if (p.length < 12) return false;
      const xs = p.filter((_, i) => !(i % 2)),
        ys = p.filter((_, i) => i % 2),
        size = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      return Math.hypot(p[0] - p.at(-2), p[1] - p.at(-1)) < size * 0.35;
    };
  function art(list, k) {
    let ink = '',
      open = '',
      full = '',
      last = null;
    for (const s of list) {
      if (closed(s.p)) full += `<path d="${from(s.p, 25)}" fill="#fff"/>`;
      else open += from(s.p, 25);
      if (s.c !== last) ink += (ink && '"/>') + `<path stroke="${PEN[s.c]}" d="`;
      ink += from(s.p, 7);
      last = s.c;
    }
    const between = [TOP[k] && [TOP[k], 0], END[k] && [END[k], 945]].filter(Boolean).map(([[a, b], y]) => `<path stroke="none" fill="#fff" d="M${a} ${y}H${b}v55H${a}z"/>`).join(''); // prettier-ignore
    return (
      '<g transform="scale(.1)" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      `<g stroke="#fff" stroke-width="80">${between}<path d="${open || 'M0 0'}"/>${full}</g><g stroke-width="30">${ink}"/></g></g>`
    );
  }

  // ---- pictures of the table
  const DARK = '#3b2417',
    path = (d, fill = 'none', w = 1, color = DARK) =>
      `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
    // A sheet with this many of its three parts left to see, and the rest folded behind it. The two lines stick over the fold.
    sheet = (left, mark) => {
      const h = left * 30,
        top = 5;
      let s = `<path d="M29 ${top + 2}h46v${h}H29z" fill="#3b2417" fill-opacity=".25"/>` + path(`M27 ${top}h46v${h}H27z`, '#fffdf4', 1.4); // prettier-ignore
      for (let i = 1; i < left; i++) s += `<path d="M28 ${top + i * 30}h44" stroke="#b9c7d6" stroke-width="1" stroke-dasharray="3 2.4"/>`; // prettier-ignore
      if (left < 3) s += path(`M27 ${top}h46v4H27z`, '#e8dfc4', 1.4) + path(left === 2 ? 'M47 9v5M53 9v5' : 'M45 9v5M55 9v5', 'none', 1.8); // prettier-ignore
      // Scribbles: how far they are, but not what it is
      const MARKS = ['M36 17q4-7 8 0t8 0', 'M36 23q5-6 10 0t10 0t8-1', 'M35 29q5-6 9 0t10 0t9 0M56 15q4-5 8 0'];
      if (mark) s += path(MARKS.slice(0, mark).join(''), 'none', 1.8, '#8d93b8');
      return s;
    },
    pencil =
      path('M50 50l3-11l31-31l8 8l-31 31z', '#f7b500', 1.6) + path('M50 50l3-11l8 8z', '#f3d9b1', 1.6) + path('M50 50l1-4l3 3z', DARK, 1) + path('M79 13l8 8', 'none', 1.6) + path('M84 8l4-4q4-1 7 3t2 5l-5 4z', '#ff8fa8', 1.6), // prettier-ignore
    tick = `<path d="M30 52l13 14l27-32" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 52l13 14l27-32" fill="none" stroke="#12a150" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    // What to draw now, for those who can't read
    plan = k => {
      const on = i => (i === k ? '#ffe873' : '#fffdf4'),
        ink = i => (i === k ? DARK : '#c3b89f');
      return (
        [0, 1, 2].map(i => `<path d="M27 ${4 + i * 31}h46v30H27z" fill="${on(i)}" stroke="${DARK}" stroke-width="1.4"/>`).join('') +
        path('M50 9a10 10 0 1 0 .1 0M46 17v1M54 17v1M46 22q4 4 8 0', 'none', 2, ink(0)) +
        path('M50 37q-11 2-9 14t9 11t9-11t-9-14M41 46l-8-5M59 46l8-5', 'none', 2, ink(1)) +
        path('M45 67v20l-7 3M55 67v20l7 3', 'none', 2, ink(2))
      ); // prettier-ignore
    },
    // One part of the paper, as wide as a drawing
    panel = '<path d="M1.5 0h97v100h-97z" fill="#fffdf4"/><path d="M1.5 0v100M98.5 0v100" stroke="#b7a98a" stroke-width="1"/><path d="M2 99.5h96" stroke="#d8cdb2" stroke-width="1"/><path d="M2 0h96v3H2z" fill="#3b2417" fill-opacity=".07"/>',
    // The outside of the folded paper, and how it's lifted: h is how much of it is still there
    cover = h =>
      `<g transform="scale(1 ${h})"><path d="M1.5 0h97v100h-97z" fill="${h < 1 ? '#e8dfc4' : '#f6efd9'}" stroke="#8a7a58" stroke-width="1.5"/>` +
      '<path d="M37 38q0-15 14-15t14 13q0 10-14 16v9" fill="none" stroke="#e6194b" stroke-width="7" stroke-linecap="round"/><path d="M51 76v.1" stroke="#e6194b" stroke-width="9" stroke-linecap="round"/></g>',
    crown = '<path d="M10 78L6 34l22 18L50 18l22 34l22-18l-4 44z" fill="#ffd23f" stroke="#fff" stroke-width="12" stroke-linejoin="round"/><path d="M10 78L6 34l22 18L50 18l22 34l22-18l-4 44z" fill="#ffd23f" stroke="#3b2417" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="62" r="6" fill="#e6194b"/><circle cx="28" cy="66" r="4" fill="#2f7fff"/><circle cx="72" cy="66" r="4" fill="#14a44d"/>', // prettier-ignore
    heart = '<path d="M50 84C10 56 14 22 34 20q12-1 16 12q4-13 16-12c20 2 24 36-16 64z" fill="#e6194b" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>', // prettier-ignore
    glass =
      path('M20 40h50l-7 52q-18 6-36 0z', '#fff6fb', 1.6) + path('M23 60h44l-1.6 12H24.6z', '#b06ad9', 0.6) + path('M24.6 72h41l-1.2 10H26z', '#6fcf6a', 0.6) + path('M26 82h38.4l-1.3 9q-18 6-36 0z', '#e6543f', 0.6) + // prettier-ignore
      path('M18 40q2-15 14-15q6-10 18-7q14 0 14 11q10 2 8 11z', '#eaf6ff', 1.6) + path('M32 28q1-10 11-10t11 9q-11 5-22 1z', '#9d5cd0', 1.4) + path('M60 26l14-22', 'none', 3, '#d23b5e') + path('M46 16a3.6 3.6 0 1 0 .1 0', '#e6194b', 1.2); // prettier-ignore
  // A scene is as wide as the field and as high as it's wide: what's seen is from 21.9 to 78.1.
  const wood =
      '<path d="M0 0h100v100H0z" fill="#d6a067"/><path d="M0 22h100v11H0zM0 45h100v11H0zM0 68h100v11H0z" fill="#cf965b"/>' +
      '<path d="M0 33.2h100M0 45h100M0 56.2h100M0 68h100M30 22v11M72 33v12M18 45v11M60 56v12M36 68v10" stroke="#b67c43" stroke-width=".25"/>' +
      '<path d="M8 27q6-1.5 12 0t12 0M50 39q6 1.5 12 0M70 62q6-1.500 13 0M40 50q5 1 9 0" stroke="#bd8449" stroke-width=".2" fill="none"/>' +
      `<g transform="translate(83.500 57.500) scale(.18)">${glass}</g>`,
    zig = (x0, x1, y, h, step) => {
      let d = `M${x0} ${y + h}`;
      for (let x = x0, i = 0; x < x1; x += step, i++) d += `L${(x + step).toFixed(1)} ${(i % 2 ? y + h : y + Math.sin(i * 1.7) * 0.5).toFixed(1)}`; // prettier-ignore
      return d;
    },
    meadow =
      '<path d="M0 0h100v100H0z" fill="#fdf8ea"/><path d="' + Array.from({ length: 13 }, (_, i) => `M0 ${23.5 + i * 3.1}h100`).join('') + '" stroke="#d3e2ee" stroke-width=".15"/>' + // prettier-ignore
      '<path d="M4.500 0v100" stroke="#f3b6bd" stroke-width=".2"/>' +
      '<path d="M0 63.500Q25 61 50 62.800T100 62v20H0z" fill="#c9e8a4"/>' +
      `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${zig(-1, 101, 62.5, 4.5, 0.9)}" stroke="#8ccb5e" stroke-width=".6"/><path d="${zig(-1, 101, 68, 5, 1.3)}" stroke="#a4d977" stroke-width=".5"/><path d="${zig(-1, 101, 73, 6, 1.1)}" stroke="#8ccb5e" stroke-width=".5"/>` + // prettier-ignore
      '<path d="M90.500 28.500a3.200 3.200 0 1 0 .1 0M89 30l3 3M88.500 31.500l2.800 2.800M91 29.500l2 2" stroke="#f9cf4a" stroke-width=".7"/><path d="M90.500 26v-1.500M95.500 31.700h1.800M85.500 31.700h-1.800M94 28l1.200-1.200M87 28l-1.200-1.200M94 35.200l1.200 1.200M87 35.200l-1.200 1.200" stroke="#f9cf4a" stroke-width=".6"/>' + // prettier-ignore
      '<path d="M70 31q-3 0-2.500-2.300t3-1.700q1-2.500 3.500-1.500t2.500 2.500q2.500 0 2 1.800t-3 1.200z" stroke="#a9c8de" stroke-width=".4"/></g>'; // prettier-ignore

  // ---- everything that can be on the field, always in the same order. PART: how wide a drawing is at 100%
  const PART = 290,
    WIDE = 2.3, // a picture is this many times its r
    MOST = 12, // papers
    r = PART / WIDE,
    LEFT = [3, 2, 1],
    kinds = {
      wood: { svg: wood, r: 1600 / WIDE },
      meadow: { svg: meadow, r: 1600 / WIDE },
      pencil: { svg: pencil, r: 70 },
      tick: { svg: tick, r: 46 },
      panel: { svg: panel, r },
      cover0: { svg: cover(1), r },
      cover1: { svg: cover(0.66), r },
      cover2: { svg: cover(0.3), r },
      crown: { svg: crown, r: 62 },
      heart: { svg: heart, r: 30 },
      name1: { svg: '<g/>', r: 90 }, // only to write on: the letters go by r
      name2: { svg: '<g/>', r: 72 },
      name3: { svg: '<g/>', r: 60 },
      small1: { svg: '<g/>', r: 46 },
      small2: { svg: '<g/>', r: 37 },
      small3: { svg: '<g/>', r: 30 },
      shout: { svg: '<g/>', r: 125 },
    };
  for (const k of [0, 1, 2]) kinds['plan' + k] = { svg: plan(k), r: 125 };
  for (const left of LEFT) for (let m = 0; m < 4; m++) kinds['sheet' + left + m] = { svg: sheet(left, m), r: 100 };
  for (let i = 0; i < MOST; i++) for (let k = 0; k < 3; k++) kinds['art' + i + '_' + k] = { svg: '<g/>', r };
  const NUMBER = Object.fromEntries(Object.keys(kinds).map((name, i) => [name, i]));
  const row = (id, kind, x, y, { size = 100, flip = 0, faint = 0, word } = {}) => {
      if (!(kind in NUMBER)) throw Error('no such kind: ' + kind);
      return [id, Math.round(x), Math.round(y), NUMBER[kind], flip ? 1 : 0, Math.round(size), faint ? 1 : 0, ...(word == null ? [] : [String(word)])]; // prettier-ignore
    },
    face = (id, x, y, { ring = 0, size = 100, tag = '' } = {}) => [id, Math.round(x), Math.round(y), ring, 0, Math.round(size), -1, tag]; // prettier-ignore

  // ---- the steps: three times drawing with a pass in between, then one for each paper, the run, the crown,
  // what they love most about the favorite, and all mixed up as an encore
  const DRAW = [45, 40, 40],
    PASS = 2.8,
    RUN = 14,
    LATER = 14, // seconds that have to be left for somebody who jumps in
    PAY = { part: 100, fan: 100, best: 200, love: 50, crown: 100 };
  const what = g => {
    const s = g.step,
      n = g.papers.length;
    if (s < 5) return s % 2 ? { pass: true, k: (s + 1) / 2 } : { draw: true, k: s / 2 };
    if (s < 5 + n) return { open: true, i: s - 5 };
    return { [[ 'run', 'star', 'love', 'prize', 'mix' ][s - 5 - n]]: true };
  };
  const now = g => g.t - g.t0; // seconds since this step began
  // When everything happens with one paper. Quicker when there are many.
  const OPEN = { drop: 0.55, head: 1.2, body: 2.9, legs: 4.6, all: 6.2, walk: 8.6, end: 9.6 },
    pace = g => (g.papers.length > 8 ? 1.3 : g.papers.length > 6 ? 1.12 : 1),
    first = g => (what(g).i === 0 ? 1.3 : 0), // the papers come together first
    clock = g => (now(g) - first(g)) * pace(g);
  const STAR = { crown: 1.2, makers: 2, end: 6, asks: 3.6 },
    MIX = { swaps: [1.1, 2.3, 3.5], back: 4.7, end: 6.6 },
    FLY = 0.75,
    LOVE = 7,
    PRIZE = 4;

  // ---- who draws on what
  const fresh = g => {
    const free = PETS.map((list, k) => shuffle(list.map((_, i) => i).filter(i => !g.papers.some(p => p.pet[k] === i)))),
      pick = (k, not) => free[k].find(i => !not.includes(PETS[k][i][0])) ?? Math.floor(Math.random() * PETS[k].length),
      pet = [pick(0, [])];
    pet.push(pick(1, [PETS[0][pet[0]][0]]));
    pet.push(pick(2, [PETS[0][pet[0]][0], PETS[1][pet[1]][0]]));
    g.papers.push({ by: [null, null, null], art: [null, null, null], pet });
    return g.papers.length - 1;
  };
  // Everybody one further round the table, or as many as it takes for nobody to get one they've had.
  function deal(c, k) {
    const { g } = c,
      ids = c.here.slice(0, MOST).map(p => p.id),
      had = (id, i) => g.papers[i].by.includes(id),
      was = g.at;
    g.at = {};
    g.sent = {};
    g.moved = {};
    while (g.papers.length < ids.length) fresh(g);
    const n = g.papers.length;
    let best = null;
    // Where they were, one further; when people came or went that may not work, and then just any way that does
    for (let go = 0; go < 200 && (!best || best.bad); go++) {
      const mix = go < n ? null : shuffle(g.papers.map((_, i) => i)),
        to = ids.map((id, i) => (mix ? mix[i] : ((was && id in was && go < 2 ? was[id] : i) - 1 - go + 2 * n) % n)),
        bad = to.filter((i, j) => had(ids[j], i)).length + (new Set(to).size < to.length ? 99 : 0);
      if (!best || bad < best.bad) best = { to, bad };
    }
    ids.forEach((id, j) => {
      g.at[id] = best.to[j];
      g.papers[best.to[j]].by[k] = id;
    });
  }
  // Somebody jumped in while the others draw: a paper that nobody is at now, or a new one
  function squeezeIn(c, p) {
    const { g } = c,
      { draw, k } = what(g);
    if (!draw || p.id in g.at || g.secs - played(c) < LATER) return;
    let i = g.papers.findIndex((x, i) => !x.art[k] && !x.by.includes(p.id) && !c.here.some(q => g.at[q.id] === i));
    if (i < 0) i = g.papers.length < MOST ? fresh(g) : -1;
    if (i < 0) return;
    g.at[p.id] = i;
    g.papers[i].by[k] = p.id;
  }
  // This part is over: what's there counts, and what isn't gets one of ours.
  function fold(c, k) {
    const { g } = c;
    for (const p of g.papers) {
      const list = p.art[k] && drawing(p.art[k], g.papers.length > 6 ? 700 : 1000);
      if (!list) p.by[k] = null;
      p.art[k] = joined(list || OURS[k], k);
      for (let j = 0; j < k; j++) p.art[j] = p.art[j] || joined(OURS[j], j); // a paper that came later
    }
  }

  // ---- places
  const CENTER = 720,
    BIG = 88, // how large the one in the middle is: there's room for a name above it
    FEET = 880;
  const seat = (i, n) => {
    if (n < 5) return { x: 700 + (i - (n - 1) / 2) * 345, y: 430, k: 1.45 };
    const top = Math.ceil(n / 2),
      gap = Math.min(290, 1240 / top),
      many = i < top ? top : n - top,
      at = i < top ? i : n - 1 - i;
    return { x: 700 + (at - (many - 1) / 2) * gap, y: i < top ? 262 : 670, k: gap < 230 ? 0.9 : 1.08 };
  };
  const seats = c => {
    const list = c.here.filter(p => p.id in c.g.at);
    return Object.fromEntries(list.map((p, i) => [p.id, seat(i, list.length)]));
  };
  // Small, left and right of the paper
  const side = (i, n) => {
    const left = Math.ceil(n / 2),
      many = i % 2 ? n - left : left,
      gap = Math.min(175, 530 / many),
      x = (i % 2 ? 1070 : 25) + 265 + ((i >> 1) - (many - 1) / 2) * gap;
    return { x, y: 862, size: Math.round(Math.min(48, Math.max(32, (gap / PART) * 104))) };
  };
  // All in a row
  const line1 = (i, n) => {
    const gap = Math.min(430, 1520 / n);
    return { x: 800 + (i - (n - 1) / 2) * gap, y: 632, size: Math.round((Math.min(190, gap) / PART) * 100), gap };
  };
  const ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)),
    mixOf = (a, b, k) => a + (b - a) * k,
    tall = size => (PART * size) / 100;
  // Where part k is of somebody who stands at x, with their feet at y. dance: how much it swings, at time s
  const partAt = (k, x, y, size, dance = 0, s = 0) => {
    const h = tall(size);
    return {
      x: x + Math.sin(s * 7 + k * 1.3) * h * 0.022 * dance,
      y: y - h / 2 - (2 - k) * h * 0.97 - Math.abs(Math.sin(s * 7)) * h * 0.12 * dance,
    };
  };
  const animal = (i, x, y, size, more = {}) =>
    [2, 1, 0].map(k => {
      const at = partAt(k, x, y, size, more.dance, more.s);
      return row('a' + i + k, 'art' + i + '_' + k, at.x, at.y, { size, flip: more.flip });
    });
  // Where the highest ink of a head is: for the crown
  const topOf = list => {
    const xs = list.flatMap(({ p }) => p.filter((_, i) => !(i % 2))),
      middle = (Math.min(...xs) + Math.max(...xs)) / 2;
    let top = 700;
    for (const { p } of list) for (let i = 0; i < p.length; i += 2) if (Math.abs(p[i] - middle) <= 130) top = Math.min(top, p[i + 1]); // prettier-ignore
    return [middle, top];
  };
  const label = (id, word, x, y, size) => row(id, size, x, y, { word });
  const bigName = word => 'name' + (word.length < 9 ? 1 : word.length < 12 ? 2 : 3);
  // The names in a row, in two lines when they'd touch
  const names = (g, n, word) => {
    const { gap } = line1(0, n),
      longest = Math.max(...g.papers.map((_, i) => word(i).length)),
      fits = [1, 2].find(k => longest * kinds['small' + k].r * 0.95 < (n > 5 ? 1.9 : 0.95) * gap) || 3;
    return g.papers.map((_, i) => label('n' + i, word(i), line1(i, n).x, n > 5 && i % 2 ? 697 : 661, 'small' + fits));
  };

  // ---- what's on the TV now: { o: things, b: people }
  function table(c) {
    const { g } = c,
      { k, pass } = what(g),
      s = now(g),
      o = [row('back', 'wood', 800, 450), row('plan', 'plan' + (pass && s < 0.7 ? k - 1 : k), 1478, 250)],
      b = [],
      at = seats(c),
      up = [];
    for (const [id, { x, y, k: big }] of Object.entries(at)) {
      const i = g.at[id],
        done = g.sent[id],
        hop = Math.max(0, 1 - (g.t - (g.hop[id] ?? -9)) * 3),
        py = y + 78 * big;
      if (pass) {
        // It gets shorter by a fold, and then goes to whoever is next.
        const old = Object.keys(g.was).find(q => g.was[q] === i),
          a = (old && at[old]) || { x: 700, y: -260 },
          go = ease((s - 0.95) / 1.25),
          crease = s > 0.45 && s < 0.6 ? 8 : 0;
        up.push(row('p' + i, 'sheet' + LEFT[s < 0.5 ? k - 1 : k] + (s < 0.5 ? 3 : 0), mixOf(a.x, x, go), mixOf(a.y + 78 * big, py, go) - Math.sin(go * Math.PI) * 130 + crease, { size: big * 100 })); // prettier-ignore
      } else {
        const strokes = (g.papers[i].art[k] || []).length,
          busy = !done && g.t - (g.moved[id] ?? -9) < 3.4,
          m = strokes > 9 ? 3 : strokes > 3 ? 2 : strokes ? 1 : 0;
        o.push(row('p' + i, 'sheet' + LEFT[k] + m, x, py - (done ? hop * 14 : 0), { size: big * 100 }));
        if (done) o.push(row('t' + i, 'tick', x + 52 * big, py - 60 * big, { size: big * 100 }));
        else o.push(row('w' + i, 'pencil', x + (busy ? Math.sin(s * 11 + i) * 32 : 44) * big, py + (busy ? Math.sin(s * 6.3 + i) * 13 - 66 : -40) * big, { size: big * 100 })); // prettier-ignore
      }
      b.push(face(id, x, y - 104 * big - Math.sin(hop * Math.PI) * 26, { size: big * 88, ring: done && !pass ? '#4be08a' : 0 })); // prettier-ignore
    }
    return { o: [...o, ...up], b };
  }

  function opening(c) {
    const { g } = c,
      { i } = what(g),
      n = g.papers.length,
      s = clock(g),
      paper = g.papers[i],
      o = [row('back', 'meadow', 800, 450)],
      b = [];
    for (let j = 0; j < i; j++) {
      const { x, y, size } = side(j, n);
      // They look on, and jump when a new one is there.
      o.push(...animal(j, x, y, size, s > OPEN.all && s < OPEN.walk ? { dance: 1, s: s + j } : {}));
    }
    // All papers fly to the middle, and the first one stays.
    if (s < 0) {
      const k = ease(1 + s / 1.1);
      Object.entries(seats(c)).forEach(([id, at]) =>
        o.push(row('p' + g.at[id], 'sheet10', mixOf(at.x, CENTER, k), mixOf(at.y + 78, 495, k), { size: 105 }))
      );
      return { o, b };
    }
    if (s < OPEN.all + 0.5) {
      // How many parts can be seen: in between while one slides out. It goes on from the middle, so it moves up meanwhile.
      const out = 1 + ease((s - OPEN.body) / 0.5) + ease((s - OPEN.legs) / 0.5),
        drop = first(g) ? 0 : -900 * (1 - ease(s / OPEN.drop)),
        h = tall(BIG),
        top = 495 - ((out - 1) * h) / 2 + drop,
        gone = s > OPEN.all ? 1100 * ((s - OPEN.all) / 0.5) ** 2 : 0; // the paper falls off
      for (const k of [2, 1, 0]) {
        if (k && out <= k) continue;
        const y = top + Math.min(k, out - 1) * h;
        o.push(row('q' + k, 'panel', CENTER, y + gone, { size: BIG }));
        if (!gone && (k || s >= OPEN.head)) o.push(row('a' + i + k, 'art' + i + '_' + k, CENTER, y, { size: BIG }));
      }
      const lift = (s - OPEN.head) / 0.12;
      if (lift < 3) o.push(row('cover', 'cover' + (lift < 0 ? 0 : lift < 1 ? 1 : 2), CENTER, top, { size: BIG }));
    }
    if (s >= OPEN.all) {
      const go = ease((s - OPEN.walk) / (OPEN.end - OPEN.walk)),
        to = side(i, n),
        size = [BIG, 75, 62, to.size][Math.min(3, Math.floor(go * 4))],
        jump = Math.max(0, 1 - (g.t - (g.jump ?? -9)) * 2.5);
      o.push(...animal(i, mixOf(CENTER, to.x, go), mixOf(FEET, to.y, go) - Math.abs(Math.sin(go * 3 * Math.PI)) * 70 - Math.sin(jump * Math.PI) * 45, size, go ? {} : { dance: 0.7, s: s - OPEN.all, flip: Math.floor((s - OPEN.all) / 0.6) % 2 })); // prettier-ignore
      if (go) return { o, b };
    }
    const times = [OPEN.head, OPEN.body, OPEN.legs],
      seen = times.filter(x => s >= x + 0.3).length,
      word = nameOf(paper, seen) + (seen === 3 ? (s > OPEN.all ? '!' : '') : seen ? '…' : '');
    if (seen) {
      const pop = Math.max(0, 1 - (s - (s > OPEN.all ? OPEN.all : times[seen - 1] + 0.3)) * 3);
      o.push(label('name', word, 292, 215 - Math.sin(pop * Math.PI) * 40, bigName(word)));
    }
    times.forEach((x, k) => {
      const id = paper.by[k];
      if (!id || s < x + 0.75) return;
      const pop = ease((s - x - 0.75) / 0.25);
      b.push(face(id, 975, 495 + (k - (seen - 1) / 2) * tall(BIG) - (1 - pop) * 40, { size: 55 + pop * 45 }));
    });
    return { o, b };
  }

  // Who stands with which animal. Whoever did nothing in the whole game doesn't count until they move.
  const choice = (g, b) => {
    if (!b.went) return null;
    const n = g.papers.length;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(line1(i, n).x - b.x) < Math.abs(line1(best, n).x - b.x)) best = i;
    return best;
  };
  function running(c, rows) {
    const { g } = c,
      n = g.papers.length,
      o = [row('back', 'meadow', 800, 450)],
      count = g.papers.map(() => 0),
      come = ease(now(g) / 0.7);
    for (const b of field.people(c)) if (choice(g, b) != null) count[choice(g, b)]++;
    const most = Math.max(...count);
    g.papers.forEach((_, i) => {
      const at = line1(i, n),
        was = side(i, n),
        lead = most && count[i] === most;
      o.push(...animal(i, mixOf(was.x, at.x, come), mixOf(was.y, at.y, come), come < 0.5 ? was.size : at.size, lead && come === 1 ? { dance: 0.8, s: now(g) } : {})); // prettier-ignore
      if (count[i]) o.push(row('h' + i, 'heart', at.x + Math.min(at.gap * 0.4, 95), at.y - 38, { word: count[i], size: 135 }));
    });
    if (come === 1) o.push(...names(g, n, i => nameOf(g.papers[i])));
    return { o, b: rows };
  }

  // Where a crown sits on somebody's head
  const crownAt = (head, x, y, size) => {
    const [hx, hy] = topOf(head),
      h = tall(size),
      w = Math.max(70, size);
    return { x: x + ((Math.max(200, Math.min(800, hx)) - 500) / 1000) * h, y: y - h * 2.94 + (hy / 1000) * h - 0.42 * w, size: w }; // prettier-ignore
  };
  // The three who drew the one in the middle, each next to their part
  const partY = k => FEET - tall(BIG) / 2 - (2 - k) * tall(BIG) * 0.97,
    makers = (g, i, more = () => ({})) => g.papers[i].by.flatMap((id, k) => (id ? [face(id, 975, partY(k), { ring: '#ffd23f', ...more(id, k) })] : [])); // prettier-ignore
  // Everybody says which part of the favorite they love most; then the crown flies to whoever drew that.
  function loving(c) {
    const { g } = c,
      { prize } = what(g),
      n = g.papers.length,
      s = now(g),
      [i] = g.best,
      paper = g.papers[i],
      o = [row('back', 'meadow', 800, 450)],
      word = nameOf(paper) + '!',
      count = [0, 1, 2].map(k => Object.values(g.love).filter(x => x === k).length),
      go = prize ? ease((s - 0.7) / 0.8) : 0,
      top = crownAt(paper.art[0], CENTER, FEET, BIG);
    g.papers.forEach((_, j) => {
      if (j === i) return;
      const at = side(j, n);
      o.push(...animal(j, at.x, at.y, at.size, prize ? { dance: 1, s: s + j } : {}));
    });
    for (const k of [2, 1, 0]) {
      const wiggle = prize && s > 0.7 && g.crown.includes(k) ? Math.sin(s * 14) * 9 : 0;
      o.push(row('a' + i + k, 'art' + i + '_' + k, CENTER + wiggle, partY(k), { size: BIG }));
      if (count[k]) o.push(row('h' + k, 'heart', 1068, partY(k) + 14, { word: count[k], size: g.crown.includes(k) ? 190 : 150 })); // prettier-ignore
    }
    o.push(label('name', word, 292, 215, bigName(word)));
    for (const k of g.crown.length ? g.crown : [-1])
      o.push(row('c' + k, 'crown', k < 0 ? top.x : mixOf(top.x, 975, go), k < 0 ? top.y : mixOf(top.y, partY(k) - 138, go) - Math.sin(go * Math.PI) * 60, { size: go > 0.5 ? 66 : top.size })); // prettier-ignore
    return { o, b: makers(g, i, id => (prize && s > 1.5 ? { tag: '+' + g.pay[id] } : {})) };
  }

  // How far heads, bodies and legs have moved on, after each swap
  const turns = (n, i) => [[0, 0, 0], [1, 0, n - 1], [n - 1, 1, 0], [1, n - 1, 0], [0, 0, 0]][i].map(x => x % n); // prettier-ignore
  // The encore. The crown stays on its head, wherever that goes.
  function mixing(c) {
    const { g } = c,
      n = g.papers.length,
      s = now(g),
      o = [row('back', 'meadow', 800, 450)],
      beats = [...MIX.swaps, MIX.back],
      done = beats.filter(x => s >= x).length,
      best = g.best || [],
      alone = best.length === 1,
      a = turns(n, Math.max(0, done - 1)),
      z = turns(n, done),
      k = done ? ease((s - beats[done - 1]) / FLY) : 0,
      come = alone ? ease(s / 0.7) : 1;
    g.papers.forEach((_, i) => {
      const was = i === best[0] ? { x: CENTER, y: FEET, size: BIG } : side(i, n);
      for (const part of [2, 1, 0]) {
        const p = line1((i + a[part]) % n, n),
          q = line1((i + z[part]) % n, n),
          size = come < 0.5 ? was.size : p.size,
          at = partAt(part, come < 1 ? mixOf(was.x, p.x, come) : mixOf(p.x, q.x, k), come < 1 ? mixOf(was.y, p.y, come) : p.y, size, come < 1 || (k > 0 && k < 1) ? 0 : 0.7, s), // prettier-ignore
          high = p.x === q.x ? 0 : Math.sin(k * Math.PI) * [70, -30, -60][part];
        o.push(row('a' + i + part, 'art' + i + '_' + part, at.x, at.y - high, { size }));
        if (part || !best.includes(i)) continue;
        // As far above the middle of the head as when it stands still
        const c = crownAt(g.papers[i].art[0], 0, 0, size);
        o.push(row('c' + i, 'crown', at.x + c.x, at.y - high + c.y + tall(size) * 2.44, { size: c.size }));
      }
    });
    if (come === 1 && (k === 1 || !done)) o.push(...names(g, n, col => [0, 1, 2].map(part => petOf(g.papers[(col - z[part] + n) % n], part)[1]).join(''))); // prettier-ignore
    if (done) o.push(row('shout', 'shout', 800, 815 - Math.abs(Math.sin(s * 7)) * 22, { word: 'HALO-HALO!' }));
    return { o, b: [] };
  }

  // The favorite comes forward and gets its crown, with the three who drew it. With more than one they stay in the row.
  function crowning(c) {
    const { g } = c,
      n = g.papers.length,
      s = now(g),
      o = [row('back', 'meadow', 800, 450)],
      b = [],
      best = g.best || [],
      alone = best.length === 1,
      out = alone ? ease((s - 0.2) / 0.7) : 0,
      party = s > STAR.crown + 0.4;
    g.papers.forEach((_, i) => {
      const mine = best.includes(i),
        at = line1(i, n),
        to = !alone ? at : mine ? { x: CENTER, y: FEET, size: BIG } : side(i, n),
        size = out < 0.34 ? at.size : out < 0.67 ? Math.round((at.size + to.size) / 2) : to.size,
        x = mixOf(at.x, to.x, out),
        y = mixOf(at.y, to.y, out);
      o.push(...animal(i, x, y, size, party && !mine ? { dance: 0.8, s: s + i } : {}));
      if (!mine || s < STAR.crown) return;
      const c = crownAt(g.papers[i].art[0], x, y, size);
      o.push(row('c' + i, 'crown', c.x, c.y - (1 - ease((s - STAR.crown) / 0.45)) * 500, { size: c.size }));
    });
    if (alone) {
      const [i] = best,
        word = nameOf(g.papers[i]) + '!';
      if (s > STAR.crown) o.push(label('name', word, 292, 215, bigName(word)));
      if (s > STAR.makers) b.push(...makers(g, i, id => (asks(g) ? {} : { tag: '+' + g.pay[id] })));
      return { o, b };
    }
    o.push(...names(g, n, i => nameOf(g.papers[i])));
    if (s > STAR.makers) {
      const list = c.here.filter(p => g.pay[p.id]);
      list.forEach((p, i) => b.push(face(p.id, 800 + (i - (list.length - 1) / 2) * Math.min(230, 1480 / list.length), 822, { size: 72, tag: '+' + g.pay[p.id], ring: best.some(j => g.papers[j].by.includes(p.id)) ? '#ffd23f' : 0 }))); // prettier-ignore
    }
    return { o, b };
  }

  // ---- sounds, and flying bits: [when, what to do]. Each is done once.
  function moments(c) {
    const { g } = c,
      w = what(g),
      at = (x, name) => [x, () => field.sound(c, name)];
    if (w.pass) return [at(0.5, 'crunch'), at(1, 'slideUp'), at(2.2, 'pop')];
    if (w.open) {
      const own = g.papers[w.i],
        burst = (x, y) => [x, () => field.burst(c, { x: CENTER, y }, '#ffd23f', 12)],
        f = first(g),
        say2 = ['boing', 'honk', 'quack', 'raspberry', 'spring', 'giggle', 'cluck', 'toot'][(own.pet[0] + w.i) % 8];
      return [
        ...(f ? [[-f + 0.1, () => field.sound(c, 'slideUp')]] : [at(0.4, 'thud')]),
        at(OPEN.head - 0.1, 'crunch'),
        burst(OPEN.head + 0.15, 450),
        at(OPEN.head + 0.75, 'pop'),
        at(OPEN.body, 'slideDown'),
        at(OPEN.body + 0.75, 'pop'),
        at(OPEN.legs, 'slideDown'),
        at(OPEN.legs + 0.75, 'pop'),
        at(OPEN.all, 'hooray'),
        burst(OPEN.all + 0.05, 300),
        at(OPEN.all + 1.1, say2),
        at(OPEN.walk, 'hop'),
        at(OPEN.walk + 0.4, 'hop'),
      ];
    }
    if (w.run) return [at(0.1, 'whistle')];
    if (w.love) return [at(0.1, 'ding')];
    if (w.prize) return [at(0.2, 'tick'), at(0.7, 'slideUp'), ...(g.crown.length ? [at(1.5, 'hooray'), ...g.crown.map(k => [1.5, () => field.burst(c, { x: 975, y: partY(k) }, '#ffd23f', 20)])] : [at(1.5, 'pop')])];
    if (w.star)
      return (g.best || []).length
        ? [at(0.2, 'slideUp'), at(0.8, 'tick'), at(STAR.crown + 0.4, 'hooray'), [STAR.crown + 0.45, () => field.burst(c, { x: g.best.length > 1 ? 800 : CENTER, y: 200 }, '#ffd23f', 30)], at(STAR.makers, 'pop')] // prettier-ignore
        : [at(0.5, 'sad')];
    if (w.mix) return [...MIX.swaps.map((x, i) => at(x, ['spring', 'boing', 'splat'][i])), at(MIX.back, 'slideDown'), at(MIX.back + FLY, 'giggle')]; // prettier-ignore
    return [];
  }

  const field = arena({
    back: '#fdf8ea',
    kinds,
    hint: t('Run to the one you like'),
    speed: 620,
    solid: true, // side by side, so that every face can be seen
    step(c) {
      const { g } = c,
        w = what(g),
        s = w.open ? clock(g) : now(g),
        list = moments(c);
      while (g.did < list.length && s >= list[g.did][0]) list[g.did++][1]();
      if (!w.run) return;
      for (const b of field.people(c)) {
        b.y = Math.max(752, Math.min(858, b.y));
        if (b.ix || b.iy) b.went = true;
      }
    },
  });
  const toField = (c, id) => {
    const { g } = c,
      list = Object.keys(g.b),
      i = Math.max(0, list.indexOf(id));
    Object.assign(g.b[id], { x: (1600 * (i + 1)) / (list.length + 1), y: 840, size: g.papers.length > 8 ? 0.55 : 0.74, went: !!g.awake[id], vx: 0, vy: 0, ix: 0, iy: 0 }); // prettier-ignore
  };

  // ---- the end: who gets what
  function count(c) {
    const { g } = c,
      fans = g.papers.map(() => []);
    for (const b of field.people(c)) if (choice(g, b) != null) fans[choice(g, b)].push(b.id);
    const most = Math.max(...fans.map(list => list.length));
    g.best = most ? fans.map((_, i) => i).filter(i => fans[i].length === most) : [];
    g.pay = {};
    const pay = (id, n) => id && n && (g.pay[id] = (g.pay[id] || 0) + n);
    g.papers.forEach((p, i) => {
      for (const id of p.by) {
        pay(id, PAY.part);
        pay(id, PAY.fan * fans[i].filter(f => f !== id).length); // liking your own brings you nothing
        if (g.best.includes(i)) pay(id, PAY.best);
      }
    });
  }
  // Which parts somebody can choose: not their own, nor what nobody drew. It's only asked when there's one favorite.
  const loveable = (g, id) => [0, 1, 2].filter(k => g.papers[g.best[0]].by[k] && g.papers[g.best[0]].by[k] !== id),
    asks = g => !!g.best && g.best.length === 1 && g.papers[g.best[0]].by.filter(Boolean).length > 1,
    PARTS = ['🙂 The head', '👕 The body', '👟 The legs'].map(x => t(x));
  function crownIt(c) {
    const { g } = c,
      { by } = g.papers[g.best[0]],
      got = [0, 1, 2].map(k => Object.values(g.love).filter(x => x === k).length),
      most = Math.max(...got);
    g.crown = most ? [0, 1, 2].filter(k => got[k] === most) : [];
    by.forEach((id, k) => {
      if (id) g.pay[id] = (g.pay[id] || 0) + got[k] * PAY.love + (g.crown.includes(k) ? PAY.crown : 0);
    });
  }
  const begun = (c, secs) => {
    const { g } = c;
    g.t0 = g.t;
    g.did = 0;
    return secs;
  };

  const game = rounds({
    total: 1,
    ready: 0,
    grace: true, // unfinished ones come in by themselves
    show: 7,
    begin(c) {
      const { g } = c;
      field.begin(c);
      Object.assign(g, { papers: [], love: {}, crown: [], at: null, was: {}, sent: {}, moved: {}, hop: {}, best: null, pay: {}, jump: -9, awake: {} });
      deal(c, 0);
      return begun(c, DRAW[0]);
    },
    during(c) {
      const { g } = c,
        w = what(g);
      // The clock is only for what people have to do.
      if (!w.draw && !w.run && !w.love && !g.noClock) secretly(c, 'play', g.secs - played(c));
      if (w.draw) for (const p of c.here) squeezeIn(c, p);
    },
    over(c) {
      const { g } = c,
        w = what(g);
      if (w.draw) return allDone(c, p => !(p.id in g.at) || !!g.sent[p.id], { grace: 10 });
      if (w.pass) return now(g) > PASS;
      if (w.open) return clock(g) > OPEN.end + 0.15;
      if (w.run) return played(c) > g.secs - 0.1;
      if (w.love) return played(c) > g.secs - 0.1 || (now(g) > 2 && allDone(c, p => p.id in g.love || !loveable(g, p.id).length, { grace: 3 })); // prettier-ignore
      if (w.prize) return now(g) > PRIZE;
      if (w.star) return now(g) > (asks(g) ? STAR.asks : STAR.end);
      return now(g) > MIX.end;
    },
    then(c) {
      const { g } = c,
        w = what(g),
        n = g.papers.length,
        opening = i => OPEN.end / pace(g) + (i ? 0 : 1.3) + 2;
      if (w.draw) {
        fold(c, w.k);
        g.was = g.at;
        if (w.k < 2) deal(c, w.k + 1);
        return begun(c, w.k < 2 ? PASS + 2 : opening(0));
      }
      if (w.pass) return begun(c, DRAW[w.k]);
      if (w.open && w.i < n - 1) return begun(c, opening(w.i + 1));
      if (w.open) {
        for (const id of Object.keys(g.b)) toField(c, id);
        return begun(c, RUN);
      }
      if (w.run) {
        count(c);
        return begun(c, STAR.end + 2);
      }
      if (w.star) {
        if (asks(g)) return begun(c, LOVE);
        g.step += 2; // nothing to choose: on to the encore. rounds() adds the third
        return begun(c, MIX.end + 2);
      }
      if (w.prize) return begun(c, MIX.end + 2);
      if (!w.love) return 0;
      crownIt(c);
      return begun(c, PRIZE + 2);
    },
    end(c) {
      if (!c.g.best) count(c);
      for (const [id, n] of Object.entries(c.g.pay)) if (c.byId(id)) award(c, c.g.gain, id, n);
    },
    title(c) {
      const list = (c.g.best || []).map(i => nameOf(c.g.papers[i]));
      if (!list.length) return t('Nobody could choose!');
      return list.length === 1 ? t('{name} is the favorite!', { name: list[0] }) : list.length < 4 ? t('{names}: all favorites!', { names: list.join(', ') }) : t('Nobody could choose!'); // prettier-ignore
    },
    after: () => ({ kicker: 'Halo-Halo Hayop' }),
    tv(c) {
      const { g } = c,
        w = what(g),
        v = field.tv(c),
        all = { ...kinds };
      // One more than can be seen, so that it's there in time. And not before: while people draw it's a secret.
      const shown = w.draw || w.pass ? 0 : w.open ? w.i + 2 : MOST;
      g.papers.slice(0, shown).forEach((p, i) =>
        p.art.forEach((list, k) => {
          all['art' + i + '_' + k] = { ...kinds.art0_0, svg: art(list, k) };
        })
      );
      const kicker = w.draw
        ? t(['Everybody draws a head', 'Now a body. No peeking!', 'And now the legs!'][w.k])
        : w.pass
          ? t('Fold it, and pass it on!')
          : w.open
            ? say.join('  ·  ', t('What came out?'), w.i + 1 + '/' + g.papers.length)
            : t(w.run ? 'Run to your favorite!' : w.love ? 'Which part do you love most?' : w.prize ? 'The most loved part!' : w.mix ? 'One more time, all mixed up!' : 'And everybody’s favorite is…'); // prettier-ignore
      // While they run there are too many names close together: the faces are enough.
      const people = w.run ? v.who.map(p => ({ ...p, name: '' })) : v.who;
      return { ...v, who: people, kicker, field: { ...v.field, kinds: all } };
    },
    phone(c, p) {
      const { g } = c,
        w = what(g),
        mine = g.at[p.id],
        pets = (paper, n) => [0, 1, 2].slice(0, n).map(k => petOf(paper, k)[0]).join(' + '); // prettier-ignore
      if (w.draw && mine != null && !g.sent[p.id])
        return {
          title: t(['{pet} Draw a head', '{pet} Draw a body', '{pet} Draw the legs'][w.k], { pet: petOf(g.papers[mine], w.k)[0] }), // prettier-ignore
          note: t(['Or anything! The neck ends at the two lines.', 'From the two lines down to the two lines', 'They hang on the two lines'][w.k]), // prettier-ignore
          draw: { key: asking(c), start: { drawing: stubs(w.k) }, save: 2.5 },
        };
      if (w.draw && mine != null)
        return { title: t('Folded away!'), note: t('Shh! Tap to hop while you wait'), tap: { ...who(p), picture: 'hand' } };
      if (w.draw || w.pass) return { title: say('Look at the TV!'), note: t('Shh! Tap to hop while you wait'), tap: { ...who(p), picture: 'hand' } }; // prettier-ignore
      if (w.run) return { title: t('Run to your favorite!'), ...field.phone(c, p) };
      const tap = { ...who(p), picture: 'heart' };
      if (w.love && !(p.id in g.love) && loveable(g, p.id).length)
        return { title: t('Which part do you love most?'), options: choices(c, PARTS, k => !loveable(g, p.id).includes(k)) }; // prettier-ignore
      if (w.love) return { title: say('Look at the TV!'), tap };
      if (w.prize) return { title: now(g) > 1.5 && g.pay[p.id] ? '+' + g.pay[p.id] : say('Look at the TV!'), tap };
      if (w.star) return { title: now(g) > STAR.makers && !asks(g) && g.pay[p.id] ? '+' + g.pay[p.id] : say('Look at the TV!'), tap }; // prettier-ignore
      if (w.mix) return { title: 'HALO-HALO!', tap };
      const s = clock(g),
        seen = [OPEN.head, OPEN.body, OPEN.legs].filter(x => s >= x + 0.3).length,
        paper = g.papers[w.i],
        k = paper.by.indexOf(p.id),
        yours = k >= 0 && k < seen && t(['You drew the head!', 'You drew the body!', 'You drew the legs!'][k]);
      if (!seen) return { title: say('Look at the TV!'), tap };
      return { title: nameOf(paper, seen) + (seen < 3 ? '…' : '!'), note: yours ? say.join('  ·  ', pets(paper, seen), yours) : pets(paper, seen), tap }; // prettier-ignore
    },
  });

  return {
    ...game,
    ...field.parts,
    action(c, p, a) {
      const { g } = c;
      if (g.phase !== 'play') return;
      const w = what(g),
        i = g.at[p.id];
      if (w.love) {
        const k = picked(c, a, PARTS);
        if (p.id in g.love || !loveable(g, p.id).includes(k)) return;
        g.love[p.id] = k;
        field.sound(c, 'pop');
        return;
      }
      if (!w.draw || i == null || a.key !== asking(c) || g.sent[p.id]) return;
      const list = drawing(a.drawing, 3000);
      if (list) g.papers[i].art[w.k] = list;
      else if (a.part) g.papers[i].art[w.k] = null; // they took it all back
      else return say('Draw something first!');
      g.moved[p.id] = g.t;
      g.awake[p.id] = true;
      if (a.part) return;
      g.sent[p.id] = true;
      g.hop[p.id] = g.t;
      field.sound(c, 'pop');
    },
    input(c, p, m) {
      const { g } = c;
      if (g.phase !== 'play') return;
      const w = what(g);
      if (w.run) return field.parts.input(c, p, m);
      if (!m.tap || g.t - (g.hop[p.id] ?? -9) < 0.45) return;
      g.hop[p.id] = g.t;
      g.awake[p.id] = true;
      if (w.draw || w.pass) return;
      // A heart in your color, and the animal jumps.
      g.jump = g.t;
      field.float(c, { x: CENTER - 130 + Math.random() * 260, y: 160 + Math.random() * 300 }, '♥', p.color);
    },
    join(c, p) {
      field.parts.join(c, p);
      const { g } = c;
      if (g.phase !== 'play' || !g.b || !g.b[p.id]) return;
      if (what(g).run) toField(c, p.id);
    },
    leave(c, p) {
      field.parts.leave(c, p);
      if (c.g.at) delete c.g.at[p.id]; // what they drew so far stays on the paper
    },
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      if (!f) return f;
      const w = what(c.g),
        seen = w.draw || w.pass ? table(c) : w.open ? opening(c) : w.run ? running(c, f.b) : w.star ? crowning(c) : w.mix ? mixing(c) : loving(c);
      return { ...f, ...seen };
    },
    name: 'Halo-Halo Hayop',
    min: 3,
    color: '#7a3fb0',
    icon: '<path d="M11 4h26v40H11zM11 17h26M11 30h26" stroke-dasharray="none"/><circle cx="24" cy="10.500" r="4"/><path d="M22 17v2q-5 5 0 11M26 17v2q5 5 0 11M22 30v9l-4 1M26 30v9l4 1"/>',
    blurb: t('Three people draw one animal, without looking'),
    legend: [
      ...OURS.map((list, k) => ({ svg: panel + art(joined(list, k), k) })),
      { svg: `<g transform="translate(33.500 1) scale(.333)">${OURS.map((list, k) => `<g transform="translate(0 ${k * 98})">${art(joined(list, k), k)}</g>`).join('')}</g>` }, // prettier-ignore
    ],
    thumb: 'draw',
    rules: [
      { text: t('Draw a head, and fold it away. Nobody may see it!'), pic: 'pencil' },
      { text: t('Pass it on: somebody else draws the body, and another one the legs.'), pic: 'deal' },
      { text: t('Open the papers, and meet the new animals!'), pic: 'turnpage' },
      { text: t('Run to your favorite. All three who drew it get points.'), pic: 'heart' },
    ],
    scoring: [
      { n: '+' + PAY.fan, what: t('each fan of it') },
      { n: '+' + PAY.best, what: t('the favorite') },
    ],
    look: { page: ['#fff1d6', '#f3cf9b'], pattern: 'doodles', text: 'dark', font: 'hand', accent: '#ffd23f', field: 'full', round: 'label', clock: 'label', players: 'hidden', phone: '#43285f' }, // prettier-ignore
    _: { art, joined, OURS, PETS, what, now, clock, OPEN, MIX },
  };
};
