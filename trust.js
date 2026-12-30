// Trust Me! Four houses: one hides a monster, one a treasure. One person has peeked, and has a secret order: help the others, or fool them.
// They talk, everybody else runs into a house, and then the doors open one by one, the monster last.
//
// Why 200 for the treasure and 100 for a plain house: whoever goes where they're told gets 200 half of the time, and whoever goes anywhere
// else gets 100 on average too. So neither believing nor doubting pays by itself: it's about reading a face.
module.exports = ({ rounds, arena, say, award, played, secretly, shuffle, who, any }) => {
  // ---- texts: English, Taglish, Chinese
  const WORDS = {
    'Look into my eyes. Do you trust me?': ['Tumingin ka sa mata ko. May tiwala ka ba?', '看着我的眼睛，你信我吗？'],
    'One of you peeks: where are the monster and the treasure?': ['May isang sisilip: nasaan ang monster at ang kayamanan?', '一个人先偷看：怪兽和宝藏在哪儿？'],
    'A secret order tells them: help the others, or fool them!': ['May sikretong utos sa kanya: tulungan ang iba, o lokohin!', 'TA会收到秘密任务：帮大家，或者骗大家！'],
    'Listen, and run into a house before the doors close!': ['Makinig, at tumakbo sa isang bahay bago magsara ang pinto!', '听TA说，关门前跑进一座房子！'],
    'helps': ['tumutulong', '帮忙'],
    'fools': ['nanloloko', '骗人'],
    'slimed': ['malalawayan', '全身口水'],
    'a house without a monster': ['bahay na walang monster', '没有怪兽的房子'],
    'at most, for whoever peeked': ['pinakamarami, para sa sumilip', '偷看的人最多能得'],
    '{name} has peeked. Do you believe it?': ['Nakasilip na si {name}. Maniniwala ba kayo?', '{name}偷看过了。你们信吗？'],
    '2 monsters, 2 treasures! {name} has peeked': ['2 monster, 2 kayamanan! Nakasilip na si {name}', '两只怪兽，两个宝藏！{name}偷看过了'],
    '{a} and {b} have peeked. One of them lies!': ['Nakasilip sina {a} at {b}. Isa sa kanila, sinungaling!', '{a}和{b}都偷看过了。有一个在骗人！'],
    'Knock, knock...': ['Tok, tok...', '咚，咚……'],
    'Help them!': ['Tulungan mo sila!', '帮帮他们！'],
    'Fool them!': ['Lokohin mo sila!', '骗骗他们！'],
    'Monster: {a}': ['Monster: {a}', '怪兽：{a}'],
    'Treasure: {a}': ['Kayamanan: {a}', '宝藏：{a}'],
    'red': ['pula', '红色'],
    'blue': ['asul', '蓝色'],
    'green': ['berde', '绿色'],
    'yellow': ['dilaw', '黄色'],
    'Talk! You can run too': ['Magsalita ka! Puwede ka ring tumakbo', '快说话！你也可以跑'],
    'Do you trust {name}?': ['May tiwala ka ba kay {name}?', '你信{name}吗？'],
    '{a} or {b}: who is lying?': ['{a} o {b}: sino ang sinungaling?', '{a}还是{b}：谁在骗人？'],
    'Run into a house!': ['Takbo sa isang bahay!', '跑进一座房子！'],
    'Tap to shake your house!': ['I-tap mo para umalog ang bahay!', '点一点，摇晃房子！'],
    'Tap to giggle!': ['I-tap mo para humagikgik!', '点一点，偷偷笑！'],
    'Slimed! Yuck!': ['Nalawayan ka! Yuck!', '全是口水！好恶心！'],
    'Safe! Tap to dance!': ['Ligtas! I-tap mo para sumayaw!', '安全！点一点，跳个舞！'],
    'Treasure! Tap to dance!': ['Kayamanan! I-tap mo para sumayaw!', '宝藏！点一点，跳个舞！'],
    '{name} was fooling you! Slimed: {n}': ['Niloko kayo ni {name}! Nalawayan: {n}', '{name}在骗你们！中招：{n}人'],
    '{name} tried to fool you, but nobody got slimed!': ['Sinubukan kayong lokohin ni {name}, pero walang nalawayan!', '{name}想骗你们，可是没人中招！'],
    '{name} was really helping! Found the treasure: {n}': ['Tumutulong talaga si {name}! Nakakuha ng kayamanan: {n}', '{name}真的在帮忙！找到宝藏：{n}人'],
    '{name} was really helping, but nobody listened!': ['Tumutulong talaga si {name}, pero walang nakinig!', '{name}真的在帮忙，可是没人听！'],
    '{a} was helping, {b} was fooling you!': ['Tumutulong si {a}, nanloloko si {b}!', '{a}在帮忙，{b}在骗你们！'],
  }; // prettier-ignore
  for (const [en, [tl, zh]] of Object.entries(WORDS)) {
    say.words.tl.ui[en + '##trust'] = tl;
    say.words.zh.ui[en + '##trust'] = zh;
  }
  const t = (en, values) => say(en + '##trust', values);

  // ---- numbers
  const PLAIN = 100,
    GOLD = 200,
    // For whoever peeked: a helper when everybody finds the treasure, a fooler when everybody is slimed. By chance that's a quarter of them,
    // which gives 100: as much as the others get by chance. With two of each it's half of them.
    POT = 400,
    POT2 = 200,
    LATE = 5, // seconds before the end when people outside begin to tremble
    TALK = 22, // seconds
    WALK = 8, // when the houses get up in the last round
    XS = [200, 600, 1000, 1400],
    HOUSE_Y = 235,
    MAT_Y = 492,
    IN_Y = 592, // above this you're at a house
    DOOR_Y = 400,
    COLORS = ['#e8413c', '#3d8bff', '#2fae57', '#ffc928'],
    NAMES = ['red', 'blue', 'green', 'yellow'],
    INKS = [1, 2, 3, 4],
    SLIME = '#7ddc1f';

  // ---- pictures, in 100 x 100. Pen lines, a bit crooked
  const L = '#2a1840',
    pen = (d, fill = 'none', w = 2) => `<path d="${d}" fill="${fill}" stroke="${L}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
    fat = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
    dot = (x, y, r, fill, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"/>`,
    wall = fill => pen('M15 46L84 45L86 92L13 93z', fill); // prettier-ignore
  const HOUSES = [
    // a pointed roof and a chimney
    pen('M68 8l11 1l-1 22l-11-9z', '#a5605a') + wall('#ffb3a6') + pen('M50 5L93 47Q50 41 7 48z', COLORS[0]) + fat('M50 14v7M38 27v7M62 27v7M27 37v5M50 30v7M73 37v5', '#a81f28', 2) + dot(50, 52, 4, '#ffe9a8'),
    // a castle
    wall('#a9ccff') + pen('M10 47l-1-27h13v7h14l-1-15h9v6h13v-6h9l-1 15h14v-7h13l-1 27z', COLORS[1]) + fat('M20 36h9M71 36h9M44 25h12M32 40h7M61 40h7', '#1d57b8', 2) + fat('M50 12V2', L, 2) + pen('M50 2l13 4l-13 4z', '#ffd23f', 1.6) + dot(50, 36, 4, '#ffe9a8', 5),
    // a hut with leaves on its roof
    wall('#d9b27a') + fat('M20 56v32M80 56v32M34 52v5M66 52v5', '#a87a42', 1.6) + pen('M36 9Q50 3 64 9L95 46l-9-1l-5 5l-8-5l-7 5l-8-5l-8 5l-8-5l-8 5l-7-5l-8 5l-5-5l-9 2z', COLORS[2]) + fat('M42 14L26 38M50 13v24M58 14l16 24M36 26L18 42M64 26l18 16', '#17713a', 2),
    // a mushroom
    wall('#fff1cf') + pen('M5 47Q8 6 50 5Q92 6 95 47Q50 38 5 47z', COLORS[3]) + dot(50, 17, 8, '#fff6d8', 6) + dot(27, 28, 7, '#fff6d8', 6) + dot(74, 28, 7, '#fff6d8', 6) + dot(50, 34, 4, '#fff6d8', 3) + dot(12, 40, 3, '#fff6d8') + dot(88, 40, 3, '#fff6d8'),
  ]; // prettier-ignore
  // On a house: its door and windows
  const window_ = (x, fill, inside = '') => pen(`M${x - 7} 57l14-1l1 13l-15 1z`, fill, 1.8) + (inside || fat(`M${x} 57v12M${x - 7} 63h14`, L, 1.4)),
    both = (fill, inside = () => '') => window_(25, fill, inside(25)) + window_(75, fill, inside(75)),
    HOLE = 'M35 93V68Q36 57 50 57Q64 57 65 68V93z',
    leaf = pen('M65 93V67l8-4v33z', '#9a6234', 1.8) + dot(70.5, 80, 1.3, '#ffd23f'),
    red = x => dot(x - 3, 63, 2.6, '#ff3b3b') + dot(x + 4, 63, 2.6, '#ff3b3b') + dot(x - 3, 63.4, 1, '#fff') + dot(x + 4, 63.4, 1, '#fff');
  const DOORS = {
    open: both('#4a3d78') + pen(HOLE, '#1a1030') + leaf,
    shut: both('#4a3d78') + pen(HOLE, '#9a6234') + fat('M43 60v31M50 59v32M57 60v31', '#74451f', 1.4) + dot(60, 78, 2, '#ffd23f'),
    peek: both('#1a1030', red) + pen(HOLE, '#1a1030') + leaf,
    eyes: both('#1a1030', red) + pen(HOLE, '#74451f') + fat('M43 60v31M50 59v32M57 60v31', '#50290f', 1.4) + dot(60, 78, 2, '#ffd23f') + fat('M38 95q3-4 6 0t6 0t6 0t6 0', SLIME, 3),
    lit: both('#ffe37a') + pen(HOLE, '#fff3b8') + leaf,
    gold: both('#ffd23f') + pen(HOLE, '#fff3b8') + pen('M36 92Q38 78 50 76Q62 78 64 92z', '#ffb800', 1.6) + dot(44, 85, 3, '#ffe37a') + dot(54, 82, 3, '#ffe37a') + dot(57, 89, 3, '#ffe37a') + leaf,
    bad: both(SLIME) + pen(HOLE, '#2f5a10') + pen('M35 66Q36 57 50 57Q64 57 65 66v7q-3 6-5 0q-3-5-5 3q-3 8-6 0q-2-7-5-1q-3 5-5-1q-3-5-4 0z', SLIME, 1.6) + leaf,
  }; // prettier-ignore
  const monster = (color, dark, eyes, open) =>
    pen('M22 34Q14 20 20 10q8 6 14 14M78 34Q86 20 80 10q-8 6-14 14', '#fff1cf') +
    pen('M8 62q-8-4-6-14q7 0 13 8M92 62q8-4 6-14q-7 0-13 8', color) +
    pen('M14 60Q12 26 50 18Q88 26 86 60Q90 84 80 93l-8-5l-7 7l-8-6l-7 6l-7-6l-8 6l-7-7l-8 5Q10 84 14 60z', color, 2.4) +
    fat('M24 78q3 4 6 0M70 78q3 4 6 0M20 52q2-6 5-8M80 52q-2-6-5-8', dark, 2.4) +
    eyes.map(([x, y, r]) => dot(x, y, r + 1.4, L) + dot(x, y, r, '#fff') + dot(x + 1, y + 1, r * 0.5, L) + dot(x + 2.5, y - 1, r * 0.17, '#fff')).join('') +
    (open
      ? pen('M27 60Q50 52 73 60Q75 86 50 87Q25 86 27 60z', '#5b1030', 2.2) + dot(50, 79, 13, '#ff6b8a', 6) + pen('M32 59l5 9l5-10zM58 58l5 10l5-9z', '#fff', 1.4)
      : pen('M27 64Q50 73 73 63l-3 8Q50 82 30 71z', '#5b1030', 2.2) + pen('M34 66l4 7l4-5zM47 68l4 7l4-7zM60 67l3 6l4-8z', '#fff', 1.2)); // prettier-ignore
  const M1 = ['#a05be0', '#6d2fb0', [[50, 41, 13]]],
    M2 = ['#ff8a3c', '#c2561a', [[37, 41, 9], [63, 40, 10]]], // prettier-ignore
    HALO = `<ellipse cx="50" cy="40" rx="27" ry="8.5" fill="none" stroke="${L}" stroke-width="9"/><ellipse cx="50" cy="40" rx="27" ry="8.5" fill="none" stroke="#ffe14d" stroke-width="5.5"/>` + fat('M50 22v-9M32 25l-5-7M68 25l5-7', '#ffe14d', 3.5),
    HORNS = pen('M20 70Q8 48 21 28Q23 46 37 58z', '#ff3b3b', 2.6) + pen('M80 70Q92 48 79 28Q77 46 63 58z', '#ff3b3b', 2.6),
    EYE = pen('M18 38Q50 4 82 38Q50 68 18 38z', '#fff', 3.4) + dot(50, 37, 13.5, '#8a4be0') + dot(50, 37, 7, L) + dot(54, 32, 3, '#fff') + fat('M27 23l-6-8M42 15l-3-9M58 15l3-9M73 23l6-8', L, 3.4),
    rays = color => `<path d="M50 0${Array.from({ length: 23 }, (_, i) => { const a = ((i + 1) * Math.PI) / 12, k = i % 2 ? 50 : 33; return `L${(50 + Math.sin(a) * k).toFixed(1)} ${(50 - Math.cos(a) * k).toFixed(1)}`; }).join('')}z" fill="${color}" stroke="${L}" stroke-width="2"/>`,
    CAP = pen('M9 78Q12 50 50 48Q88 50 91 78q-4 9-8 0q-2-8-7-3q-3 4-5 0q-4-5-8 2q-4 6-7-1q-3-6-7 0q-4 10-9 1q-3-6-7 0q-3 6-7 1q-4-5-9 2q-4 8-8-2z', SLIME, 2.4) + dot(35, 60, 5, '#c8ff7a', 3),
    faceOf = (hat, mouth, brows) => dot(50, 66, 29, L) + dot(50, 66, 26.5, '#ffd9a8') + dot(41, 63, 3.4, L) + dot(59, 63, 3.4, L) + pen(mouth, '#fff', 2) + fat(brows, L, 2.6) + hat; // prettier-ignore

  // Everything behind it. 100 is 1610 of the field, which is only the middle part of its height: from 22 to 78.
  const STARS = [[4, 25], [12, 33], [21, 24], [29, 30], [37, 24], [43, 34], [58, 25], [63, 32], [71, 25], [79, 34], [88, 25], [96, 31], [50, 38]], // prettier-ignore
    STONES = Array.from({ length: 34 }, (_, i) => [((i * 37) % 100) + (i % 3), 61.5 + ((i * 53) % 160) / 10]),
    GROUND =
      '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1d63"/><stop offset=".55" stop-color="#7a3f94"/><stop offset="1" stop-color="#ff9d6e"/></linearGradient>' +
      '<rect y="21" width="100" height="26" fill="url(#s)"/>' +
      STARS.map(([x, y], i) => dot(x, y, i % 3 ? 0.16 : 0.26, '#fff6d8')).join('') +
      dot(50, 27.5, 1.9, '#fff1b8') + dot(50.8, 27, 1.5, '#472875') +
      '<path d="M0 44Q12 36 25 43T50 42T76 42T100 42V60H0z" fill="#4d3a86"/><path d="M0 46Q20 41 40 45.500T80 45T100 45V62H0z" fill="#2f6b57"/>' +
      '<path d="M0 47.500Q50 45 100 47.500V79H0z" fill="#3f8a5c"/>' +
      Array.from({ length: 26 }, (_, i) => `<path d="M${(i * 31) % 100} ${49 + ((i * 17) % 10)}l.4-1l.4 1l.4-1.300l.4 1.300" fill="none" stroke="#64b377" stroke-width=".22" stroke-linecap="round"/>`).join('') +
      '<path d="M0 60.500Q25 59.200 50 60.300T100 60V79H0z" fill="#d9b98c"/><path d="M0 60.500Q25 59.200 50 60.300T100 60" fill="none" stroke="#a88657" stroke-width=".4"/>' +
      STONES.map(([x, y], i) => dot(x, y, 0.7 + (i % 3) * 0.25, i % 2 ? '#c9a677' : '#e6cba4', 0.4)).join(''); // prettier-ignore
  const mat = color => `<path d="M5 28L95 27L98 72L2 73z" fill="${color}" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 33L89 32L91 67L9 68z" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="1.6" stroke-dasharray="5 4" stroke-linecap="round"/>`; // prettier-ignore

  const kinds = {
    ground: { svg: GROUND, r: 700, under: true },
    legs: { svg: fat('M36 0q-6 40 0 78M64 0q6 40 0 78', L, 9) + pen('M40 78q-22-8-26 10h26zM60 78q22-8 26 10H60z', '#ff7a59', 4), r: 34 },
    monster: { svg: monster(...M1, false), r: 105 },
    monster_: { svg: monster(...M1, true), r: 105 },
    twin: { svg: monster(...M2, false), r: 105 },
    twin_: { svg: monster(...M2, true), r: 105 },
    mini: { svg: monster(...M1, false), r: 34 },
    minitwin: { svg: monster(...M2, false), r: 34 },
    coin: { picture: 'coin', r: 30 },
    chicken: { picture: 'chicken', r: 46 },
    eye: { svg: EYE, r: 52 },
    halo: { svg: HALO, r: 138 },
    horns: { svg: HORNS, r: 138 },
    slime: { svg: CAP, r: 42 },
halos: { svg: HALO, r: 90 },
    hornss: { svg: HORNS, r: 90 },
    bigeye: { svg: EYE, r: 105 },
    lid: { svg: pen('M18 38Q50 64 82 38Q50 46 18 38z', '#c9b3f5', 3.4) + fat('M27 48l-5 8M42 53l-2 9M58 53l2 9M73 48l5 8', L, 3.4), r: 105 },
    name: { svg: '<g/>', r: 100 },
    names: { svg: '<g/>', r: 70 },
    points: { svg: '<g/>', r: 125 },
    glow_help: { svg: rays('#fff27a'), r: 72 },
    glow_fool: { svg: rays('#ff3b3b'), r: 72 },
  }; // prettier-ignore
  COLORS.forEach((color, i) => {
    kinds['mat' + i] = { svg: mat(color), r: 156, under: true };
    kinds['house' + i] = { svg: HOUSES[i], r: 178 };
  });
  for (const k in DOORS) kinds['door_' + k] = { svg: DOORS[k], r: 178 };

  const KINDS = Object.keys(kinds);

  // ---- what the one who peeked has on the phone: the four houses with what's in them, and an angel or a devil. Lines on 1000 x 1000
  const ring = (x, y, rx, ry, from = 0, to = 6.3) => {
      const p = [];
      for (let a = from; a < to + 0.01; a += 0.3) p.push(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry));
      return p;
    },
    blob = (x, y, r) => [9, 5, 1].flatMap(k => ring(x, y, (r * k) / 9, (r * k) / 9)),
    hatch = (x, y, w, h) => {
      // a filled triangle: a roof, or a horn
      const p = [];
      for (let k = 0; k <= h; k += 10) {
        const half = (w * k) / h / 2;
        p.push(...((k / 10) % 2 ? [x + half, y + k, x - half, y + k] : [x - half, y + k, x + half, y + k]).map(Math.round));
      }
      return p;
    };
  function secret(what, order) {
    const list = [],
      add = (c, ...p) => list.push({ c, p });
    what.forEach((w, i) => {
      const x = 130 + i * 247,
        ink = INKS[i];
      add(ink, ...hatch(x, 40, 236, 130));
      add(ink, x - 96, 176, x - 96, 420, x + 96, 420, x + 96, 176);
      add(ink, x - 106, 176, x - 106, 430, x + 106, 430, x + 106, 176);
      if (w === 'bad') {
        add(0, x - 74, 400, x - 78, 290, x - 66, 205, x - 36, 246, x, 236, x + 36, 246, x + 66, 205, x + 78, 290, x + 74, 400, x + 48, 378, x + 24, 402, x, 378, x - 24, 402, x - 48, 378, x - 74, 400);
        add(1, ...blob(x - 28, 288, 15));
        add(1, ...blob(x + 28, 288, 15));
        add(0, x - 48, 326, x - 30, 356, x - 14, 328, x, 356, x + 14, 328, x + 30, 356, x + 48, 326, x - 48, 326);
      } else if (w === 'gold') {
        for (const r of [64, 54, 44, 34, 24, 14, 4]) add(4, ...ring(x, 310, r, r));
        add(5, ...ring(x, 310, 74, 74));
        const s = [];
        for (let k = 0; k <= 5; k++) s.push(Math.round(x + Math.sin(k * 2.513) * 46), Math.round(310 - Math.cos(k * 2.513) * 46));
        add(5, ...s);
      }
    });
    const y = 760;
    if (order === 'help') {
      add(2, 300, 700, 170, 590, 90, 640, 110, 740, 170, 800, 230, 850, 310, 820);
      add(2, 700, 700, 830, 590, 910, 640, 890, 740, 830, 800, 770, 850, 690, 820);
      for (const k of [0, 12, 24]) add(4, ...ring(500, 508, 150 - k, 42 - k / 2));
      add(0, ...ring(500, y, 190, 190));
      add(0, ...blob(432, 720, 20));
      add(0, ...blob(568, 720, 20));
      add(1, ...ring(500, 770, 100, 90, 0.2, 2.9));
      add(1, ...ring(500, 770, 100, 80, 0.2, 2.9));
    } else {
      for (const s of [-1, 1]) {
        add(1, ...hatch(500 + s * 150, 480, 110, 160));
        add(0, 500 + s * 50, 700, 500 + s * 120, 660);
        add(0, 500 + s * 50, 712, 500 + s * 120, 672);
        add(0, ...blob(500 + s * 80, 742, 20));
      }
      for (const k of [0, 11, 22]) add(1, ...ring(500, y, 190 - k, 190 - k));
      add(0, 390, 800, 610, 800, ...ring(500, 800, 110, 85, 0, 3), 420, 800, 440, 845, 466, 800, 500, 850, 534, 800, 560, 845, 580, 800);
    }
    return list;
  } // prettier-ignore

  // ---- who is who
  const knows = (g, id) => g.know.includes(id),
    house = (g, b) => (b.y > IN_Y ? -1 : g.homes.findIndex(x => Math.abs(x - b.x) < 175)),
    closest = (g, b) => [0, 1, 2, 3].sort((i, k) => Math.abs(g.homes[i] - b.x) - Math.abs(g.homes[k] - b.x))[0],
    runners = c => field.people(c).filter(b => !knows(c.g, b.id)),
    // Somebody who hasn't been it, or not as often. The first one shows the others how it goes, so preferably not a small child.
    choose = c => {
      const { g } = c,
        times = p => (g.turns[p.id] || 0) + (g.n === 1 && p.little ? 0.5 : 0),
        [p] = shuffle(c.here.filter(p => !knows(g, p.id))).sort((a, b) => times(a) - times(b));
      if (!p) return null;
      g.turns[p.id] = (g.turns[p.id] || 0) + 1;
      return p.id;
    },
    called = (c, id) => (c.byId(id) || { name: '?' }).name,
    of = (g, order) => g.know.find(id => g.order[id] === order);

  // ---- the show, as a list of what happens when, in seconds
  function plan(c) {
    const { g } = c,
      list = runners(c),
      n = Math.max(1, list.length),
      where = {},
      pay = {};
    let at = 1.6, // until everybody has gone in
      found = 0,
      caught = 0;
    for (const b of list) {
      const h = (where[b.id] = closest(g, b)),
        w = g.what[h];
      pay[b.id] = w === 'gold' ? GOLD : w === 'plain' ? PLAIN : 0;
      if (w === 'gold') found++;
      if (w === 'bad') caught++;
    }
    const round10 = v => Math.round(v / 10) * 10,
      pot = g.what.includes('plain') ? POT : POT2;
    for (const id of g.know) pay[id] = round10((pot * (g.order[id] === 'help' ? found : caught)) / n);
    const todo = [],
      add = (what, more, secs) => {
        todo.push({ at, what, ...more });
        at += secs;
      },
      people = h => list.filter(b => where[b.id] === h).length,
      all = w => shuffle([0, 1, 2, 3].filter(h => g.what[h] === w)),
      door = h => {
        const k = people(h);
        if (k) for (let i = 0; i < 3; i++) add('knock', { h }, i < 2 ? 0.28 : 0.65);
        else add('knock', { h }, 0.4);
        add('open', { h }, k ? 1.3 : 0.95);
      };
    add('shut', {}, 0.5);
    all('plain').forEach(door);
    if (found || caught) add('tremble', {}, 1);
    all('gold').forEach(door);
    all('bad').forEach((h, i) => {
      const k = people(h);
      add('eyes', { h }, k ? 1.3 : 0.6);
      add('monster', { h, i }, k ? 1.2 : 0.9);
      if (k) {
        add('burp', { h }, 0.35);
        for (let j = 0; j < k; j++) add('spit', { h }, Math.min(0.3, 1.2 / k));
        add('laugh', {}, 0.9);
      } else add('hungry', { h }, 0.8);
    });
    add('drum', {}, 1.1);
    const said = ['help', 'fool'].map(x => of(g, x)).filter(Boolean);
    said.forEach((id, i) => {
      add('truth', { id, more: i < said.length - 1 }, 0.9);
      add('again', { id }, i < said.length - 1 ? 0.7 : 2.3);
    });
    return { t0: g.t, at: 0, todo, secs: at, where, pay, paid: {}, caught, found };
  }
  const go = (c, b, x, y, secs, high) => (b.path = { t: c.g.t, secs, high, x0: b.x, y0: b.y, x, y }),
    paid = (c, b) => {
      const { out } = c.g;
      if (out.paid[b.id]) return;
      out.paid[b.id] = 1;
      if (out.pay[b.id]) field.score(c, b, out.pay[b.id]);
    },
    set = (c, h, look) => field.things(c).forEach(o => o.door === h && (o.kind = 'door_' + look)),
    inside = (c, h) => field.people(c).filter(b => c.g.out.where[b.id] === h && !knows(c.g, b.id));
  // In rows of three in front of their house, the middle one lower so that names have room. They keep clear of whoever peeked.
  const spot = (c, h, i, n) => {
    const row = Math.floor(i / 3),
      k = Math.min(3, n - row * 3),
      x = c.g.homes[h];
    return [x + ((i % 3) - (k - 1) / 2) * 122 + (x === XS[1] ? -1 : x === XS[2] ? 1 : 0) * (row ? 100 : 40), 505 + row * 150 + (i % 3 === 1 ? 44 : 0)];
  };
  const leaves = (c, b, h, i, n, secs, high) => {
    b.hid = false;
    b.x = c.g.homes[h];
    b.y = 370;
    const [x, y] = spot(c, h, i, n);
    go(c, b, x, y, secs, high);
  };
  function happen(c, { what, h, i, id, more }) {
    const { g } = c,
      { out } = g,
      list = h == null ? [] : inside(c, h),
      at = { x: g.homes[h], y: 330 },
      beast = field.things(c).find(o => o.beast === h);
    if (what === 'shut') {
      [0, 1, 2, 3].forEach(k => set(c, k, 'shut'));
      field.sound(c, 'thud');
    } else if (what === 'knock') {
      g.shake[h] = g.t + 0.2;
      field.sound(c, 'bonk');
    } else if (what === 'open') {
      const gold = g.what[h] === 'gold';
      set(c, h, gold ? 'gold' : 'lit');
      list.forEach((b, k) => {
        leaves(c, b, h, k, list.length, 0.45 + k * 0.07, 90);
        b.mood = gold ? 'gold' : 'safe';
        b.ring = gold ? '#ffd23f' : '#fff';
        b.holds = gold ? 'coin' : null;
        paid(c, b);
      });
      if (gold) {
        field.burst(c, at, '#ffd23f', list.length ? 40 : 14);
        field.sound(c, list.length ? 'hooray' : 'ding');
        for (let k = 0; !list.length && k < 3; k++) field.add(c, 'coin', { x: at.x - 60 + k * 60, y: 440 + (k % 2) * 16 });
      } else if (list.length) {
        field.burst(c, at, '#fff', 14);
        field.sound(c, 'ding');
      } else {
        field.add(c, 'chicken', { x: at.x, y: 440, vx: h % 2 ? 90 : -90, bird: at.x });
        field.sound(c, 'cluck');
      }
    } else if (what === 'tremble') {
      g.homes.forEach((_, k) => g.what[k] !== 'plain' && (g.shake[k] = g.t + 0.8));
      field.sound(c, 'spring');
    } else if (what === 'eyes') {
      set(c, h, 'eyes');
      field.sound(c, 'slideDown');
    } else if (what === 'monster') {
      set(c, h, 'bad');
      field.add(c, i ? 'twin' : 'monster', { x: at.x, y: at.y, beast: h, size: list.length ? 1.3 : 0.9 });
      field.burst(c, at, SLIME, 26);
      field.sound(c, 'boom');
      if (list.length) g.chews = g.t + 1.1;
    } else if (what === 'burp') {
      if (beast) beast.kind += '_';
      field.sound(c, 'raspberry');
    } else if (what === 'spit') {
      const b = list.find(b => b.hid);
      if (!b) return;
      const k = list.filter(b => !b.hid).length;
      leaves(c, b, h, k, list.length, 0.75, 240);
      b.mood = 'slimed';
      b.holds = 'slime';
      b.ring = SLIME;
      b.tag = 0;
      if (beast) beast.size = Math.max(0.9, beast.size - 0.4 / list.length);
      field.burst(c, at, SLIME, 12);
      field.sound(c, 'splat');
    } else if (what === 'laugh') {
      if (beast) beast.kind = beast.kind.replace('_', '');
      field.sound(c, 'giggle');
    } else if (what === 'hungry') field.sound(c, 'sad');
    else if (what === 'drum') {
      for (const b of field.people(c)) if (knows(g, b.id)) b.nervous = true;
      field.sound(c, 'slideUp');
    } else if (what === 'truth' || what === 'again') {
      // Horns or a halo, very large, what it brought, and a light behind everybody it worked on
      const b = g.b[id],
        good = g.order[id] === 'help',
        color = good ? '#ffe14d' : '#ff3b3b',
        two = g.know.length > 1;
      if (what === 'again') {
        field.sound(c, good ? 'ding' : 'laugh');
        if (b) field.burst(c, b, color, 30);
        return;
      }
      if (!more) out.told = true;
      field.sound(c, good ? 'cheer' : 'laugh');
      for (const x of field.people(c)) {
        if (knows(g, x.id) || g.what[out.where[x.id]] !== (good ? 'gold' : 'bad')) continue;
        field.add(c, 'glow_' + g.order[id], { x: x.x, y: x.y, lights: x.id });
        x.hop = g.t;
      }
      if (!b) return;
      b.grow = g.t;
      b.big = two ? 1.7 : 2.6;
      b.nervous = false;
      b.holds = (good ? 'halo' : 'horns') + (two ? 's' : '');
      b.ring = color;
      field.burst(c, b, color, 40);
      field.add(c, 'points', { x: b.x + (two ? (b.x < 800 ? -70 : 70) : 0), y: two ? 440 : 370, vy: -45, size: two ? 0.75 : 1, word: out.pay[id] ? '+' + out.pay[id] : '0' });
      if (out.paid[id] || !out.pay[id]) return;
      out.paid[id] = 1;
      award(c, g.gain, id, out.pay[id]);
      b.tag = g.gain[id];
    }
  }

  // ---- the field
  // How people look while they choose
  function dress(c) {
    const { g } = c;
    for (const b of field.people(c)) {
      b.y = Math.max(b.y, DOOR_Y); // not over the roofs
      const me = knows(g, b.id),
        h = me ? -1 : house(g, b);
      b.size = me ? 1.15 : 0.85;
      b.holds = me ? 'eye' : g.slimed[b.id] ? 'slime' : null;
      b.ring = h >= 0 ? COLORS[h] : null;
      // It's nearly over, and they're still outside
      b.shaky = !me && h < 0 && g.t > 1 && g.secs - played(c) < LATE;
      if (b.shaky) b.ring = g.t % 0.5 < 0.25 ? '#ff3b3b' : '#fff';
      if (h >= 0 && b.at !== h) field.sound(c, 'pop');
      b.at = h;
    }
  }
  function choosing(c) {
    const { g } = c;
    // Whoever peeked has left: then somebody else has.
    g.know = g.know.map(id => {
      if (g.b[id]) return id;
      const next = choose(c);
      if (!next) return id;
      g.order[next] = g.order[id];
      return next;
    });
    dress(c);
    if (g.t > 1.5) for (const o of field.things(c)) if (o.sky) o.gone = true;
    if (field.people(c).some(b => b.shaky) && field.every(c, 'shiver', 0.9)) field.sound(c, 'bump');
    // Eyes in any of the windows. They say nothing.
    if (field.every(c, 'peek', 2.2) && g.t > 1) {
      g.peek = { h: Math.floor(Math.random() * 4), until: g.t + 0.7 };
      set(c, g.peek.h, 'peek');
    }
    if (g.peek && g.t > g.peek.until) {
      set(c, g.peek.h, 'open');
      g.peek = null;
    }
    // In the last round the houses get up and change places.
    if (g.n === g.total && g.t > WALK - 1 && !g.walk) {
      const to = any([[2, 3, 0, 1], [1, 0, 3, 2], [1, 2, 3, 0]]); // prettier-ignore
      g.walk = { t: WALK, from: g.homes.slice(), to: to.map(i => XS[i]) };
      g.shake = g.shake.map(() => WALK);
      field.sound(c, 'spring');
      for (let i = 0; i < 8; i++) field.add(c, 'legs', { x: -100, y: -100, leg: i });
    }
    if (g.walk && g.t > WALK) {
      const k = Math.min(1, (g.t - WALK) / 2.2);
      g.homes = g.homes.map((_, i) => g.walk.from[i] + (g.walk.to[i] - g.walk.from[i]) * k);
      g.lift = k < 1 ? 30 + Math.abs(Math.sin(k * 6 * Math.PI)) * 34 : 0;
      if (k < 1 && field.every(c, 'steps', 0.36)) field.sound(c, 'boing');
      if (k === 1) for (const o of field.things(c, 'legs')) o.gone = true;
    }
    field.countdown(c, g.secs - played(c));
  }
  function showing(c) {
    const { g } = c,
      { out } = g;
    g.left = null;
    while (out.at < out.todo.length && g.t - out.t0 >= out.todo[out.at].at) happen(c, out.todo[out.at++]);
    if (g.chews > g.t && field.every(c, 'chew', 0.28)) field.sound(c, 'crunch');
    field.people(c).forEach((b, i) => {
      b.ix = b.iy = 0;
      const me = knows(g, b.id);
      if (!b.path) go(c, b, b.x, b.y, 0.1, 0); // jumped in just now
      const { t: from, secs, high, x0, y0, x, y } = b.path,
        k = Math.min(1, (g.t - from) / secs),
        dance = k === 1 && (b.mood === 'safe' || b.mood === 'gold'),
        hop = g.t - b.hop < 0.35 ? Math.sin(((g.t - b.hop) / 0.35) * Math.PI) * 45 : 0;
      b.x = x0 + (x - x0) * k + (dance ? Math.sin(g.t * 7 + i) * 9 : b.nervous || (b.mood === 'slimed' && k === 1) ? Math.sin(g.t * 38) * 2.5 : 0); // prettier-ignore
      b.y = y0 + (y - y0) * k - Math.sin(k * Math.PI) * high - (dance ? Math.abs(Math.sin(g.t * 5.5 + i * 0.8)) * 20 : 0) - hop; // prettier-ignore
      if (b.inAt && g.t > b.inAt) {
        b.inAt = 0;
        go(c, b, g.homes[out.where[b.id]], 385, 0.3, 30);
        b.goesIn = true;
        b.ring = null;
        field.sound(c, 'hop');
      } else if (b.goesIn && k === 1) Object.assign(b, { hid: true, goesIn: false });
      if (!me || !b.grow) return;
      const up = Math.min(1, (g.t - b.grow) / 0.4);
      b.size = Math.round((1.15 + (b.big - 1.15) * up + Math.sin(up * Math.PI) * 0.5) * 10) / 10;
    });
  }
  // The houses, and what's on them
  function place(c) {
    const { g } = c;
    for (const o of field.things(c)) {
      const h = o.home ?? o.door;
      if (o.lights) {
        const b = g.b[o.lights];
        if (b) Object.assign(o, { x: b.x, y: b.y });
        else o.gone = true;
      }
      if (h != null) {
        o.x = g.homes[h] + (g.shake[h] > g.t ? Math.sin(g.t * 55) * 7 : 0);
        o.y = HOUSE_Y - (g.lift || 0);
      } else if (o.mat != null) o.x = g.homes[o.mat];
      else if (o.leg != null) {
        o.gone = !g.walk;
        if (g.lift) Object.assign(o, { x: g.homes[o.leg >> 1] + (o.leg % 2 ? 80 : -80), y: 440 - Math.max(0, Math.sin(g.t * 17 + o.leg * 3.14)) * 26 }); // prettier-ignore
      } else if (o.beast != null) {
        o.y = 330 - Math.abs(Math.sin(g.t * 6)) * 12;
        o.x = g.homes[o.beast] + (g.chews > g.t ? Math.sin(g.t * 24) * 7 : 0);
      } else if (o.bird != null && Math.abs(o.x - o.bird) > 110) o.vx = o.x > o.bird ? -90 : 90;
    }
  }
  const field = arena({
    back: '#3f8a5c',
    kinds,
    hint: t('Run into a house!'),
    step(c) {
      if (c.g.step) showing(c);
      else choosing(c);
      place(c);
    },
  });

  const TOTAL = n => (n < 5 ? Math.max(3, n) : Math.min(6, Math.ceil(n * 0.7))), // everybody peeks about once
    verdict = c => {
      const { g } = c,
        fool = of(g, 'fool'),
        help = of(g, 'help'),
        { caught, found } = g.out;
      if (fool && help) return t('{a} was helping, {b} was fooling you!', { a: called(c, help), b: called(c, fool) });
      const name = called(c, fool || help);
      if (fool) return caught ? t('{name} was fooling you! Slimed: {n}', { name, n: caught }) : t('{name} tried to fool you, but nobody got slimed!', { name }); // prettier-ignore
      return found ? t('{name} was really helping! Found the treasure: {n}', { name, n: found }) : t('{name} was really helping, but nobody listened!', { name }); // prettier-ignore
    },
    news = c => {
      const { g } = c,
        [a, b] = g.know.map(id => called(c, id));
      if (g.step) return g.out.told ? verdict(c) : t('Knock, knock...');
      if (b) return t('{a} and {b} have peeked. One of them lies!', { a, b });
      if (g.what.includes('plain')) return t('{name} has peeked. Do you believe it?', { name: a });
      return t('2 monsters, 2 treasures! {name} has peeked', { name: a });
    };
  const game = rounds({
    total: c => TOTAL(c.here.length),
    ready: 4,
    secs: TALK,
    show: 6,
    begin(c) {
      const { g } = c,
        n = c.here.length,
        duos = Math.max(0, n - g.total);
      g.turns = g.turns || {};
      g.slimed = g.slimed || {};
      if (!g.orders || !g.orders.length) g.orders = shuffle(['help', 'fool']);
      const two = n > 4 && g.n > g.total - Math.max(1, duos),
        double = !two && g.n === (g.total > 3 ? 3 : 2);
      g.what = shuffle(double ? ['bad', 'bad', 'gold', 'gold'] : ['bad', 'gold', 'plain', 'plain']);
      g.homes = XS.slice();
      Object.assign(g, { know: [], order: {}, out: null, walk: null, lift: 0, peek: null, chews: 0, shake: [0, 0, 0, 0] });
      for (const order of two ? shuffle(['help', 'fool']) : [g.orders.pop()]) {
        const id = choose(c);
        if (!id) continue;
        g.know.push(id);
        g.order[id] = order;
      }
      field.begin(c);
      field.add(c, 'ground', { x: 800, y: 450 });
      XS.forEach((x, i) => field.add(c, 'mat' + i, { x, y: MAT_Y, mat: i }));
      XS.forEach((x, i) => {
        field.add(c, 'house' + i, { x, y: HOUSE_Y, home: i });
        field.add(c, 'door_open', { x, y: HOUSE_Y, door: i });
      });
      // What's hidden this time, for those who can't read
      const signs = double ? [['mini', 60], ['minitwin', 145], ['coin', 1540], ['coin', 1460]] : [['mini', 60], ['coin', 1540]]; // prettier-ignore
      for (const [kind, x] of signs) field.add(c, kind, { x, y: 850, sign: true });
      const list = runners(c);
      // On both sides of whoever peeked, who stands below the 3-2-1
      const side = g.know.length > 1 ? 560 : 650;
      list.forEach((b, i) => {
        const left = i < list.length / 2,
          half = left ? Math.ceil(list.length / 2) : Math.floor(list.length / 2),
          k = left ? i : i - Math.ceil(list.length / 2);
        Object.assign(b, { x: (left ? 0 : 1600 - side) + (side * (k + 1)) / (half + 1), y: k % 2 ? 805 : 740 });
      });
      g.know.forEach((id, i) => g.b[id] && Object.assign(g.b[id], { x: 800 + (g.know.length > 1 ? i * 220 - 110 : 0), y: 790 })); // prettier-ignore
      const called_ = g.know.map(id => called(c, id)).join(' & ');
      field.add(c, called_.length > 11 ? 'names' : 'name', { x: 800, y: 225, word: called_, sky: true });
      dress(c);
    },
    during(c) {
      if (c.g.step && !c.g.noClock) secretly(c, 'play', c.g.secs - played(c)); // the clock is only for choosing
    },
    over: c => !!c.g.step && c.g.t - c.g.out.t0 > c.g.out.secs,
    then(c) {
      const { g } = c;
      if (g.step) return 0;
      const out = (g.out = plan(c));
      g.slimed = {};
      for (const o of field.things(c)) if (o.sign || o.sky) o.gone = true;
      if (g.walk) Object.assign(g, { homes: g.walk.to.slice(), lift: 0 });
      for (const o of field.things(c, 'legs')) o.gone = true;
      const seen = [0, 0, 0, 0];
      let slid = false;
      for (const b of field.people(c)) {
        const h = out.where[b.id];
        b.ix = b.iy = 0;
        b.kick = null;
        if (g.what[h] === 'bad') g.slimed[b.id] = 1;
        b.shaky = false;
        if (knows(g, b.id)) {
          go(c, b, 800 + (g.know.length > 1 ? g.know.indexOf(b.id) * 190 - 95 : 0), 725, 0.6, 30);
          continue;
        }
        // In a row, so that everybody sees who is where, and then in. Whoever was outside is pulled along.
        const [x, y] = spot(c, h, seen[h]++, Object.values(out.where).filter(k => k === h).length);
        if (house(g, b) < 0) slid = true;
        go(c, b, x, y, 0.55, house(g, b) < 0 ? 0 : 25);
        b.ring = COLORS[h];
        b.inAt = g.t + 1.2;
      }
      field.sound(c, slid ? 'whistleFall' : 'whistle');
      return out.secs + 2; // it ends by itself, in over()
    },
    // What the show has given isn't given again. If it was skipped, this is all of it.
    end(c) {
      const { pay, paid: had } = c.g.out;
      for (const id in pay) if (!had[id] && pay[id] && c.byId(id)) award(c, c.g.gain, id, pay[id]);
    },
    tv: c => ({ ...field.tv(c), kicker: say.join('  ·  ', say('Round {n} of {total}', c.g), news(c)) }),
    title: verdict,
    phone(c, p) {
      const { g } = c,
        me = knows(g, p.id),
        b = g.b && g.b[p.id];
      if (g.step) {
        const tap = { ...who(p), picture: 'hand' };
        if (me) return { title: t('Tap to giggle!'), tap };
        const mood = b && b.mood;
        return {
          title:
            mood === 'slimed' ? t('Slimed! Yuck!')
            : mood === 'gold' ? t('Treasure! Tap to dance!')
            : mood === 'safe' ? t('Safe! Tap to dance!')
            : g.out.where[p.id] == null ? say('Look at the TV!')
            : t('Tap to shake your house!'),
          tap,
        }; // prettier-ignore
      }
      if (me) {
        const list = w => say.join(' + ', ...NAMES.filter((_, i) => g.what[i] === w).map(n => t(n)));
        return {
          title: g.order[p.id] === 'help' ? t('Help them!') : t('Fool them!'),
          note: say.join('  ·  ', t('Treasure: {a}', { a: list('gold') }), t('Monster: {a}', { a: list('bad') })),
          drawing: secret(g.what, g.order[p.id]),
          stick: { ...field.phone(c, p).stick, hint: t('Talk! You can run too') },
        };
      }
      const [a, z] = g.know.map(id => called(c, id));
      return { title: z ? t('{a} or {b}: who is lying?', { a, b: z }) : t('Do you trust {name}?', { name: a }), ...field.phone(c, p) }; // prettier-ignore
    },
  });
  return {
    ...game,
    ...field.parts,
    // Who is in a house can't be seen.
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      if (!f) return f;
      const { g } = c,
        left = (g.deadline - c.now) / 1000,
        two = g.know.length > 1;
      f.b = f.b.filter(([id]) => !(g.b[id] && g.b[id].hid));
      for (const b of f.b) {
        if (g.b[b[0]].shaky) b[1] += Math.round(Math.sin(g.t * 60) * 9);
        // In the 3-2-1 whoever has peeked is large, and an eye opens over them.
        if (g.phase !== 'ready' || !knows(g, b[0])) continue;
        b[5] = two ? 150 : 175;
        b[6] = KINDS.indexOf(left > 3.2 || (left < 1.7 && left > 1.5) ? 'lid' : 'bigeye');
      }
      return f;
    },
    join(c, p) {
      field.parts.join(c, p);
      const b = c.g.b && c.g.b[p.id];
      if (b) Object.assign(b, { x: 300 + Math.random() * 1000, y: 800, size: 0.85 });
    },
    input(c, p, m) {
      const { g } = c,
        b = g.b && g.b[p.id];
      if (!b || !g.step) return field.parts.input(c, p, m);
      if (!m.tap || g.t - b.hop < 0.35) return;
      b.hop = g.t;
      if (b.hid) g.shake[g.out.where[p.id]] = g.t + 0.25;
      if (g.t - g.tapped < 0.5 && g.t > g.tapped) return;
      g.tapped = g.t;
      field.sound(c, knows(g, p.id) ? 'giggle' : b.hid ? 'thud' : 'hop');
    },
    name: 'Trust Me!',
    min: 3,
    color: '#6d28d9',
    icon: '<path d="M6 22L24 6l18 16M10 20v22h28V20"/><path d="M15 34h18l-3 5-3-5-3 5-3-5-3 5z"/><circle cx="18" cy="26" r="3"/><circle cx="30" cy="26" r="3"/>',
    blurb: t('Look into my eyes. Do you trust me?'),
    legend: [
      { svg: faceOf(HALO, 'M40 73Q50 86 60 73z', 'M36 55l8-2M64 55l-8-2'), word: t('helps') },
      { svg: faceOf(HORNS, 'M36 73Q50 90 64 73l-5 3l-5-3l-4 4l-4-4l-5 3z', 'M34 52l11 5M66 52l-11 5'), word: t('fools') },
      { svg: monster(...M1, false), word: t('slimed') },
      { picture: 'coin', word: '+200' },
    ],
    thumb: 'stick',
    rules: [
      { text: t('One of you peeks: where are the monster and the treasure?'), pic: 'secret' },
      { text: t('A secret order tells them: help the others, or fool them!'), pic: 'mask' },
      { text: t('Listen, and run into a house before the doors close!'), pic: 'fast' },
    ],
    scoring: [
      { n: '+100', what: t('a house without a monster') },
      { n: '+400', what: t('at most, for whoever peeked') },
    ],
    look: { page: ['#3a2478', '#1d1244'], pattern: 'stars', accent: '#ffd23f', font: 'hand', field: 'wide', players: 'hidden', phone: '#2a1a58' }, // prettier-ignore
  };
};
