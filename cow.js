// Fake Cow: a herd of cows that all look the same, and some of them are people. Their phones don't say which one: push, and see who listens.
// A cow eats flowers by stopping on them. The farmer stands on a cow that he doesn't trust: if it's a person, all its flowers are his, and
// if it's a real one, it kicks. The farmer can ring the bell: then real cows stand still. In the last round there's a mouse.
// Every cow goes through the same motor (walk), so a careful person can't be told from a real one, and the frames don't say who is who.
module.exports = ({ rounds, arena, say, award, shuffle, any, who }) => {
  // ---- three languages. The ## is never shown.
  const TEXTS = {
    'You’re a cow! Which one? Push!': ['Isa kang baka! Alin ka diyan? I-push mo!', '你是一头牛！哪一头？推推看！'],
    'Do you hear the bell? Stand still!': ['Narinig mo ang kampana? Huwag gumalaw!', '听到铃声？站住别动！'],
    'You’re the farmer! Find the players!': ['Ikaw ang magsasaka! Hanapin ang mga player!', '你是农夫！把玩家找出来！'],
    'Stand on a cow for 1 second. A real one kicks: 2 seconds lost!': ['Tumayo sa baka nang 1 segundo. Naninipa ang totoo: sayang ang 2 segundo!', '在牛身上站 1 秒。真牛会踢你：耽误 2 秒！'],
    'Walk to the bell to ring it: real cows freeze': ['Lumapit sa kampana para tumunog: hihinto ang totoong baka', '走到铃铛那里就会响：真牛都不动'],
    'You’re the dog! Sniff the cows!': ['Ikaw ang aso! Amuyin mo ang mga baka!', '你是小狗！去闻闻那些牛！'],
    'Run to a cow and sniff': ['Takbo sa baka at amuyin', '跑到牛身边闻一闻'],
    'Caught! You get another cow': ['Huli ka! May bago kang baka', '被抓啦！给你换一头牛'],
    'Masks off!': ['Tanggal-maskara!', '摘下面具！'],
    'Tap to jump!': ['I-tap para tumalon!', '点一下跳起来！'],
    'Farmer: {names}': ['Magsasaka: {names}', '农夫：{names}'],
    'A mouse comes! Then everybody runs!': ['May darating na daga! Takbo ang lahat!', '老鼠要来了！大家一起跑！'],
    'Nobody caught a single fake cow!': ['Walang nahuling pekeng baka!', '一头假牛都没抓到！'],
    'Fake cows caught: {n}': ['Mga nahuling pekeng baka: {n}', '抓到的假牛：{n}'],
    '{name} was the best cow: {n} flowers!': ['Si {name} ang pinakamagaling na baka: {n} bulaklak!', '{name}是最佳奶牛：吃了 {n} 朵花！'],
    '{name} was the best cow: 1 flower!': ['Si {name} ang pinakamagaling na baka: 1 bulaklak!', '{name}是最佳奶牛：吃了 1 朵花！'],
    'Kicked by real cows: {n} times': ['Nasipa ng totoong baka: {n} beses', '被真牛踢了 {n} 次'],
    'Hide in the herd. Moo!': ['Magtago sa mga baka. Moo!', '躲进牛群里。哞！'],
    'A few of these cows are you, the players. Push to find yours!': ['Kayo ang ilan sa mga bakang ito. I-push para mahanap ang sa iyo!', '有几头牛其实是你们玩家。推一推，找到自己！'],
    'Stop on flowers to eat them, but act like a real cow.': ['Huminto sa bulaklak para kumain, pero umarte na parang totoong baka.', '停在花上就能吃，但要装得像真牛。'],
    'The farmer looks for you. Caught? He gets your flowers!': ['Hinahanap kayo ng magsasaka. Pag nahuli ka, kanya na ang bulaklak mo!', '农夫在找你们。被抓到，花就归他！'],
    'never caught': ['hindi nahuli', '没被抓到'],
    'farmer: a player found': ['magsasaka: may nahuling player', '农夫：抓到一个玩家'],
  }; // prettier-ignore
  for (const [en, [tl, zh]] of Object.entries(TEXTS)) {
    say.words.tl.ui[en + '##cow'] = tl;
    say.words.zh.ui[en + '##cow'] = zh;
  }
  const t = (en, values) => {
    if (!TEXTS[en]) throw Error('not translated: ' + en);
    return say(en + '##cow', values);
  };

  // ---- pictures: 100 x 100, facing right, as with a thick pen
  const INK = '#2b2118',
    PINK = '#ffb0b8',
    path = (d, fill = 'none', w = 3, color = INK) =>
      `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    oval = (x, y, rx, ry, fill, w = 3, color = INK) =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${color}" stroke-width="${w}"` : ''}/>`,
    dot = (x, y, r = 2, fill = INK) => oval(x, y, r, r, fill, 0),
    shade = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" fill-opacity=".16"/>`,
    leg = (x, y, X, Y) => path(`M${x} ${y}L${X} ${Y}`, 'none', 10) + path(`M${x} ${y}L${X} ${Y}`, 'none', 5, '#fff') + path(`M${X - 1} ${Y}h3`, 'none', 7), // prettier-ignore
    // Its head from the side, or (front) as it looks at you
    head = (x, y) =>
      path(`M${x - 5} ${y - 10}q-3-9 4-10`, 'none', 4.5) + path(`M${x - 5} ${y - 10}q-3-9 4-10`, 'none', 1.8, '#f3e3b5') +
      path(`M${x - 9} ${y - 7}q-13-5-13 3q6 6 13 2z`, '#3a3340', 2.5) +
      oval(x, y, 12, 11.5, '#fff') + path(`M${x - 10} ${y - 5}q6-9 13-5q1 8-5 9q-6 1-8-4z`, '#3a3340', 0) +
      oval(x + 8, y + 5, 8.5, 6.5, PINK, 2.5) + dot(x + 11, y + 4, 1.4) + dot(x + 3, y - 3, 2.2), // prettier-ignore
    front = (x, y, mouth) =>
      path(`M${x - 8} ${y - 11}q-5-8 0-11M${x + 8} ${y - 11}q5-8 0-11`, 'none', 5) + path(`M${x - 8} ${y - 11}q-5-8 0-11M${x + 8} ${y - 11}q5-8 0-11`, 'none', 2, '#f3e3b5') +
      path(`M${x - 12} ${y - 5}q-13-7-14 1q5 7 14 4zM${x + 12} ${y - 5}q13-7 14 1q-5 7-14 4z`, '#3a3340', 2.5) +
      oval(x, y, 14.5, 14, '#fff') + path(`M${x - 13} ${y - 4}q2-9 11-9q3 9-2 13q-7 1-9-4z`, '#3a3340', 0) +
      oval(x - 5.5, y - 3, 4.6, 5, '#fff', 1.8) + oval(x + 5.5, y - 3, 4.6, 5, '#fff', 1.8) + dot(x - 5, y - 2.5, 2.2) + dot(x + 5, y - 2.5, 2.2) +
      oval(x, y + 9, 11, 7, PINK, 2.5) + dot(x - 4, y + 7.5, 1.5) + dot(x + 4, y + 7.5, 1.5) + (mouth || ''), // prettier-ignore
    BODY =
      path('M12 48q0-14 14-14h38q13 0 13 14v7q0 15-15 15H27q-15 0-15-15z', '#fff') +
      path('M22 36q12-3 13 8q-2 13-13 9q-9-7 0-17zM50 36h13q7 8-1 15q-13 4-15-5q-1-6 3-10zM36 68q0-8 8-7q5 3 3 7z', '#3a3340', 0),
    TAIL = path('M13 44q-9 5-7 19', 'none', 3.5) + oval(6, 66, 3, 5, '#3a3340', 1),
    UDDER = oval(47, 71, 7, 4.5, PINK, 2.2),
    cow = pose => {
      const d = pose === 'walkA' ? [-7, 6, -7, 6] : pose === 'walkB' ? [5, -6, 5, -6] : [0, 0, 0, 0],
        kick = pose === 'kick',
        legs = kick
          ? leg(20, 60, 1, 50) + leg(24, 66, 4, 70) + leg(60, 66, 57, 87) + leg(69, 66, 70, 87)
          : [22, 32, 58, 68].map((x, i) => leg(x, 66, x + d[i], 87)).join('');
      return (
        shade(46, 91, 36, 5) +
        (kick ? path('M13 42q-8-8-4-18', 'none', 3.5) + oval(9, 21, 3, 5, '#3a3340', 1) : TAIL) +
        legs + UDDER +
        (pose === 'graze' ? path('M62 50L80 68', 'none', 17) + path('M62 50L80 68', 'none', 11, '#fff') : '') + BODY +
        (pose === 'graze' ? head(82, 71)
          : pose === 'look' ? front(76, 36)
          : pose === 'kick' ? front(76, 36, path('M69 47q7 6 14 0', '#ff6d86', 1.8))
          : head(82, 36 + (pose === 'walkB' ? 1.5 : 0)))
      ); // prettier-ignore
    },
    farmer = step =>
      shade(50, 95, 26, 5) +
      path(step ? 'M42 68L35 90M58 68L62 86' : 'M42 68L40 86M58 68L66 90', 'none', 15) + path(step ? 'M42 68L35 90M58 68L62 86' : 'M42 68L40 86M58 68L66 90', 'none', 10, '#3f6fd8') +
      path(step ? 'M31 92h11M58 88h11' : 'M36 88h11M62 92h11', 'none', 9, '#5b3310') +
      path(step ? 'M34 46L18 58M66 46L84 38' : 'M34 46L18 38M66 46L84 56', 'none', 13) + path(step ? 'M34 46L18 58M66 46L84 38' : 'M34 46L18 38M66 46L84 56', 'none', 8, '#e2483d') +
      (step ? dot(17, 59, 5, '#f3c9a0') + dot(85, 37, 5, '#f3c9a0') : dot(17, 37, 5, '#f3c9a0') + dot(85, 57, 5, '#f3c9a0')) +
      path('M32 42q18-8 36 0v30H32z', '#e2483d') + path('M36 54h28v19H36z', '#3f6fd8') + path('M39 54L36 41M61 54L64 41', 'none', 4.5, '#3f6fd8') + dot(40, 57, 2.4, '#ffd23f') + dot(60, 57, 2.4, '#ffd23f') + path('M45 61h10v6H45z', 'none', 1.8), // prettier-ignore
    dog = step =>
      shade(46, 92, 30, 5) +
      path('M18 58q-14-6-10-20', 'none', 9) + path('M18 58q-14-6-10-20', 'none', 4.5, '#d99a4e') +
      (step ? [[24, 17], [34, 40], [56, 50], [64, 72]] : [[24, 30], [34, 28], [56, 62], [64, 60]]).map(([a, b]) => path(`M${a} 70L${b} 90`, 'none', 9) + path(`M${a} 70L${b} 90`, 'none', 4.5, '#d99a4e')).join('') +
      path('M14 62q0-12 14-12h34q12 0 12 12q0 14-14 14H26q-12 0-12-14z', '#d99a4e') + path('M30 51h16q-1 12-9 12t-7-12z', '#8a5a2b', 0) + path('M62 52l10 14', 'none', 6, '#e2483d'), // prettier-ignore
    HAT = path('M4 62q46 22 92 0q-14-12-26-12H30q-14 0-26 12z', '#f0c552') + path('M28 56q2-32 22-32t22 32q-22 9-44 0z', '#f0c552') + path('M28 54q22 9 44 0', 'none', 6, '#d8392b') + path('M38 34l-3 10M50 30v12M62 34l3 10', 'none', 2, '#b98a1f'), // prettier-ignore
    EARS = path('M22 40q-16 6-12 30q10 6 18-8zM78 40q16 6 12 30q-10 6-18-8z', '#8a5a2b', 4),
    petals = (color, mid) =>
      path('M50 60V92M50 80q12 0 14-9M50 84q-12 0-14-9', 'none', 5, '#2f7d32') +
      [0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a} 50 42)">${oval(50, 23, 12, 15, color, 3)}</g>`).join('') +
      oval(50, 42, 11, 11, mid, 3), // prettier-ignore
    bell = way =>
      shade(50, 94, 26, 4) +
      path('M22 92V16M78 92V16M16 16H84', 'none', 10) + path('M22 92V16M78 92V16M16 16H84', 'none', 5, '#a8692f') +
      `<g transform="rotate(${way * 24} 50 16)">${oval(50, 62, 6, 6, '#7a4c22') + path('M50 16v8', 'none', 5) + path('M34 58q4-8 4-18q0-16 12-16t12 16q0 10 4 18z', '#ffd23f') + path('M44 32q-2 6-2 14', 'none', 3, '#fff3b0')}</g>` +
      (way ? path(way > 0 ? 'M4 40q-6 8 0 18M94 34q8 8 2 20' : 'M6 34q-8 8-2 20M96 40q6 8 0 18', 'none', 4, '#fff') : ''), // prettier-ignore
    BARN =
      shade(50, 92, 46, 5) +
      path('M12 48L28 20L50 8L72 20L88 48V91H12z', '#d8392b') +
      path('M7 50L25 18L50 5L75 18L93 50', 'none', 8) + path('M7 50L25 18L50 5L75 18L93 50', 'none', 4, '#fff') +
      path('M42 24h16v14H42z', '#5a1c14') + path('M28 54h44v37H28z', '#4a1a12') + path('M28 54h44v37', 'none', 3, '#fff') + path('M18 54h10v37H18zM72 54h10v37H72z', '#fff', 2.5) + path('M18 54l10 37M82 54l-10 37', 'none', 2.5, '#d8392b'), // prettier-ignore
    TREE =
      shade(50, 93, 30, 5) +
      path('M44 58l-3 34h18l-3-34z', '#8a5523') +
      path('M50 6q16-2 22 9q17 2 16 17q4 15-10 20q-12 11-26 5q-14 8-24-3q-16-3-15-17q-3-14 12-18q8-14 25-13z', '#4aa544') +
      path('M28 26q7-9 14-6M60 20q9-2 14 5M34 46q9 5 16 0', 'none', 3, '#7dcf62') +
      [[30, 38], [48, 30], [68, 36], [56, 48], [76, 26]].map(([x, y]) => oval(x, y, 4.5, 4.5, '#e2483d', 2)).join(''), // prettier-ignore
    FENCE =
      path('M0 48.2H100M0 51.8H100', 'none', 1.9) + path('M0 48.2H100M0 51.8H100', 'none', 1, '#e9d3a8') +
      [5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map(x => path(`M${x - 1.2} 54.5V46.6L${x} 45.2L${x + 1.2} 46.6V54.5z`, '#f5e4c0', 0.5)).join(''), // prettier-ignore
    TUFT = path('M26 78q-3-22-12-28M42 80q-1-34 6-46M58 80q4-24 16-32', 'none', 7, '#6fb547'),
    ZZZ = [[24, 74, 15], [46, 50, 20], [70, 24, 26]].map(([x, y, s]) => { const d = `M${x - s / 2} ${y - s / 2}h${s}l${-s} ${s}h${s}`; return path(d, 'none', 11) + path(d, 'none', 5, '#fff'); }).join(''), // prettier-ignore
    ALERT = path('M12 10h76q6 0 6 6v46q0 6-6 6H60L50 88L40 68H12q-6 0-6-6V16q0-6 6-6z', '#fff', 5) + path('M50 20v24', 'none', 13, '#e2261b') + dot(50, 57, 7, '#e2261b'), // prettier-ignore
    STARS = [[16, 58], [50, 36], [84, 58]].map(([x, y]) => path(`M${x} ${y - 13}l4 9l10 1l-8 6l3 10l-9-6l-9 6l3-10l-8-6l10-1z`, '#ffd23f', 3)).join(''), // prettier-ignore
    MOUSE = shade(48, 84, 36, 5) + path('M16 70q-18 0-12-20', 'none', 7) + path('M16 70q-18 0-12-20', 'none', 3, PINK) + path('M12 74q0-34 38-32q34 2 44 26q0 12-14 12H22q-10 0-10-6z', '#a9adbd') + oval(58, 34, 15, 15, '#a9adbd') + oval(58, 34, 8, 8, PINK, 0) + dot(76, 56, 3.6) + dot(94, 67, 4.5, '#ff7d9c') + path('M86 72l-10 4M86 74l-6 8', 'none', 2), // prettier-ignore
    // Why somebody got points, for under their face. The number is written in the middle.
    small = (svg, x, k) => `<g transform="translate(${x} 50) scale(${k}) translate(-50 -50)">${svg}</g>`,
    sign = (left, right) => path('M14 32H86q12 0 12 18t-12 18H14q-12 0-12-18t12-18z', '#fff8e4', 2.5) + small(left, 18, 0.33) + (right ? small(right, 82, 0.33) : ''),
    // How long the farmer has been looking: a rope around the cow, in five parts
    rope = n => { const a = -1.571 + (n / 5) * 6.282, d = `M50 6A44 44 0 ${n > 2 ? 1 : 0} 1 ${(50 + 44 * Math.cos(a)).toFixed(1)} ${(50 + 44 * Math.sin(a)).toFixed(1)}`; return path(d, 'none', 11) + path(d, 'none', 6, '#ffd23f'); }; // prettier-ignore

  // ---- pictures for phones, with its six pens
  const line = (c, ...p) => ({ c, p }),
    ring = (c, x, y, rx, ry = rx, from = 0, to = 6.4) => {
      const p = [];
      for (let i = 0; i <= 18; i++) { const a = from + ((to - from) * i) / 18; p.push(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry)); } // prettier-ignore
      return line(c, ...p);
    },
    fill = (c, x, y, w, h, gap = 22) => {
      const p = [];
      for (let Y = -h + gap / 2, side = 1; Y < h; Y += gap, side = -side) {
        const half = w * Math.sqrt(Math.max(0, 1 - (Y / h) ** 2));
        p.push(...[x + side * half, y + Y, x - side * half, y + Y + gap / 3].map(Math.round));
      }
      return line(c, ...p);
    },
    eyes = (y, d = 100) => [ring(0, 500 - d, y, 45, 55), ring(0, 500 + d, y, 45, 55), fill(0, 500 - d + 8, y + 10, 20, 24, 12), fill(0, 500 + d + 8, y + 10, 20, 24, 12)], // prettier-ignore
    SKETCH = {
      cow: [
        fill(0, 385, 330, 100, 110), ring(0, 500, 430, 260, 300), fill(1, 500, 690, 205, 120, 26), ring(0, 500, 690, 230, 145), ring(0, 420, 680, 22, 28), ring(0, 580, 680, 22, 28),
        line(0, 330, 190, 260, 110, 290, 20, 340, 100, 410, 145), line(0, 670, 190, 740, 110, 710, 20, 660, 100, 590, 145),
        line(0, 250, 340, 90, 250, 60, 360, 150, 430, 245, 410), line(0, 750, 340, 910, 250, 940, 360, 850, 430, 755, 410), ...eyes(420),
        line(3, 500, 960, 500, 860), ring(1, 460, 850, 35), ring(1, 540, 850, 35), ring(1, 500, 800, 35), ring(4, 500, 850, 18),
      ],
      farmer: [
        ring(0, 500, 560, 250, 270), fill(4, 500, 200, 210, 170, 24), fill(4, 500, 350, 430, 60, 22), ring(0, 500, 350, 450, 80), line(0, 290, 300, 320, 110, 420, 50, 580, 50, 680, 110, 710, 300),
        line(1, 300, 270, 500, 295, 700, 270), ...eyes(530), line(0, 500, 590, 540, 660, 490, 670), ring(0, 500, 660, 120, 90, 0.4, 2.7), line(4, 590, 725, 860, 640), line(4, 860, 640, 900, 600), line(4, 860, 640, 915, 650),
      ],
      dog: [
        ring(0, 500, 480, 270, 290), fill(5, 220, 420, 90, 220), fill(5, 780, 420, 90, 220), ring(0, 220, 420, 105, 235), ring(0, 780, 420, 105, 235), ...eyes(400),
        fill(0, 500, 560, 75, 50, 16), line(0, 500, 610, 500, 670), ring(0, 430, 660, 75, 60, 0, 3), ring(0, 570, 660, 75, 60, 0, 3), fill(1, 500, 790, 50, 80, 18), ring(0, 500, 780, 60, 95, -0.3, 3.4),
      ],
    }; // prettier-ignore

  // ---- numbers
  const HERD = 26, // cows, people included
    WALK = 150, // a second: exactly this for everybody
    RUN = 330, // away from the mouse
    TURN = 3.2, // how fast a cow turns, in radians a second
    EAT = 0.7, // seconds of standing on a flower
    ASLEEP = 4.5, // the farmer, while people find out which cow they are
    LOOK = 1, // seconds he has to stand on a cow
    REACH = 72,
    HOLD = 1.6, // everybody looks at who was caught
    AWAY = 3, // until they're another cow
    RINGS = 2.4, // so long real cows stand still
    AGAIN = 7, // until the bell works again
    IDLE = 7, // without pushing: then their cow lives its own life
    HOME = { x: 195, y: 235 },
    BELL = { x: 800, y: 470 },
    BLOOMS = 15,
    FLOWER = 20, // points
    CATCH = 50,
    SAFE = 50; // for whoever wasn't caught all round
  const POSES = ['stand', 'walkA', 'walkB', 'graze', 'look', 'kick'],
    kinds = {
      fence: { r: 352, svg: FENCE, under: true },
      tuft: { r: 20, svg: TUFT, under: true },
      flower: { r: 23, svg: petals('#ff6fa5', '#ffd23f'), good: true, under: true },
      gold: { r: 34, svg: petals('#ffc21a', '#fff3b0'), good: true, under: true },
      barn: { r: 112, svg: BARN },
      tree: { r: 95, svg: TREE },
      bell: { r: 52, svg: bell(0) },
      bellA: { r: 52, svg: bell(1) },
      bellB: { r: 52, svg: bell(-1) },
      farmerA: { r: 50, svg: farmer(0) },
      farmerB: { r: 50, svg: farmer(1) },
      dogA: { r: 56, svg: dog(0) },
      dogB: { r: 56, svg: dog(1) },
      hat: { r: 38, svg: HAT },
      ears: { r: 34, svg: EARS },
      zzz: { r: 34, svg: ZZZ },
      alert: { r: 34, svg: ALERT },
      stars: { r: 38, svg: STARS },
      mouse: { r: 32, svg: MOUSE },
      signSafe: { r: 72, svg: sign(petals('#ff6fa5', '#ffd23f'), path('M50 6l13 28l31 4l-23 21l6 31l-27-15l-27 15l6-31L6 38l31-4z', '#ffd23f', 6)) },
      signCaught: { r: 72, svg: sign(petals('#ff6fa5', '#ffd23f'), HAT) },
      signFarmer: { r: 72, svg: sign(`<g transform="translate(-78 -8) scale(1.7)">${front(76, 36)}</g>`) },
    };
  for (const pose of POSES) kinds[pose] = { r: 52, svg: cow(pose), walls: 'stop' };
  for (let i = 1; i < 6; i++) kinds['rope' + i] = { r: 62, svg: rope(i) };
  const NAMES = Object.keys(kinds),
    no = name => NAMES.indexOf(name),
    rand = (a, b) => a + Math.random() * (b - a),
    far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    herd = c => field.things(c, 'stand'),
    topOf = x => (x > 1370 ? 275 : 195), // how high a farmer can go: his name stays below the label and the clock
    inBarn = (x, y) => x < 350 && y < 330;

  // ---- who is what
  const role = (c, p) => (c.g.farmers.includes(p.id) ? 'farmer' : p.little ? 'dog' : 'cow'),
    ofRole = (c, what) => c.here.filter(p => c.g.b[p.id] && role(c, p) === what).map(p => c.g.b[p.id]),
    cowOf = (c, id) => herd(c).find(o => o.pid === id),
    isOut = (c, id) => c.g.out.some(x => x.id === id);
  // One of the cows that are there already, so nobody can see where they went.
  function seat(c, id) {
    const guards = ofRole(c, 'farmer'),
      free = herd(c).filter(o => !o.pid && !o.kick),
      hidden = free.filter(o => !guards.some(b => far(b, o) < 420)),
      o = any(hidden.length ? hidden : free),
      b = c.g.b[id];
    if (!o || !b) return;
    o.pid = id;
    b.last = null;
    b.ix = b.iy = 0;
  }
  // Whoever hasn't been it comes first, a small child before everybody. When all have, the one with the fewest points.
  function pickFarmers(c) {
    const { g } = c,
      was = g.farmed,
      many = c.here.length < 7 ? 1 : c.here.length < 9 ? 2 : 3;
    for (const id of shuffle(c.here.map(p => p.id))) if (!g.order.includes(id)) g.order.push(id);
    g.farmers = c.here
      .slice()
      .sort((a, b) => (was[a.id] || 0) - (was[b.id] || 0) || (was[a.id] ? a.score - b.score : !!b.little - !!a.little) || g.order.indexOf(a.id) - g.order.indexOf(b.id))
      .slice(0, many)
      .map(p => p.id); // prettier-ignore
    for (const id of g.farmers) was[id] = (was[id] || 0) + 1;
  }

  // ---- how a cow moves, whoever it is. angle: where it wants to go, or null
  function walk(o, angle, fast, dt) {
    if (angle == null) {
      o.vx = o.vy = 0;
      o.on = false;
      return;
    }
    if (!o.on) o.a = angle;
    o.on = true;
    const turn = Math.atan2(Math.sin(angle - o.a), Math.cos(angle - o.a));
    if (Math.abs(turn) > 0.1) o.a += Math.max(-TURN * dt, Math.min(TURN * dt, turn));
    o.vx = Math.cos(o.a) * fast;
    o.vy = Math.sin(o.a) * fast;
    if (Math.abs(Math.cos(o.a)) > 0.15) o.face = Math.sign(o.vx);
    o.went = (o.went || 0) + fast * dt;
  }
  // What a real one wants: stand a while, stroll somewhere, often to a flower, and sometimes it changes its mind.
  function plan(c, o) {
    const { g } = c,
      near = field.things(c).filter(f => (f.kind === 'flower' || f.kind === 'gold') && far(f, o) < (f.kind === 'gold' ? 700 : 480)),
      goes = f => herd(c).filter(x => x !== o && x.to && x.to.f === f.id).length,
      free = near.filter(f => goes(f) < (f.kind === 'gold' ? 4 : 1)),
      f = free.length && Math.random() < 0.2 ? free.sort((a, b) => far(a, o) - far(b, o))[Math.random() < 0.7 ? 0 : free.length - 1] : null; // prettier-ignore
    if (f) return (o.to = { x: f.x + rand(-22, 22), y: f.y + rand(-22, 22), f: f.id });
    for (let i = 0; i < 9; i++) {
      const a = rand(0, 6.283),
        d = rand(110, 430),
        x = o.x + Math.cos(a) * d,
        y = o.y + Math.sin(a) * d * 0.8;
      if (x < 80 || x > 1520 || y < 120 || y > 820 || inBarn(x, y)) continue;
      return (o.to = { x, y });
    }
    o.rest = g.t + 1;
  }
  function real(c, o, dt) {
    const { g } = c,
      { ring, mouse } = g;
    if (mouse && g.t - mouse.at > o.brave && g.t - mouse.at < 3.9) {
      o.to = null;
      o.rest = g.t + rand(0.2, 1.6);
      const goal = mouse.way > 0 ? 1520 - o.shy * 420 : 80 + o.shy * 420,
        dx = (goal - o.x) * mouse.way;
      return walk(o, dx > 12 ? Math.atan2(Math.sin(o.id * 2.4 + g.t) * 0.35, mouse.way) : null, RUN, dt);
    }
    if (ring && g.t - ring > o.slow && g.t - ring < RINGS + o.slow) return walk(o, null);
    if (!o.to) {
      walk(o, null);
      if (g.t > o.rest && !o.meal) plan(c, o);
      return;
    }
    const d = far(o, o.to);
    if (d < 9 || Math.random() < 0.05 * dt) {
      o.rest = g.t + (o.to.f == null ? rand(0.3, 2.6) : rand(1, 2));
      o.to = null;
      return walk(o, null);
    }
    if (Math.random() < 0.05 * dt) return void plan(c, o);
    const bend = d > 90 ? Math.sin(g.t * 1.3 + o.id * 1.9) * 0.3 : 0;
    walk(o, Math.atan2(o.to.y - o.y, o.to.x - o.x) + bend, WALK, dt);
  }
  function cows(c, dt) {
    const { g } = c,
      list = herd(c),
      stop = g.t < g.hold || !!g.show,
      runs = g.mouse && g.t - g.mouse.at > 0.4 && g.t - g.mouse.at < 3.9;
    for (const o of list) {
      const b = o.pid && g.b[o.pid];
      if (o.pid && !b) o.pid = null; // they left
      if (o.kick && g.t - o.kick > 0.9) o.kick = 0;
      if (b && (b.ix || b.iy)) b.last = g.t;
      const own = b && b.last != null && g.t - b.last < IDLE;
      if (stop || o.kick) walk(o, null);
      else if (own) {
        o.to = null;
        o.rest = g.t + 0.5;
        walk(o, Math.hypot(b.ix, b.iy) > 0.3 ? Math.atan2(b.iy, b.ix) : null, runs ? RUN : WALK, dt);
      } else real(c, o, dt);
      eat(c, o, own && b, dt);
    }
    // They don't stand in each other, for all of them alike.
    list.forEach((a, i) => {
      for (const b of list.slice(i + 1)) {
        const x = b.x - a.x,
          y = b.y - a.y,
          d = Math.hypot(x, y * 1.25);
        if (d > 78 || stop) continue;
        const k = ((78 - d) / 78) * 70 * dt,
          m = Math.hypot(x, y) || 1;
        a.x -= (x / m) * k;
        a.y -= (y / m) * k;
        b.x += (x / m) * k;
        b.y += (y / m) * k;
      }
    });
    for (const o of list) {
      o.y = Math.max(topOf(o.x) - 55, Math.min(835, o.y));
      const b = o.pid && g.b[o.pid];
      if (b) Object.assign(b, { x: o.x, y: o.y });
    }
  }
  const staring = g => g.ring && g.t - g.ring > 0.25 && g.t - g.ring < RINGS + 0.3;
  function eat(c, o, b, dt) {
    const { g } = c,
      f = !o.on && !staring(g) && g.t > g.hold && !g.show && field.things(c).find(x => (x.kind === 'flower' || x.kind === 'gold') && far(x, o) < 50); // prettier-ignore
    if (!f) return void (o.meal = 0);
    o.meal = (o.meal || 0) + dt;
    if (o.meal < EAT) return;
    o.meal = 0;
    f.gone = true;
    field.burst(c, f, f.kind === 'gold' ? '#ffc21a' : '#ff6fa5', 14);
    field.sound(c, 'crunch'); // for real ones too, so it gives nobody away
    if (f.kind === 'gold') field.sound(c, 'ding');
    o.fed = g.t;
    if (b) g.ate[b.id] = (g.ate[b.id] || 0) + (f.kind === 'gold' ? 3 : 1);
  }

  // ---- the farmer
  function farm(c, b, dt) {
    const { g } = c;
    b.y = Math.max(topOf(b.x), Math.min(840, b.y)); // his hat and his name stay on the screen
    b.speed = g.t < ASLEEP || g.t < g.hold || g.show ? 0.001 : 440;
    b.went = (b.went || 0) + Math.hypot(b.vx, b.vy) * dt;
    if (Math.abs(b.vx) > 40) b.face = Math.sign(b.vx);
    if (b.speed < 1 || field.frozen(c, b)) return void (b.look = null);
    if (far(b, BELL) < 80 && !(g.t - g.ring < AGAIN)) {
      g.ring = g.t;
      g.rung = 0;
      field.burst(c, BELL, '#ffd23f', 16);
      for (const o of herd(c)) o.slow = rand(0.25, 1.05);
    }
    const mine = b.look && field.things(c).find(o => o.id === b.look.id),
      ok = o => far(o, b) < REACH && !o.kick && !(g.t - o.kicked < 3),
      o = mine && ok(mine) ? mine : herd(c).filter(ok).sort((x, y) => far(x, b) - far(y, b))[0]; // prettier-ignore
    if (!o) return void (b.look = null);
    if (!b.look || b.look.id !== o.id) b.look = { id: o.id, secs: 0 };
    b.look.secs += dt;
    if (b.look.secs < LOOK) return;
    b.look = null;
    if (!o.pid) {
      o.kick = o.kicked = g.t;
      o.face = b.x < o.x ? 1 : -1; // with its back to him
      g.kicks++;
      field.freeze(c, b, 2);
      field.push(b, o, 1300);
      field.sound(c, 'bonk');
      field.sound(c, any(['boing', 'raspberry', 'honk']));
      field.burst(c, b, '#ffd23f', 14);
      return;
    }
    const id = o.pid,
      n = g.ate[id] || 0;
    o.pid = null;
    o.to = null;
    o.rest = g.t + HOLD + rand(0.3, 1.5);
    g.ate[id] = 0;
    g.lost[id] = true;
    g.caught++;
    b.caught = (b.caught || 0) + 1;
    g.out.push({ id, at: g.t, x: Math.max(110, Math.min(1490, o.x + (b.x > o.x ? -115 : 115))), y: o.y }); // beside him, so both can be seen
    g.hold = g.t + HOLD;
    if (g.b[id]) g.b[id].ix = g.b[id].iy = 0;
    field.score(c, b, CATCH + n * FLOWER);
    field.sound(c, 'slideUp');
    field.sound(c, 'laugh');
    field.burst(c, o, (c.byId(id) || {}).color || '#ffd23f', 30);
    for (let i = 0; i < Math.min(n, 6); i++) field.burst(c, { x: o.x + rand(-50, 50), y: o.y - rand(0, 60) }, '#ff6fa5', 5);
  }
  // A small child is a dog when it isn't the farmer: everybody can see it, and its nose is right.
  function sniff(c, b, dt) {
    const { g } = c;
    b.y = Math.max(140, Math.min(840, b.y));
    b.speed = g.t < g.hold || g.show ? 0.001 : 440;
    b.went = (b.went || 0) + Math.hypot(b.vx, b.vy) * dt;
    if (Math.abs(b.vx) > 40) b.face = Math.sign(b.vx);
    const o = herd(c)
      .filter(o => far(o, b) < 85 && !(g.t - o.sniffed < 9))
      .sort((x, y) => far(x, b) - far(y, b))[0];
    if (!o || b.speed < 1) return void (b.nose = null);
    if (!b.nose || b.nose.id !== o.id) b.nose = { id: o.id, secs: 0 };
    b.nose.secs += dt;
    if (b.nose.secs < 0.45) return;
    o.sniffed = g.t;
    b.nose = null;
    if (!o.pid) {
      field.float(c, o, '♪');
      field.sound(c, 'pop');
      return;
    }
    o.alert = g.t;
    field.score(c, b, 20);
    field.sound(c, 'bump');
    field.sound(c, 'giggle');
  }

  // ---- the last round: cows are afraid of mice
  function mice(c) {
    const { g } = c;
    if (g.n < g.total) return;
    const next = g.mice.find(at => g.t > at && !(g.mouse && g.mouse.at >= at));
    if (next && g.t > g.hold) {
      g.mouse = { at: g.t, way: g.way * (g.mice.indexOf(next) % 2 ? -1 : 1), y: rand(300, 650) };
      for (const o of herd(c)) Object.assign(o, { brave: rand(0.5, 1.15), shy: Math.random() });
      field.sound(c, 'hop');
      field.sound(c, 'whistle');
    }
    const m = g.mouse,
      age = m ? g.t - m.at : 9;
    if (age > 4.2) return;
    if (age > 0.6 && field.every(c, 'hooves', 0.17)) field.sound(c, 'thud');
    for (const b of ofRole(c, 'farmer')) {
      if (b.hit === m.at || field.frozen(c, b) || g.t < ASLEEP) continue;
      const o = herd(c).find(o => Math.hypot(o.vx, o.vy) > 250 && far(o, b) < 60);
      if (!o) continue;
      b.hit = m.at;
      b.look = null;
      field.freeze(c, b, 1.2);
      field.push(b, { x: b.x - m.way * 50, y: b.y + rand(-30, 30) }, 1200);
      field.sound(c, 'boing');
      field.burst(c, b, '#ffd23f', 14);
    }
  }
  const mouseAt = m => {
    const age = m.age;
    return { x: (m.way > 0 ? 0 : 1600) + m.way * (age < 0.7 ? Math.min(70, age * 250) : 70 + (age - 0.7) * 480), y: m.y + (age < 0.7 ? -Math.abs(Math.sin(age * 14)) * 30 : Math.sin(age * 5) * 60) }; // prettier-ignore
  };

  // ---- masks off, one after the other
  const EACH = 0.55;
  function unmask(c) {
    const { g } = c;
    for (const [i, x] of g.show.list.entries()) {
      if (x.done || g.t - g.show.at < 1 + i * EACH) continue;
      x.done = g.t;
      const p = c.byId(x.id);
      if (!p) continue;
      if (x.got) award(c, g.gain, x.id, x.got);
      field.burst(c, x, p.color, 24);
      field.sound(c, i % 2 ? 'boing' : 'spring');
      if (i === g.show.list.length - 1) field.sound(c, 'laugh');
    }
  }

  const field = arena({
    back: '#a2dc6c',
    kinds,
    feel: { travel: 40, follow: true },
    step(c, dt) {
      const { g } = c;
      for (const p of c.here) {
        if (!g.b[p.id] || g.show) continue;
        const o = cowOf(c, p.id),
          is = role(c, p);
        if (is !== 'cow' && o) o.pid = null;
        if (is === 'cow' && !o && !isOut(c, p.id)) seat(c, p.id);
      }
      // No farmer any more? Then somebody else is.
      if (!g.show && !ofRole(c, 'farmer').length && c.here.length) {
        pickFarmers(c);
        g.out = g.out.filter(x => !g.farmers.includes(x.id));
        for (const id of g.farmers) if (g.b[id]) Object.assign(g.b[id], HOME, { ix: 0, iy: 0 });
      }
      for (const x of g.out) if (g.t - x.at > AWAY && c.g.b[x.id]) { g.b[x.id].ix = g.b[x.id].iy = 0; } // prettier-ignore
      g.out = g.out.filter(x => g.t - x.at <= AWAY && g.b[x.id]);
      if (g.t > ASLEEP && !g.woke) {
        g.woke = true;
        field.sound(c, 'cluck');
      }
      if (g.ring && g.rung < 3 && g.t - g.ring > g.rung * 0.4) {
        g.rung++;
        field.sound(c, 'ding');
      }
      const blooms = field.things(c, 'flower').length;
      if (!g.show && blooms < BLOOMS && field.every(c, 'bloom', 0.5)) bloom(c, 'flower');
      if (!g.show && g.golds.length && g.t > g.golds[0]) {
        g.golds.shift();
        const f = bloom(c, 'gold');
        field.burst(c, f, '#ffc21a', 20);
        field.sound(c, 'ding');
      }
      cows(c, dt);
      const guards = ofRole(c, 'farmer');
      for (const b of guards) farm(c, b, dt);
      apart(guards, 300 * dt);
      for (const b of ofRole(c, 'dog')) sniff(c, b, dt);
      if (g.show) unmask(c);
      else mice(c);
    },
  });
  // Farmers don't stand in each other, so their names can be read.
  function apart(list, by) {
    list.forEach((a, i) => {
      for (const b of list.slice(i + 1)) {
        if (Math.abs(a.x - b.x) > 190 || Math.abs(a.y - b.y) > 120) continue;
        const s = a.x < b.x || (a.x === b.x && i % 2 === 0) ? by : -by;
        a.x = Math.max(70, Math.min(1530, a.x - s));
        b.x = Math.max(70, Math.min(1530, b.x + s));
      }
    });
  }
  function bloom(c, kind) {
    let at;
    for (let i = 0; i < 12; i++) {
      at = { x: rand(90, 1510), y: rand(130, 810) };
      if (!inBarn(at.x, at.y) && far(at, BELL) > 110 && !(at.x > 1300 && at.y < 300) && !field.things(c, 'flower').some(f => far(f, at) < 110)) break; // prettier-ignore
    }
    return field.add(c, kind, at);
  }

  // ---- what's to be seen: every row is made here, and a cow's says nothing about who it is
  function picture(c, f) {
    const { g } = c,
      row = (id, kind, x, y, flip = 0, size = 1, faint = 0) => [id, Math.round(x), Math.round(y), no(kind), flip ? 1 : 0, Math.round(size * 100), faint ? 1 : 0], // prettier-ignore
      ground = [],
      o = [],
      up = [],
      b = [],
      look = {};
    for (const x of ofRole(c, 'farmer')) if (x.look) look[x.look.id] = x.look.secs / LOOK;
    const stare = staring(g) || (g.t < g.hold && g.t > 1) || g.show;
    for (const q of g.o) {
      if (q.kind !== 'stand') {
        const isBell = q.kind === 'bell',
          rings = isBell && g.ring && g.t - g.ring < 1.8,
          grow = Math.min(1, (g.t - q.born) / 0.35);
        (kinds[q.kind].under ? ground : o).push(
          row(q.id, rings ? (Math.floor((g.t - g.ring) * 5) % 2 ? 'bellA' : 'bellB') : q.kind, q.x, q.y, 0, (q.size || 1) * (kinds[q.kind].good && g.t > 1 ? Math.max(0.1, grow) : 1), isBell && !rings && g.ring && g.t - g.ring < AGAIN) // prettier-ignore
        );
        continue;
      }
      const run = Math.hypot(q.vx, q.vy) > 200,
        pose = q.kick
          ? 'kick'
          : q.on
            ? Math.floor((q.went || 0) / (run ? 48 : 26)) % 2 ? 'walkA' : 'walkB'
            : stare
              ? 'look'
              : q.meal || Math.sin(g.t * 0.8 + q.id * 2.1) > 0.1
                ? 'graze'
                : 'stand', // prettier-ignore
        k = look[q.id],
        shake = k ? Math.sin(g.t * 40) * 5 * k : 0,
        hop = run ? Math.abs(Math.sin(q.went / 38)) * 12 : g.t - q.fed < 0.4 ? Math.sin(((g.t - q.fed) / 0.4) * 3.14) * 22 : 0;
      o.push(row(q.id, pose, q.x + shake, q.y - hop, q.face < 0));
      if (k) up.push(row('rope' + q.id, 'rope' + Math.min(5, 1 + Math.floor(k * 5)), q.x, q.y));
      if (g.t - q.alert < 1.8) up.push(row('alert' + q.id, 'alert', q.x, q.y - 92 - Math.abs(Math.sin(g.t * 9)) * 14));
    }
    const person = (id, x, y, size, holds, tag, faint = 0) => b.push([id, Math.round(x), Math.round(y), 0, faint, Math.round(size * 100), holds ? no(holds) : -1, tag == null ? '' : tag]); // prettier-ignore
    for (const x of ofRole(c, 'farmer')) {
      const out = field.frozen(c, x),
        sleeps = g.t < ASLEEP && !g.show,
        glad = g.t < g.hold && g.t > 1 ? Math.abs(Math.sin(g.t * 9)) * 22 : g.t - x.hop < 0.4 ? Math.sin(((g.t - x.hop) / 0.4) * 3.14) * 60 : 0,
        y = x.y - glad,
        moves = Math.hypot(x.vx, x.vy) > 40;
      o.push(row('f' + x.id, moves && Math.floor(x.went / 45) % 2 ? 'farmerB' : 'farmerA', x.x, y, x.face < 0));
      if (sleeps) up.push(row('z' + x.id, 'zzz', x.x + 75, y - 85 + Math.sin(g.t * 3) * 8));
      if (out) up.push(row('s' + x.id, 'stars', x.x + Math.sin(g.t * 6) * 12, y - 112));
      if (g.show) up.push([...row('sign' + x.id, 'signFarmer', x.x, x.y + 85), '×' + (x.caught || 0)]);
      person(x.id, x.x, y - 42, 0.64, out ? null : 'hat', x.tag);
    }
    for (const x of ofRole(c, 'dog')) {
      const moves = Math.hypot(x.vx, x.vy) > 40,
        side = x.face < 0 ? -1 : 1;
      o.push(row('d' + x.id, moves && Math.floor(x.went / 40) % 2 ? 'dogB' : 'dogA', x.x, x.y, side < 0));
      person(x.id, x.x + side * 40, x.y - 26 - (g.t - x.hop < 0.4 ? 30 : 0), 0.66, 'ears', x.tag);
    }
    // Out of the cow, and off
    for (const x of g.show ? [] : g.out) {
      const age = g.t - x.at,
        jump = Math.abs(Math.sin(age * 5)) * 70 * Math.max(0.25, 1 - age / 2.5),
        k = Math.max(0, age - HOLD) / (AWAY - HOLD),
        size = age < HOLD ? Math.min(1.5, 0.4 + age * 6) : 1.5 - k * 0.9;
      person(x.id, x.x + (HOME.x - x.x) * k, Math.max(230, x.y - 95) * (1 - k) + HOME.y * k - jump, size, null, null);
    }
    if (g.show)
      for (const x of g.show.list) {
        if (!x.done || !c.byId(x.id)) continue;
        const age = g.t - x.done,
          me = g.b[x.id],
          hop = me && g.t - me.hop < 0.4 ? Math.sin(((g.t - me.hop) / 0.4) * 3.14) * 80 : 0,
          jump = Math.abs(Math.sin(age * 5)) * 60 * Math.max(0, 1 - age / 1.6) + hop;
        up.push([...row('sign' + x.id, g.lost[x.id] ? 'signCaught' : 'signSafe', x.px, x.py + 130), '×' + x.n]);
        person(x.id, x.px, x.py - jump, Math.min(1.15, 0.3 + age * 5), null, x.got ? '+' + x.got : 0);
      }
    const m = g.mouse;
    if (m && g.t - m.at < 4.6 && !g.show) {
      const at = mouseAt({ ...m, age: g.t - m.at });
      up.push(row('mouse', 'mouse', at.x, at.y, m.way < 0, 1.25));
      if (g.t - m.at < 0.9) up.push(row('mouse!', 'alert', at.x + m.way * 20, at.y - 85));
    }
    o.sort((p, q) => p[2] - q[2]);
    let rows = [...ground, ...o, ...up];
    for (const what of ['tuft', 'flower']) if (rows.length + b.length > 70) rows = rows.filter(r => NAMES[r[3]] !== what); // prettier-ignore
    return { ...f, o: rows, b };
  }

  const names = (c, ids) => ids.map(id => (c.byId(id) || {}).name).filter(Boolean).join(' & '); // prettier-ignore
  const caught = c => (c.g.caught ? t('Fake cows caught: {n}', { n: c.g.caught }) : t('Nobody caught a single fake cow!'));
  const game = rounds({
    total: c => {
      const n = c.here.length;
      return n < 3 ? 4 : Math.ceil(n / (n < 7 ? 1 : n < 9 ? 2 : 3));
    },
    secs: 35,
    show: 6,
    begin(c) {
      const { g } = c;
      field.begin(c);
      Object.assign(g, { farmed: g.farmed || {}, order: g.order || [], ate: {}, lost: {}, out: [], hold: 0, ring: 0, rung: 9, show: null, mouse: null, kicks: 0, caught: 0, woke: false }); // prettier-ignore
      g.golds = [rand(9, 13), rand(20, 25)];
      g.mice = [rand(10, 12), rand(21, 23)];
      g.way = any([1, -1]);
      field.backdrop(c, g.n === g.total ? '#e2c363' : ['#a2dc6c', '#8fd673', '#b7d866'][(g.n - 1) % 3]); // morning, noon... and evening
      pickFarmers(c);
      for (const [x, y] of [[400, 28], [1206, 28], [400, 884], [1206, 884]]) field.add(c, 'fence', { x, y });
      for (const [x, y] of [[520, 200], [1090, 230], [330, 560], [1330, 560], [640, 740]]) field.add(c, 'tuft', { x, y }); // prettier-ignore
      field.add(c, 'barn', { x: HOME.x - 25, y: HOME.y - 65 });
      field.add(c, 'tree', { x: 1450, y: 185 });
      field.add(c, 'bell', { ...BELL });
      for (let i = 0; i < HERD; i++) {
        let at;
        for (let k = 0; k < 30; k++) {
          at = { x: rand(90, 1510), y: rand(130, 810) };
          if (!inBarn(at.x, at.y) && !(at.x > 1300 && at.y < 290) && !herd(c).some(o => far(o, at) < 120)) break;
        }
        field.add(c, 'stand', { ...at, face: any([1, -1]), rest: rand(0.1, 3), slow: 0.5, brave: 0.8, shy: Math.random(), a: 0 }); // prettier-ignore
      }
      for (let i = 0; i < BLOOMS; i++) bloom(c, 'flower');
      const side = i => ({ x: [205, 580, 215][i % 3], y: [285, 240, 560][i % 3] }); // so that their names fit
      g.farmers.forEach((id, i) => g.b[id] && Object.assign(g.b[id], side(i), { speed: 0.001, face: 1 }));
      for (const p of c.here) if (role(c, p) === 'cow') seat(c, p.id);
      return c.here.length === 6 ? 30 : 35;
    },
    then(c) {
      const { g } = c;
      if (g.step) return 0;
      const list = [];
      for (const p of c.here) {
        const o = cowOf(c, p.id),
          x = o || g.out.find(x => x.id === p.id);
        if (x && role(c, p) === 'cow') list.push({ id: p.id, x: x.x, y: x.y, n: g.ate[p.id] || 0, got: 0, px: x.x, py: Math.max(150, x.y - 62) }); // prettier-ignore
      }
      for (const x of list) x.got = x.n * FLOWER + (g.lost[x.id] ? 0 : SAFE);
      list.sort((a, b) => a.got - b.got); // the best one comes last
      // So that names don't cover each other
      const farmers = ofRole(c, 'farmer'),
        guards = [...farmers, ...ofRole(c, 'dog')];
      for (const b of guards) Object.assign(b, { x: Math.max(120, Math.min(1480, b.x)), y: Math.max(topOf(b.x), Math.min(770, b.y)) }); // prettier-ignore
      for (let pass = 0; pass < 90; pass++) {
        apart(farmers, 5);
        list.forEach((a, i) => {
          for (const b of guards) {
            if (Math.abs(a.px - b.x) > 170 || Math.abs(a.py - b.y + 48) > 215) continue;
            const right = b.x < 330 || (b.x < 1270 && a.px >= b.x);
            a.px += right ? 8 : -8;
          }
          for (const b of list.slice(i + 1)) {
            if (Math.abs(a.px - b.px) > 175 || Math.abs(a.py - b.py) > 235) continue;
            const s = a.px < b.px || (a.px === b.px && i % 2) ? 6 : -6,
              v = a.py < b.py ? 4 : -4;
            a.px -= s;
            b.px += s;
            a.py -= v;
            b.py += v;
          }
          for (const x of list) {
            x.px = Math.max(110, Math.min(1490, x.px));
            x.py = Math.max(x.px > 1370 ? 245 : 195, Math.min(715, x.py));
          }
        });
      }
      g.show = { at: g.t, list };
      g.out = [];
      g.ring = 0;
      g.best = list.length && list[list.length - 1].n ? list[list.length - 1] : list.slice().reverse().find(x => x.n) || null;
      field.sound(c, 'whistle');
      return 3.6 + list.length * EACH;
    },
    tv(c) {
      const { g } = c,
        guard = t('Farmer: {names}', { names: names(c, g.farmers) });
      return {
        ...field.tv(c),
        kicker: g.show ? t('Masks off!') : say.join('  ·  ', say('Round {n} of {total}', { n: g.n, total: g.total }), g.n === g.total ? t('A mouse comes! Then everybody runs!') : guard), // prettier-ignore
      };
    },
    phone(c, p) {
      const { g } = c;
      if (g.show && g.b[p.id]) return { title: t('Tap to jump!'), tap: { ...who(p), picture: 'hand' } };
      if (!g.b[p.id]) return { title: say('Look at the TV!') };
      if (isOut(c, p.id)) return { title: t('Caught! You get another cow'), note: say('Look at the TV!') };
      const is = role(c, p),
        [title, hint, note] = {
          cow: ['You’re a cow! Which one? Push!', 'Do you hear the bell? Stand still!'],
          farmer: ['You’re the farmer! Find the players!', 'Walk to the bell to ring it: real cows freeze', 'Stand on a cow for 1 second. A real one kicks: 2 seconds lost!'], // prettier-ignore
          dog: ['You’re the dog! Sniff the cows!', 'Run to a cow and sniff'],
        }[is],
        { stick } = field.phone(c, p),
        reads = note && !p.little; // then the words get the room of the picture
      return { title: t(title), ...(reads ? { note: t(note) } : { drawing: SKETCH[is] }), stick: { ...stick, hint: t(hint) } }; // prettier-ignore
    },
    title(c) {
      const { best } = c.g,
        p = best && c.byId(best.id);
      if (!p) return caught(c);
      return best.n === 1 ? t('{name} was the best cow: 1 flower!', { name: p.name }) : t('{name} was the best cow: {n} flowers!', { name: p.name, n: best.n }); // prettier-ignore
    },
    after(c) {
      const { best, kicks } = c.g,
        lines = [best && c.byId(best.id) && caught(c), kicks > 1 && t('Kicked by real cows: {n} times', { n: kicks })].filter(Boolean); // prettier-ignore
      return lines.length ? { lines } : {};
    },
  });

  return {
    ...game,
    ...field.parts,
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      return f && c.g.farmers ? picture(c, f) : f;
    },
    input(c, p, m) {
      const b = c.g.b && c.g.b[p.id];
      if (m.tap && b) b.hop = c.g.t;
      field.parts.input(c, p, m);
    },
    name: 'Fake Cow',
    min: 2,
    color: '#2f8f4e',
    icon: '<path d="M14 15Q9 9 13 4M34 15Q39 9 35 4M12 18Q3 13 3 20Q6 25 12 23M36 18Q45 13 45 20Q42 25 36 23M12 16Q24 8 36 16V29Q36 33 34 36M12 16V29Q12 33 14 36"/><ellipse cx="24" cy="36" rx="12" ry="8"/><path d="M20 35v2M28 35v2M15 21h7v5h-7zM26 21h7v5h-7zM22 23h4"/>',
    blurb: t('Hide in the herd. Moo!'),
    legend: [
      { svg: cow('look') },
      { svg: petals('#ff6fa5', '#ffd23f'), word: '+' + FLOWER },
      { svg: petals('#ffc21a', '#fff3b0'), word: '+' + FLOWER * 3 },
    ],
    thumb: 'stick',
    rules: [
      { text: t('A few of these cows are you, the players. Push to find yours!'), pic: 'secret' },
      { text: t('Stop on flowers to eat them, but act like a real cow.'), pic: 'flower' },
      { text: t('The farmer looks for you. Caught? He gets your flowers!'), pic: 'hat' },
    ],
    scoring: [
      { n: '+' + SAFE, what: t('never caught') },
      { n: '+' + CATCH, what: t('farmer: a player found') },
    ],
    look: { page: ['#ffd9a0', '#5aa845'], pattern: 'hills', accent: '#ffd23f', field: 'full', round: 'chip', clock: 'round', players: 'hidden', phone: '#24472c' }, // prettier-ignore
  };
};
