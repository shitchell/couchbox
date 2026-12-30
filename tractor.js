// One Big Tractor: everybody sits on the same tractor, and it goes where all thumbs together push. Each phone names another secret place on
// the farm. The faces around the tractor show who pulls where, and the bigger one is, the harder it pulls. Whoever is at the wheel pulls
// hardest: with everybody wanting something else it would only turn in circles otherwise. In the end they all want the same: the hay, home!
module.exports = ({ rounds, arena, say, award, who, played, shuffle, any }) => {
  // ---- three languages. The ## is never shown.
  const TEXTS = {
    'To the barn!': ['Punta sa barn!', '去谷仓！'],
    'To the pond!': ['Punta sa pond!', '去池塘！'],
    'To the chickens!': ['Punta sa mga manok!', '去找小鸡！'],
    'To the mango tree!': ['Punta sa puno ng mangga!', '去芒果树！'],
    'To the scarecrow!': ['Punta sa scarecrow!', '去找稻草人！'],
    'To Grandma’s laundry!': ['Punta sa sampayan ni Lola!', '去奶奶晾衣服的地方！'],
    'To the carabao!': ['Punta sa kalabaw!', '去找水牛！'],
    'To Grandma’s house!': ['Punta sa bahay ni Lola!', '去奶奶家！'],
    'All together: get the hay!': ['Sama-sama: kunin ang hay!', '大家一起收干草！'],
    'Home! To the barn!': ['Uwi na! Sa barn!', '快回谷仓！'],
    'Hooray! Tap to jump!': ['Yehey! I-tap para tumalon!', '太棒了！点一下跳起来！'],
    'Soaking wet! Tap to splash!': ['Basang-basa! I-tap para mag-splash!', '全湿透啦！点一下溅水！'],
    'Drive the tractor!': ['I-drive mo ang tractor!', '开拖拉机喽！'],
    'Pull the tractor there!': ['Hilahin mo ang tractor doon!', '把拖拉机拉过去！'],
    'Everybody pulls': ['Hilahan na', '大家一起拉'],
    'Mud!': ['Putik!', '有泥坑！'],
    'Lights on, it’s night!': ['Gabi na, buksan ang ilaw!', '天黑了，开灯！'],
    'Rain is coming! Bring the hay home!': ['Uulan na! Iuwi ang hay!', '要下雨了！快把干草运回家！'],
    'All of you, one tractor, eight ideas': ['Isang tractor, kanya-kanyang gusto', '一台拖拉机，各有各的主意'],
    'You all pull one tractor. Push where you want to go!': ['Iisa ang tractor ninyo. I-push kung saan mo gustong pumunta!', '大家拉同一台拖拉机。想去哪儿就往哪儿推！'],
    'Your phone shows your secret place. Get everybody there!': ['Nasa phone mo ang secret mong lugar. Dalhin mo ang lahat doon!', '手机上是你的秘密地点。把大家都带过去！'],
    'Help somebody get there, and you get points too.': ['Tumulong ka sa iba, may points ka rin.', '帮别人到达，你也有分。'],
    'your place': ['lugar mo', '到你的地点'],
    'you helped': ['tumulong ka', '帮了忙'],
    'You drove {n} meters. Mostly in circles!': ['{n} metro ang tinakbo ninyo. Paikot-ikot lang!', '你们开了 {n} 米，大多在转圈！'],
    '{n} meters, and mud everywhere!': ['{n} metro, at puro putik!', '开了 {n} 米，到处都是泥！'],
    'All the hay is home and dry. Hooray!': ['Tuyo at nakauwi lahat ng hay. Yehey!', '干草全都干爽到家，太棒了！'],
    'Home before the rain, with {n} bales!': ['Nakauwi bago umulan, dala ang {n} bales!', '赶在下雨前到家，带回 {n} 捆干草！'],
    'Home and dry! But where’s the hay?': ['Tuyo tayo! Pero nasaan ang hay?', '人都没淋湿！可是干草呢？'],
    'Too late: wet hay and wet pants!': ['Huli na: basa ang hay, basa pati pantalon!', '太迟了：干草湿了，裤子也湿了！'],
    '{name} helped the others most': ['Pinakamatulungin si {name}', '{name}帮别人最多'],
  }; // prettier-ignore
  for (const [en, [tl, zh]] of Object.entries(TEXTS)) {
    say.words.tl.ui[en + '##tractor'] = tl;
    say.words.zh.ui[en + '##tractor'] = zh;
  }
  const t = (en, values) => {
    if (!TEXTS[en]) throw Error('no such text: ' + en);
    return say(en + '##tractor', values);
  };

  // ---- pictures for the TV: what goes in a 100 x 100 svg
  const INK = '#3b2417',
    path = (d, fill = 'none', w = 2.5, color = INK) =>
      `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
    oval = (x, y, rx, ry, fill, w = 2.5, color = INK) =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${color}" stroke-width="${w}"` : ''}/>`,
    dot = (x, y, r = 2) => oval(x, y, r, r, INK, 0),
    shade = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1d3a12" fill-opacity=".22"/>`,
    duck = (x, y, k = 1) =>
      `<g transform="translate(${x} ${y}) scale(${k})">` +
      path('M-13 0q-1-8 6-5q5-10 12-9q8 1 6 9q-1 6 0 8q-4 8-13 7q-9 0-11-10z', '#ffd93b') +
      path('M10-9l8 2l-8 3z', '#ff8a1f', 1.5) + dot(5, -9, 1.6) + '</g>', // prettier-ignore
    wheel = (x, y, r, turn) => {
      const spokes = [0, 1, 2]
        .map(i => {
          const a = ((i * 60 + turn) * Math.PI) / 180,
            [X, Y] = [Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55].map(v => +v.toFixed(1));
          return `M${x - X} ${y - Y}L${x + X} ${y + Y}`;
        })
        .join('');
      return (
        oval(x, y, r, r, '#33343d') +
        oval(x, y, r * 0.86, r * 0.86, 'none', 1.6, '#5d5f6e') +
        oval(x, y, r * 0.6, r * 0.6, '#ffd23f', 2) +
        path(spokes, 'none', r / 10, '#b37d00') +
        oval(x, y, r * 0.17, r * 0.17, '#e23b2e', 1.5)
      );
    },
    tractor = turn =>
      shade(52, 91, 46, 6) +
      path('M22 46V13M53 46V13', 'none', 4.5) +
      path('M16 13q0-7 8-7h30q6 0 6 7z', '#ffd23f') +
      path('M75 42V20q0-3 3-3h3', 'none', 6) + path('M75 40V20q0-3 3-3h3', 'none', 2.6, '#9aa0b0') +
      path('M14 45h40q3-4 8-4h26q8 0 8 9v18H14z', '#e23b2e') +
      path('M62 48h20M62 54h20M62 60h20', 'none', 2, '#8f1a12') +
      oval(93, 50, 4.5, 5.5, '#fff6b8', 2) +
      path('M55 45V67', 'none', 2, '#8f1a12') +
      wheel(31, 69, 23, turn) + wheel(81, 77, 14, turn), // prettier-ignore
    wagon = turn =>
      shade(46, 85, 44, 5) +
      path('M80 71h18', 'none', 5) + path('M80 71h18', 'none', 2, '#9aa0b0') +
      path('M4 54h80v18H4z', '#c98744') + path('M4 63h80M24 54v18M44 54v18M64 54v18', 'none', 1.8, '#8a5523') +
      wheel(22, 76, 11, turn) + wheel(66, 76, 11, turn), // prettier-ignore
    pants = 'M0 0h20l3 27h-9l-4-15l-4 15h-9z';

  // The places. Each: at [x, y], what its text is, the sound when the tractor comes, what then sits on the tractor for a while, and its
  // picture, as it is and (hit) just after.
  const PLACES = [
    { name: 'barn', at: [205, 245], text: 'To the barn!', sound: 'honk', gift: 'bale', bits: '#f2c14e',
      svg: hit => shade(50, 92, 46, 6) + path('M11 92V48L27 21L50 9L73 21L89 48V92Z', '#d8392b') +
        path('M6 50L24 18L50 5L76 18L94 50', 'none', 8) + path('M6 50L24 18L50 5L76 18L94 50', 'none', 4, '#fff') +
        path('M42 25h16v14H42z', '#5a1c14') +
        (hit
          ? path('M29 54h42v38H29z', '#4a1a12') + path('M35 60l-8-5M65 60l8-5', 'none', 6, '#fff') + oval(50, 70, 15, 15, '#fff') +
            path('M39 58q9-3 9 8q-6 6-12 2z', '#6b4a35', 1) + oval(50, 81, 12, 8, '#ffb3b8') + dot(45, 80) + dot(55, 80) + dot(43, 69, 2.6) + dot(57, 69, 2.6)
          : path('M29 54h42v38H29z', '#fff') + path('M29 54L71 92M71 54L29 92M50 54V92', 'none', 4, '#d8392b') + path('M29 54h42v38H29z')) },
    { name: 'pond', at: [205, 690], text: 'To the pond!', sound: 'splash', gift: 'duck', bits: '#7fd6ff',
      svg: hit => oval(50, 62, 47, 31, '#6fae45', 0) + oval(50, 61, 43, 27, '#3fa9e0') + path('M20 58q6-5 12 0t12 0M58 76q6-5 12 0t12 0', 'none', 3, '#bdeaff') +
        path('M12 58V30M18 56V36', 'none', 2.5, '#3c7a2a') + path('M12 36V26M18 42V32', 'none', 6, '#8a5523') + oval(76, 54, 9, 5, '#58b947', 2) +
        (hit ? duck(32, 34, 1.2) + duck(66, 24, 1) + path('M30 52q-6-8-10-4M50 48V32M62 50q6-10 12-6M44 52l-4-8', 'none', 4, '#e8f8ff')
             : duck(38, 60, 1.25) + duck(63, 70, 0.8)) },
    { name: 'chickens', at: [1030, 235], text: 'To the chickens!', sound: 'cluck', gift: 'chicken', bits: '#ffffff',
      svg: hit => shade(50, 90, 42, 6) + path('M22 70V90M78 70V90', 'none', 5) + path('M20 40h60v34H20z', '#ffc65c') + path('M20 52h60M20 63h60', 'none', 1.6, '#c98a1f') +
        path('M12 42L50 12L88 42z', '#2f8f83') + path('M40 74L18 92', 'none', 7) + path('M40 74L18 92', 'none', 3.5, '#c98744') +
        path('M36 74V60q0-10 11-10t11 10V74z', '#5b3310') + oval(70, 60, 6, 6, '#8fd3f5', 2) +
        (hit ? path('M30 30l-9-10M50 8V-2M72 28l10-9M14 60l-9-3', 'none', 5, '#fff') : oval(47, 69, 5, 4, '#fff', 1.6)) },
    { name: 'mango', at: [590, 725], text: 'To the mango tree!', sound: 'boing', gift: 'mango', bits: '#ffb52e',
      svg: hit => shade(50, 93, 32, 5) + path('M43 93q4-20 1-40h13q-3 20 2 40z', '#94602f') +
        path('M50 8q14-6 22 6q17 0 17 16q6 14-8 21q-10 12-24 5q-10 8-21 0q-15 4-20-9q-11-9-2-20q0-15 16-14q7-10 20-5z', '#3f9e3c') +
        path('M28 26q6-8 13-5M58 22q8-3 13 4M36 46q8 5 14 0', 'none', 3, '#74c95a') +
        (hit ? [[70, 44], [34, 38]] : [[30, 40], [48, 32], [68, 34], [60, 50], [40, 52], [78, 45]]).map(([x, y]) => oval(x, y, 4.8, 6.5, '#ffb52e', 1.8)).join('') },
    { name: 'scarecrow', at: [1395, 245], text: 'To the scarecrow!', sound: 'giggle', gift: 'hat', bits: '#ffd23f',
      svg: hit => shade(50, 95, 20, 4) + path('M50 60V95', 'none', 6) + path('M50 60V95', 'none', 3, '#94602f') +
        (hit ? path('M20 30L44 54M80 30L56 54', 'none', 13) + path('M20 30L44 54M80 30L56 54', 'none', 9, '#4d8dff') + path('M20 30l-9-3M20 30l-4-9M20 30l3-10M80 30l9-3M80 30l4-9M80 30l-3-10', 'none', 3, '#e9b93a')
             : path('M16 50H84', 'none', 13) + path('M16 50H84', 'none', 9, '#4d8dff') + path('M14 50l-9-6M14 50H3M14 50l-9 6M86 50l9-6M86 50h11M86 50l9 6', 'none', 3, '#e9b93a')) +
        path('M37 45h26l4 34H33z', '#4d8dff') + path('M52 60h9v9h-9z', '#ffd23f', 1.8) + path('M35 79l-3 8M43 79v9M57 79v9M65 79l3 8', 'none', 3, '#e9b93a') +
        oval(50, 30, 15, 14, '#ffe2ad') + dot(44, 28, 2.4) + dot(56, 28, 2.4) + path('M50 30l4 4h-5', '#ff8a1f', 1.5) +
        (hit ? path('M41 35q9 13 18 0z', '#a3202c', 2) : path('M43 37q7 5 14 0', 'none', 2)) +
        path('M28 19h44M37 18L41 3h18l4 15z', '#a8692f') + path('M38 14h24', 'none', 3, '#e23b2e') },
    { name: 'laundry', at: [1395, 690], text: 'To Grandma’s laundry!', sound: 'whistleFall', gift: 'pants', bits: '#ffffff',
      svg: hit => shade(50, 92, 46, 4) + path('M8 92V20M92 92V20', 'none', 5) + path('M8 92V20M92 92V20', 'none', 2, '#c98744') + path(hit ? 'M8 24Q50 14 92 24' : 'M8 24Q50 36 92 24', 'none', 2) +
        (hit ? path('M70 23v14l8 4q3-5-2-8V22z', '#ffd23f')
             : `<g transform="translate(17 28) scale(1.15)">${path(pants, '#ff5d8f')}${[[5, 6], [14, 8], [2, 16], [18, 18]].map(([x, y]) => oval(x, y, 1.9, 1.9, '#fff', 0)).join('')}</g>` +
               path('M47 32l-6 9l6 4v22h20V45l6-4l-6-9q-10 5-20 0z', '#4d8dff') + path('M79 29v16l7 4q4-5-1-9V28z', '#ffd23f')) },
    { name: 'carabao', at: [590, 235], text: 'To the carabao!', sound: 'raspberry', gift: 'heart', bits: '#8a5a2b',
      svg: hit => oval(50, 80, 46, 15, '#8a5a2b') + oval(44, 78, 30, 7, '#a9743d', 0) + path('M14 78q-6-32 24-34q26-3 34 14l4 20q-30 10-62 0z', '#68707f') + path('M14 60q-8 4-6 16', 'none', 3.5) +
        path('M64 46q-14-6-12-22q8 12 18 13M84 45q14-6 12-22q-7 12-18 13', '#e8dcc0') + path('M62 46l-9 4l9 5M86 46l9 4l-9 5', '#68707f') + path('M61 40q13-7 26 0l-2 21q-2 11-11 11t-11-11z', '#7c8595') +
        oval(74, 65, 10, 7, '#c9a6a0') + dot(70, 64, 1.7) + dot(78, 64, 1.7) +
        (hit ? path('M65 49q3-4 6 0M77 49q3-4 6 0', 'none', 2.4) + path('M70 71q0 12 5 12t5-12z', '#ff7d9c', 2) : dot(68, 50, 2.4) + dot(80, 50, 2.4)) +
        path(hit ? 'M30 24q-9-12-14-2q7-1 9 6q5 6 12 2q3-10 12-10q-12-4-19 4z' : 'M27 44V38M32 44V38M23 34q9-9 17-1q-4 7-13 6zM24 34q-6-8 0-10l-6 2', '#fff', 2) },
    { name: 'kubo', at: [1010, 725], text: 'To Grandma’s house!', sound: 'slideDown', gift: 'slipper', bits: '#ff5d8f',
      svg: hit => shade(50, 93, 42, 5) + path('M22 72V93M50 72V93M78 72V93', 'none', 5) + path('M17 42h66v32H17z', '#e2b56c') + path('M28 42v32M39 42v32M72 42v32', 'none', 1.6, '#b07d35') +
        path('M4 46Q30 34 36 9h28q6 25 32 37q-46 7-92 0z', '#b88a3e') + path('M40 14l-7 22M50 12v26M60 14l7 22M22 36l-6 8M78 36l6 8', 'none', 2.2, '#80581d') +
        path('M42 48h26v20H42z', '#5b3310') + oval(55, 60, 8.5, 8.5, '#f3c9a0', 2) + path('M46 58q0-10 9-10t9 10q-4-6-9-6t-9 6z', '#e9e9f2', 1.8) + oval(55, 46, 4, 3.5, '#e9e9f2', 1.8) +
        oval(51.5, 60, 2.8, 2.8, '#fff', 1.3) + oval(58.5, 60, 2.8, 2.8, '#fff', 1.3) +
        (hit ? oval(55, 65.5, 2.6, 2.4, '#a3202c', 1.2) + path('M68 62L82 48', 'none', 6) + path('M68 62L82 48', 'none', 3.4, '#f3c9a0') : path('M52 65q3 2.5 6 0', 'none', 1.6)) +
        path('M40 69h30', 'none', 4, '#80581d') },
  ]; // prettier-ignore

  // ---- the same places for a phone, drawn with its six pens, colored in as a child would
  const line = (c, ...p) => ({ c, p: p.map(Math.round) }),
    ring = (c, x, y, rx, ry = rx, from = 0, to = 6.4) => {
      const p = [];
      for (let i = 0; i <= 18; i++) p.push(x + Math.cos(from + ((to - from) * i) / 18) * rx, y + Math.sin(from + ((to - from) * i) / 18) * ry);
      return line(c, ...p);
    },
    // Zigzag inside a box, or an oval
    fill = (c, x, y, w, h, round, gap = 21) => {
      const p = [];
      for (let Y = -h + gap / 2, side = 1; Y < h; Y += gap, side = -side) {
        const half = round ? w * Math.sqrt(Math.max(0, 1 - (Y / h) ** 2)) : w;
        p.push(x + side * half, y + Y, x - side * half, y + Y + gap / 3);
      }
      return line(c, ...p);
    },
    sketch = {
      barn: [fill(1, 500, 690, 330, 210), fill(1, 500, 380, 190, 100), line(0, 150, 920, 150, 460, 300, 210, 500, 90, 700, 210, 850, 460, 850, 920, 150, 920), line(0, 90, 490, 280, 190, 500, 60, 720, 190, 910, 490), line(0, 350, 920, 350, 580, 650, 580, 650, 920, 350, 580), line(0, 350, 920, 650, 580), ring(0, 500, 330, 70)], // prettier-ignore
      pond: [fill(2, 500, 680, 410, 200, true), ring(0, 500, 680, 440, 230), fill(4, 470, 560, 140, 80, true, 18), fill(4, 610, 410, 70, 70, true, 18), ring(0, 470, 560, 160, 95), ring(0, 610, 410, 85), line(1, 690, 390, 780, 420, 690, 440, 690, 390), ring(0, 630, 390, 8), line(3, 130, 560, 130, 250), line(3, 190, 530, 200, 300), line(5, 130, 330, 130, 240), line(5, 200, 370, 200, 290)], // prettier-ignore
      chickens: [ring(0, 440, 600, 280, 210), ring(0, 690, 330, 120), line(0, 180, 520, 70, 330, 290, 440), fill(1, 690, 190, 60, 40, false, 18), line(4, 800, 310, 920, 350, 800, 380), line(4, 805, 330, 890, 350), ring(0, 720, 310, 12), ring(0, 400, 590, 130, 80, 0.2, 3), line(4, 370, 810, 370, 940, 450, 940), line(4, 540, 800, 540, 940, 620, 940), line(1, 760, 430, 770, 480, 740, 440)], // prettier-ignore
      mango: [fill(3, 500, 330, 330, 230, true), ring(3, 500, 330, 370, 260), fill(5, 500, 760, 45, 170, false), line(0, 440, 590, 430, 940), line(0, 560, 590, 575, 940), ...[[320, 330], [500, 230], [660, 350], [480, 440]].flatMap(([x, y]) => [fill(4, x, y, 42, 60, true, 14), ring(0, x, y, 48, 66)])], // prettier-ignore
      scarecrow: [line(5, 500, 750, 500, 960), fill(2, 500, 610, 130, 130), line(0, 360, 740, 390, 480, 90, 500, 90, 570, 370, 560), line(0, 640, 740, 610, 480, 910, 500, 910, 570, 630, 560), line(4, 90, 500, 20, 470), line(4, 90, 535, 10, 535), line(4, 90, 570, 20, 600), line(4, 910, 500, 980, 470), line(4, 910, 535, 990, 535), line(4, 910, 570, 980, 600), line(0, 360, 745, 640, 745), ring(0, 500, 340, 130), ring(0, 450, 320, 12), ring(0, 550, 320, 12), ring(1, 500, 350, 70, 60, 0.4, 2.7), fill(5, 500, 140, 90, 70), line(0, 290, 220, 710, 220), line(0, 390, 215, 420, 60, 580, 60, 610, 215)], // prettier-ignore
      laundry: [line(5, 60, 950, 60, 180), line(5, 940, 950, 940, 180), ring(0, 500, 180, 440, 90, 3.14, 0), fill(1, 260, 410, 100, 110), line(0, 150, 260, 370, 270, 400, 640, 300, 640, 260, 440, 210, 640, 120, 640, 150, 260), fill(2, 600, 480, 90, 190), line(0, 500, 275, 420, 400, 490, 450, 490, 690, 710, 690, 710, 450, 780, 400, 700, 275), line(4, 830, 240, 830, 420, 900, 450, 900, 230)], // prettier-ignore
      carabao: [fill(5, 480, 850, 420, 70, true), fill(0, 340, 610, 220, 130, true, 26), ring(0, 340, 610, 270, 190), ring(0, 710, 560, 130, 180), line(0, 610, 450, 500, 420, 440, 330, 440, 230, 490, 150, 505, 250, 550, 320, 650, 375), line(0, 810, 450, 920, 420, 980, 330, 980, 230, 930, 150, 915, 250, 870, 320, 770, 375), ring(0, 660, 510, 12), ring(0, 760, 510, 12), ring(1, 710, 660, 85, 55), ring(0, 680, 660, 8), ring(0, 740, 660, 8), line(0, 90, 540, 30, 640, 50, 760)], // prettier-ignore
      kubo: [line(5, 220, 740, 220, 950), line(5, 500, 740, 500, 950), line(5, 780, 740, 780, 950), fill(4, 300, 600, 110, 130), fill(5, 500, 270, 190, 170), line(0, 170, 460, 170, 740, 830, 740, 830, 460), line(0, 40, 470, 270, 340, 350, 80, 650, 80, 730, 340, 960, 470, 40, 470), ring(0, 610, 610, 90), ring(0, 575, 610, 28), ring(0, 645, 610, 28), ring(1, 610, 655, 35, 20, 0.2, 2.9), ring(0, 610, 495, 40, 30)], // prettier-ignore
      hay: [fill(4, 500, 520, 320, 300, true, 24), ring(5, 500, 520, 350, 330), ring(5, 500, 520, 230, 215), ring(5, 500, 520, 110, 100), line(4, 170, 830, 60, 930), line(4, 230, 870, 170, 960), line(4, 800, 850, 900, 940)], // prettier-ignore
    };

  const HAY = -1, // instead of the number of a place
    MOST = 16, // faces
    REACH = 132, // from the tractor's middle to a place's
    MID = [560, 450], // left of the 3-2-1,
    MUD = [[395, 455, 1.15], [800, 300, 0.9], [815, 610, 1], [1205, 455, 1.15]],
    // Twice as many as there seem to be: the second half comes when the first is gone.
    HAYS = [[480, 440], [700, 330], [900, 480], [1130, 380], [1340, 460], [1180, 610], [800, 640], [400, 600], [1480, 330], [1200, 700], [780, 760], [800, 420], [1080, 540], [1500, 560], [400, 330], [330, 780]], // prettier-ignore
    RAIN = 30, // seconds until it comes
    HOME = 11, // before that they have to go home, with what they have
    SHOWN = 2.2; // seconds that somebody who got points stands there

  const kinds = {
    field1: { r: 175, under: true, svg: '<rect x="8" y="26" width="84" height="48" rx="7" fill="#a8743c"/>' + path('M12 34h76M12 44h76M12 54h76M12 64h76', 'none', 3, '#8a5a2b') + path('M16 32v-5M30 32v-5M44 32v-5M58 32v-5M72 32v-5M84 32v-5M22 52v-5M36 52v-5M50 52v-5M64 52v-5M78 52v-5', 'none', 3.4, '#5cb542') }, // prettier-ignore
    tufts: { r: 60, under: true, svg: path('M20 60l-6-14M20 60v-18M20 60l7-13M66 38l-6-12M66 38v-16M66 38l7-12M60 86l-5-10M60 86v-14M60 86l6-10', 'none', 4, '#5aa638') }, // prettier-ignore
    track: { r: 20, under: true, svg: '<rect x="22" y="14" width="56" height="24" rx="8" fill="#5f8f38"/><rect x="22" y="62" width="56" height="24" rx="8" fill="#5f8f38"/>' }, // prettier-ignore
    mud: { r: 100, under: true, svg: path('M50 22q20-8 28 6q18 4 16 22q2 18-18 20q-12 14-28 6q-20 6-28-8q-18-6-14-22q0-18 20-18q8-10 24-6z', '#7a4c22', 3, '#5b3514') + oval(38, 42, 10, 5, '#a9743d', 0) + oval(64, 60, 13, 5, '#a9743d', 0) + oval(66, 36, 5, 3, '#a9743d', 0) }, // prettier-ignore
    flower: { picture: 'flower', r: 22 },
    light: { r: 330, svg: '<path d="M54 50L98 26V74z" fill="#fff2a0" fill-opacity=".2"/><path d="M54 50L94 34V66z" fill="#fff2a0" fill-opacity=".25"/>' }, // prettier-ignore
    eyes: { r: 44, svg: oval(34, 50, 14, 19, '#fff', 0) + oval(66, 50, 14, 19, '#fff', 0) + oval(38, 53, 6, 9, '#141031', 0) + oval(70, 53, 6, 9, '#141031', 0) }, // prettier-ignore
    chain: { r: 9, shape: 'ball', color: '#9aa0b0' },
    tractor0: { r: 112, svg: tractor(0) },
    tractor1: { r: 112, svg: tractor(30) },
    wagon0: { r: 142, svg: wagon(0) },
    wagon1: { r: 142, svg: wagon(30) },
    dirt: { r: 112, svg: [[24, 52, 6], [44, 60, 5], [66, 47, 6], [86, 62, 5], [58, 64, 4], [30, 10, 4], [74, 56, 3]].map(([x, y, r]) => oval(x, y, r * 1.2, r, '#7a4c22', 0)).join('') }, // prettier-ignore
    puff: { r: 22, shape: 'cloud', secs: 0.9 },
    chicken: { picture: 'chicken', r: 34 },
    duck: { picture: 'duck', r: 36 },
    hat: { picture: 'hat', r: 40 },
    heart: { picture: 'heart', r: 32 },
    bale: { picture: 'bale', r: 44 },
    mango: { r: 24, falls: 700, secs: 0.75, svg: oval(50, 52, 26, 36, '#ffb52e', 5) + path('M50 16q4-10 14-8', 'none', 5, '#3c7a2a') },
    pants: { r: 44, svg: `<g transform="translate(26 8) scale(2.4 3)">${path(pants, '#ff5d8f', 1.4)}${[[5, 6], [14, 8], [2, 16], [18, 18]].map(([x, y]) => oval(x, y, 1.9, 1.6, '#fff', 0)).join('')}</g>` }, // prettier-ignore
    slipper: { r: 34, svg: path('M14 62q-6-18 14-20q16-1 30 3q26 0 28 15q-2 14-28 12q-36 4-44-10z', '#35b8a6', 4) + path('M62 60q-4-16-22-18M62 60q-12 8-24 12', 'none', 6, '#ff5d8f') }, // prettier-ignore
    down: { r: 26, svg: path('M34 8h32v38h20L50 90L14 46h20z', '#ffd23f', 6) },
    rain: { r: 170, svg: path('M20 8l-6 20M48 2l-6 20M80 12l-6 20M32 40l-6 20M64 36l-6 20M92 46l-6 20M16 72l-6 20M50 70l-6 20M78 74l-6 20', 'none', 1.8, '#cfeaff') }, // prettier-ignore
    gloom: { r: 120, svg: path('M22 70q-18 0-18-15t17-15q2-17 20-17q14 0 19 12q6-5 14-2q9 3 8 12q14 1 14 13t-14 12z', '#5b6478', 2, '#434a5c') }, // prettier-ignore
  };
  for (const [i, p] of PLACES.entries()) {
    kinds[p.name + 'At'] = { r: 98, svg: p.svg(false), place: i };
    kinds[p.name + 'Hit'] = { r: 98, svg: p.svg(true), place: i };
  }
  // The real ones depend on who's here: see tv.
  for (let i = 0; i < MOST; i++) {
    kinds['face' + i] = { r: 40, picture: 'bunny', color: '#888888' };
    kinds['dot' + i] = { r: 10, shape: 'ball', color: '#888888' };
  }
  const ICONS = 'cat crown fish flower gem ghost rocket star tree'.split(' '),
    NAMES = Object.keys(kinds),
    faceNo = (c, id) => c.players.findIndex(p => p.id === id);

  // ---- where the tractor goes
  const pushes = (g, b) => Math.hypot(b.ix, b.iy) > 0.15,
    busy = (g, b, secs) => b.last != null && g.t - b.last < secs,
    // How hard somebody pulls: at the wheel nearly as hard as half of the others together, and small children always twice as hard.
    pull = (c, b) => {
      const p = c.byId(b.id);
      return Math.max(p && p.little ? 2 : 1, c.g.rig.cab === b.id ? 1.5 + field.people(c).length * 0.4 : 1);
    };
  function drive(c, dt) {
    const { g } = c,
      { rig } = g;
    let x = 0,
      y = 0,
      all = 0;
    for (const b of field.people(c)) {
      const on = pushes(g, b),
        k = Math.min(1, dt / 0.9);
      if (on) b.last = g.t;
      b.ex = (b.ex || 0) + (b.ix - (b.ex || 0)) * k;
      b.ey = (b.ey || 0) + (b.iy - (b.ey || 0)) * k;
      if (!on) continue;
      const w = pull(c, b);
      x += b.ix * w;
      y += b.iy * w;
      all += w;
    }
    let vx = 0,
      vy = 0;
    if (all) {
      const m = Math.hypot(x, y) / all, // 1: everybody the same way
        a = (m > 0.06 ? Math.atan2(y, x) : Math.atan2(rig.vy, rig.vx)) + Math.sin(g.t * 2.6) * 0.35 * (1 - m),
        few = g.fin ? 1 : Math.min(1, 0.4 + 0.12 * field.people(c).length), // or they'd be everywhere at once
        fast = (210 + 330 * m) * few * (rig.inMud ? 0.5 : 1);
      vx = Math.cos(a) * fast;
      vy = Math.sin(a) * fast;
      rig.m = m;
      const turbo = m > 0.93 && field.people(c).filter(b => pushes(g, b)).length > 1;
      if (turbo && !rig.turbo && !(g.t - rig.tooted < 4)) {
        rig.tooted = g.t;
        field.sound(c, 'toot');
        field.burst(c, { x: rig.x - rig.face * 90, y: rig.y + 50 }, '#ffd23f', 18);
      }
      rig.turbo = turbo;
    }
    const k = 1 - Math.exp(-dt / 0.3);
    rig.vx += (vx - rig.vx) * k;
    rig.vy += (vy - rig.vy) * k;
    const X = Math.max(130, Math.min(1470, rig.x + rig.vx * dt)),
      Y = Math.max(185, Math.min(750, rig.y + rig.vy * dt)),
      went = Math.hypot(X - rig.x, Y - rig.y);
    rig.x = X;
    rig.y = Y;
    rig.far += went;
    g.drove = (g.drove || 0) + went;
    if (Math.abs(rig.vx) > 50) rig.face = Math.sign(rig.vx);
    // Where it was a while ago: who pulled the way it went?
    rig.ox += (rig.x - rig.ox) * Math.min(1, dt / 1.2);
    rig.oy += (rig.y - rig.oy) * Math.min(1, dt / 1.2);
    // The wagon hangs behind it.
    const dx = rig.wx - rig.x,
      dy = rig.wy - rig.y,
      far = Math.hypot(dx, dy) || 1,
      long = 235 - (90 * Math.abs(dy)) / far;
    rig.wx = rig.x + (dx / far) * long;
    rig.wy = rig.y + (dy / far) * long;
    if (Math.abs(rig.x - rig.wx) > 40) rig.wface = Math.sign(rig.x - rig.wx);

    if (rig.far - (rig.marked || 0) > 75) {
      rig.marked = rig.far;
      const marks = field.things(c, 'track');
      if (marks.length >= (field.people(c).length > 7 ? 3 : 7)) marks[0].gone = true;
      field.add(c, 'track', { x: rig.wx, y: rig.wy + 62 });
    }
    if (went && field.every(c, 'puff', 0.55))
      field.add(c, 'puff', { x: rig.x + rig.face * 68, y: rig.y - 95, vx: -rig.vx * 0.2, vy: -70 });
  }

  // ---- who's at the wheel: everybody in turn, if they push at all
  function shifts(c) {
    const { g } = c,
      { rig } = g,
      ids = c.here.map(p => p.id).filter(id => g.b[id]),
      now = g.b[rig.cab],
      secs = ids.length > 5 ? 4 : 5;
    if (now && g.t - rig.since < (busy(g, now, 1.8) ? secs : 1.8)) return;
    const at = c.here.findIndex(p => p.id === rig.cab),
      order = [...c.here.slice(at + 1), ...c.here.slice(0, at + 1)].map(p => p.id).filter(id => ids.includes(id)),
      next = order.find(id => busy(g, g.b[id], 2.5)) || (now ? rig.cab : order[0]);
    rig.since = g.t;
    if (!next || next === rig.cab) return;
    rig.cab = next;
    field.sound(c, 'hop');
  }

  // Their phone shows something new, so the joystick is another one, and the thumb has to push again. What the old one still had on its way
  // doesn't count: the new one begins by saying that it's in the middle (input). A small child's phone stays the same, and so does the push.
  function letGo(c, b) {
    const p = c.byId(b.id);
    if (p && p.little) return;
    b.ix = b.iy = b.ex = b.ey = 0;
    b.stale = c.g.t + 1;
  }

  // ---- the places
  const spot = (c, i) => field.things(c).find(o => kinds[o.kind].place === i),
    isHit = o => o.kind.endsWith('Hit');
  // Another secret: not too close, and not what somebody else has, if possible.
  function wish(c, id) {
    const { g } = c,
      { rig } = g,
      far = PLACES.map((p, i) => i).filter(i => i !== g.goals[id] && Math.hypot(PLACES[i].at[0] - rig.x, PLACES[i].at[1] - rig.y) > 430), // prettier-ignore
      free = far.filter(i => !Object.values(g.goals).includes(i));
    g.goals[id] = any(free.length ? free : far);
  }
  function visit(c, o, i) {
    const { g } = c,
      { rig } = g,
      p = PLACES[i];
    o.kind = p.name + 'Hit';
    o.hit = g.t;
    field.sound(c, p.sound);
    field.burst(c, { x: o.x, y: o.y - 20 }, p.bits, 18);
    rig.gift = { kind: p.gift, until: g.t + 7 };
    if (p.name === 'pond') rig.dirty = false;
    if (p.name === 'mango') for (const x of [-60, 5, 55]) field.add(c, 'mango', { x: o.x + x, y: o.y - 40, vx: x * 2, vy: -150 });
    if (p.name === 'chickens') for (const h of field.things(c, 'chicken')) h.scared = g.t + 1.6;
    if (p.name === 'kubo') field.add(c, 'slipper', { x: o.x + 60, y: o.y - 60, throw: g.t }); // never make Lola angry
  }
  function places(c) {
    const { g } = c,
      { rig } = g,
      people = field.people(c);
    PLACES.forEach((p, i) => {
      const o = spot(c, i);
      if (!o) return;
      const near = Math.hypot(o.x - rig.x, o.y - rig.y) < REACH;
      if (near && !isHit(o) && !o.near) visit(c, o, i);
      else if (isHit(o) && g.t - o.hit > 2.6 && !near) o.kind = p.name + 'At';
      o.near = near;
      // It jumps, and the scarecrow can't stop turning.
      const k = isHit(o) ? Math.max(0, 1 - (g.t - o.hit) / 0.9) : 0;
      o.y = p.at[1] - Math.abs(Math.sin((g.t - o.hit) * 10)) * 34 * k;
      o.size = 1 + 0.12 * k;
      o.vx = p.name === 'scarecrow' && k && Math.sin((g.t - o.hit) * 16) < 0 ? -0.001 : 0;
      if (!near || g.fin) return;
      const wx = p.at[0] - rig.ox,
        wy = p.at[1] - rig.oy,
        far = Math.hypot(wx, wy) || 1,
        there = people.filter(b => g.goals[b.id] === i && busy(g, b, 4));
      if (!there.length) return;
      const help = people.filter(b => !there.includes(b) && (b.ex * wx + b.ey * wy) / far > 0.4);
      there.forEach((b, k) => {
        award(c, g.gain, b.id, 100);
        g.cheers.push({ id: b.id, at: g.t, n: '+100', x: p.at[0], y: p.at[1] - 10, k, of: there.length, away: rig.x < p.at[0] ? 1 : -1 });
        g.reached = (g.reached || 0) + 1;
      });
      for (const b of help) {
        award(c, g.gain, b.id, 50);
        g.helped[b.id] = (g.helped[b.id] || 0) + 1;
        b.glad = g.t;
        field.float(c, seat(c, b.id) || rig, '+50', '#ffd23f');
      }
      field.sound(c, there.length > 1 ? 'hooray' : 'ding');
      for (const b of there) {
        const q = c.byId(b.id);
        field.burst(c, { x: p.at[0], y: p.at[1] - 60 }, q ? q.color : '#ffd23f', 26);
        wish(c, b.id);
        letGo(c, b);
      }
      if (there.some(b => b.id === rig.cab)) rig.since = -99; // the next one's turn
    });
    g.cheers = g.cheers.filter(x => g.t - x.at < SHOWN && c.byId(x.id));
  }
  function animals(c, dt) {
    const { g } = c,
      { rig } = g;
    field.things(c, 'chicken').forEach((h, i) => {
      const home = { x: PLACES[2].at[0] + [-125, 118, -70, 85][i % 4], y: PLACES[2].at[1] + [40, 62, 98, 112][i % 4] };
      if (h.scared > g.t || field.far(h, rig) < 150) {
        field.flee(h, rig, 420);
        h.vx += Math.sin(g.t * 20 + i) * 90;
      } else if (field.far(h, home) > 45) field.head(h, home.x - h.x, home.y - h.y, 150);
      else field.wander(c, h, 40);
      h.x = Math.max(60, Math.min(1540, h.x));
      h.y = Math.max(110, Math.min(840, h.y));
    });
    for (const s of field.things(c, 'slipper')) {
      const k = (g.t - s.throw) / 0.7;
      field.head(s, rig.x - s.x, rig.y - 60 - s.y, 620 - 300 * Math.sin(Math.min(1, k) * 3));
      if (k < 1.6 && field.far(s, rig) > 80) continue;
      s.gone = true;
      field.sound(c, 'bonk');
      field.burst(c, s, '#ff5d8f', 10);
    }
    const inMud = field.things(c, 'mud').some(m => Math.hypot(m.x - rig.x, m.y - rig.y - 60) < 95 * m.size);
    if (inMud && !rig.inMud) field.sound(c, 'splat');
    rig.inMud = inMud;
    if (inMud) {
      rig.dirty = true;
      if (field.every(c, 'spatter', 0.35)) field.burst(c, { x: rig.x - rig.face * 60, y: rig.y + 70 }, '#7a4c22', 10);
    }
  }

  // ---- the hay, together
  const left = g => RAIN - (g.t - g.fin.at);
  const moreHay = (c, from) => HAYS.slice(from, from + 8).forEach(([x, y]) => field.add(c, 'bale', { x, y }));
  function startHay(c) {
    const { g } = c;
    g.fin = { at: g.t, got: 0, of: HAYS.length };
    g.cheers = [];
    for (const kind of ['mud', 'mango', 'slipper']) for (const o of field.things(c, kind)) o.gone = true;
    moreHay(c, 0);
    for (const id of Object.keys(g.goals)) g.goals[id] = HAY;
    for (const b of field.people(c)) letGo(c, b);
    field.backdrop(c, '#6f9460');
    field.sound(c, 'boom');
  }
  function hay(c) {
    const { g } = c,
      { rig, fin } = g;
    if (fin.home || g.step > 1) return;
    for (const o of field.things(c, 'bale')) {
      if (field.far(o, { x: rig.x, y: rig.y + 30 }) > 125 && field.far(o, { x: rig.wx, y: rig.wy + 30 }) > 105) continue;
      o.gone = true;
      fin.got++;
      for (const b of field.people(c)) award(c, g.gain, b.id, 10);
      field.sound(c, 'pop');
      field.burst(c, o, '#ffe08a', 16);
      field.float(c, o, '+10', '#ffd23f');
    }
    if (fin.got === 8 && !fin.more && !fin.back) {
      fin.more = true;
      moreHay(c, 8);
      field.sound(c, 'boing');
    }
    if (!fin.back && (fin.got === fin.of || left(g) < HOME)) {
      fin.back = g.t;
      for (const id of Object.keys(g.goals)) g.goals[id] = 0;
      for (const b of field.people(c)) letGo(c, b);
      field.sound(c, 'whistle');
      for (const o of field.things(c, 'bale')) o.faint = true;
    }
    field.countdown(c, left(g));
    if (!fin.back || Math.hypot(PLACES[0].at[0] - rig.x, PLACES[0].at[1] - rig.y) > REACH + 25) return;
    fin.home = g.t;
    g.left = null;
    for (const b of field.people(c)) award(c, g.gain, b.id, 100);
  }
  function startParty(c) {
    const { g } = c;
    g.left = null;
    g.fin.party = g.t;
    field.sound(c, g.fin.home ? 'hooray' : 'sad');
    if (g.fin.home) field.backdrop(c, '#b4e86a');
    else field.sound(c, 'splash');
  }

  const field = arena({
    back: '#8ccf5a',
    kinds,
    hint: t('Pull the tractor there!'),
    feel: { travel: 40, follow: true },
    place: (c, p, i) => ({ x: MID[0] + i, y: MID[1] }),
    step(c, dt) {
      const { g } = c;
      for (const p of c.here) if (g.b[p.id] && g.goals[p.id] == null) {
        if (g.fin) g.goals[p.id] = g.fin.back ? 0 : HAY;
        else wish(c, p.id);
      } // prettier-ignore
      if (g.fin && g.fin.party != null) {
        if (g.fin.home && field.every(c, 'bang', 0.45)) {
          field.burst(c, { x: 200 + Math.random() * 1200, y: 150 + Math.random() * 400 }, any(['#ff5d8f', '#ffd23f', '#4dc3ff', '#4be08a']), 30);
          field.sound(c, 'pop');
        }
        if (!g.fin.home && field.every(c, 'drip', 0.9)) field.sound(c, any(['splash', 'quack']));
        return;
      }
      if (!g.fin || !g.fin.home) {
        drive(c, dt);
        shifts(c);
      }
      places(c);
      animals(c, dt);
      if (g.fin) hay(c);
    },
  });

  // ---- what's to be seen of all that: rows for a frame, made anew each time
  const WIDE = 2.3 * kinds.wagon0.r,
    BIG = 2.3 * kinds.tractor0.r;
  // Who sits where on the wagon, and how big
  function seats(c) {
    const { g } = c,
      { rig } = g,
      riders = c.here.filter(p => g.b[p.id] && p.id !== rig.cab),
      n = riders.length,
      rows = n > 4 ? 2 : 1,
      per = Math.ceil(n / rows),
      size = n > 8 ? 0.72 : per > 3 ? 0.84 : 1,
      apart = Math.min(92 * size, 236 / Math.max(1, per)),
      out = {};
    riders.forEach((p, i) => {
      const b = g.b[p.id],
        row = Math.floor(i / per),
        many = row ? n - per : per,
        hop = g.t - b.glad < 0.8 ? Math.abs(Math.sin((g.t - b.glad) * 8)) * 34 : 0,
        rock = Math.sin(rig.far / 26 + i * 1.7) * 3;
      out[p.id] = {
        x: rig.wx + ((i % per) - (many - 1) / 2) * apart - rig.wface * WIDE * 0.06,
        y: rig.wy - 26 * size - (rows > 1 && !row ? 58 * size : 0) - hop + rock + (b.ey || 0) * 6,
        size,
        row,
      };
    });
    return out;
  }
  const seat = (c, id) => seats(c)[id];
  function picture(c, f) {
    const { g } = c,
      { rig, fin } = g,
      no = name => NAMES.indexOf(name),
      row = (id, kind, x, y, size = 1, flip = 0, faint = 0, word) =>
        [id, Math.round(x), Math.round(y), no(kind), flip ? 1 : 0, Math.round(size * 100), faint ? 1 : 0].concat(word == null ? [] : [word]), // prettier-ignore
      dark = g.night && !fin,
      party = fin && fin.party != null,
      o = [],
      b = [],
      ground = [],
      up = [];
    // At night only what's near the light can be seen, and eyes.
    for (const r of f.o) {
      const kind = kinds[NAMES[r[3]]],
        lit = Math.hypot(r[1] - rig.x - rig.face * 120, r[2] - rig.y) < 330;
      if (dark && !lit && NAMES[r[3]] !== 'puff') {
        if (kind.place != null) {
          if ((g.t * 0.6 + kind.place * 0.37) % 1 > 0.12) up.push(row('e' + kind.place, 'eyes', r[1], r[2] - 10));
          continue;
        }
        r[6] = 1;
      }
      (kind.under ? ground : o).push(r);
    }
    if (dark) ground.push(row('light', 'light', rig.x + rig.face * 60, rig.y + 5, 1, rig.face < 0));
    // The wagon with everybody on it, the tractor, and what hangs on it
    const turn = Math.floor(rig.far / 38) % 2,
      bump = Math.sin(rig.far / 19) * (rig.inMud ? 7 : 2.5),
      sits = seats(c),
      face = (id, p, [x, y, size]) => {
        const i = faceNo(c, p);
        if (i < 0 || i >= MOST) return [];
        const it = row(id, 'face' + i, x, y, size);
        // These icons are also pictures, which come without the ball in somebody's color.
        return ICONS.includes(c.players[i].icon) ? [row('u' + id, 'dot' + i, x, y, size * 4), row(id, 'face' + i, x, y, size * 0.78)] : [it];
      },
      bales = fin ? Math.ceil(fin.got / 2) : 0,
      back = [],
      front = [];
    for (let i = 0; i < bales; i++)
      back.push(row('hay' + i, 'bale', rig.wx + ((i % 4) - 1.5) * 66 - rig.wface * 16, rig.wy - (party ? 20 : c.here.length > 5 ? 110 : 70) - Math.floor(i / 4) * 62, 0.8)); // prettier-ignore
    if (!party) {
      for (const [id, s] of Object.entries(sits)) back.push(...face('r' + id, id, [s.x, s.y, s.size]));
      for (const p of c.here)
        if (sits[p.id] && !busy(g, g.b[p.id], 7) && g.t > 7) {
          const r = back.find(x => x[0] === 'r' + p.id);
          if (r) r.push('z z');
        }
    }
    back.push(row('wagon', 'wagon' + turn, rig.wx, rig.wy - bump * 0.6, 1, rig.wface < 0));
    front.push(row('tractor', 'tractor' + turn, rig.x, rig.y - bump, 1, rig.face < 0));
    if (rig.dirty) front.push(row('dirt', 'dirt', rig.x, rig.y - bump, 1, rig.face < 0));
    if (rig.gift && rig.gift.until > g.t && !party)
      front.push(row('gift' + rig.gift.kind, rig.gift.kind, rig.x + rig.face * 0.3 * BIG, rig.y - 42 - bump * 2, rig.gift.kind === 'mango' ? 1.4 : 1, rig.face < 0)); // prettier-ignore
    const chain = [0.42, 0.58].map((k, i) =>
      row('chain' + i, 'chain', rig.x + (rig.wx - rig.x) * k, rig.y + 48 + (rig.wy - rig.y) * k)
    );
    o.push(...chain, ...(rig.wy > rig.y ? [...front, ...back] : [...back, ...front]));

    // The faces that pull, on their way out from the tractor. The bigger, the harder; next to each other when they want the same.
    if (!party && !(fin && fin.home)) {
      const list = field
        .people(c)
        .filter(x => pushes(g, x) && faceNo(c, x.id) >= 0 && faceNo(c, x.id) < MOST)
        .map(x => ({ id: x.id, a: Math.atan2(x.iy, x.ix), size: Math.min(1.2, 0.72 + 0.16 * (pull(c, x) - 1)) }))
        .sort((p, q) => p.a - q.a);
      for (let pass = 0; pass < 6 && list.length > 1; pass++)
        list.forEach((p, i) => {
          const q = list[(i + 1) % list.length],
            gap = (((q.a - p.a) % 6.2832) + 6.2832) % 6.2832,
            need = (p.size + q.size) * 0.2;
          if (gap >= need || (list.length === 2 && i && gap > 3.1416)) return;
          p.a -= (need - gap) / 2;
          q.a += (need - gap) / 2;
        });
      // Not on top of those on the wagon, so behind it instead, and not on each other.
      const size = list.length > 5 ? 0.86 : 1,
        onWagon = (x, y) => Math.abs(x - rig.wx) < 190 && y > rig.wy - 175 && y < rig.wy + 95,
        inside = p => {
          p.x = Math.max(45, Math.min(1555, p.x));
          p.y = Math.max(45, Math.min(855, p.y));
        };
      for (const p of list) {
        let r = 205 + Math.sin(g.t * 9 + faceNo(c, p.id)) * 5;
        while (r < 460 && onWagon(rig.x + Math.cos(p.a) * r, rig.y - 5 + Math.sin(p.a) * r)) r += 15;
        p.size *= size;
        p.x = rig.x + Math.cos(p.a) * r;
        p.y = rig.y - 5 + Math.sin(p.a) * r;
        inside(p);
      }
      for (let pass = 0; pass < 8; pass++)
        list.forEach((p, i) => {
          for (const q of list.slice(i + 1)) {
            const far = Math.hypot(q.x - p.x, q.y - p.y) || 1,
              by = (p.size + q.size) * 41 - far;
            if (by <= 0) continue;
            const x = ((q.x - p.x) / far) * by * 0.5,
              y = ((q.y - p.y || 1) / far) * by * 0.5;
            p.x -= x;
            p.y -= y;
            q.x += x;
            q.y += y;
            inside(p);
            inside(q);
          }
        });
      for (const p of list) {
        const n = faceNo(c, p.id),
          x = p.x - rig.x,
          y = p.y - rig.y + 5,
          far = Math.hypot(x, y) || 1;
        for (const [k, back] of list.length > 5 ? [[1, 52]] : [[0, 87], [1, 53]]) up.push(row('d' + k + p.id, 'dot' + n, p.x - (x / far) * back * p.size, p.y - (y / far) * back * p.size, 0.9 + k * 0.5)); // prettier-ignore
        up.push(...face('p' + p.id, p.id, [p.x, p.y, p.size]));
      }
    }
    // A small child's place is no secret: everybody can help.
    if (!fin)
      for (const p of c.here) {
        const at = p.little && PLACES[g.goals[p.id]];
        if (!at) continue;
        const y = at.at[1] - 100 + Math.sin(g.t * 5) * 8;
        up.push(row('l' + p.id, 'down', at.at[0], y), ...face('m' + p.id, p.id, [at.at[0], y - 52, 1.05]));
      }
    if (fin && fin.back && !fin.home) up.push(row('home', 'down', PLACES[0].at[0], PLACES[0].at[1] - 120 + Math.sin(g.t * 7) * 14, 1.7)); // prettier-ignore
    // The rain: a cloud that comes closer, and then drops
    if (fin && !(party && fin.home)) {
      const k = party ? 1 : Math.max(0, 1 - left(g) / RAIN);
      for (let i = 0; i < 4; i++) up.push(row('g' + i, 'gloom', 1750 - 1500 * k * (0.55 + 0.15 * i) + i * 60, 70 + (i % 2) * 40)); // prettier-ignore
      const drops = party ? 8 : left(g) < 5 ? 3 : 0;
      for (let i = 0; i < drops; i++) {
        const fall = (g.t * 1.6 + i * 0.29) % 1;
        up.push(row('rain' + i + '.' + Math.floor(g.t * 1.6 + i * 0.29), 'rain', 100 + ((i * 467) % 1500) - fall * 90, -100 + fall * 1100));
      }
    }

    // Somebody with their name: who's at the wheel, and who just got points
    const person = (id, x, y, size, tag, ringed) => b.push([id, Math.round(x), Math.round(y), ringed || 0, 0, Math.round(size * 100), -1, tag]); // prettier-ignore
    if (party) {
      const n = c.here.length,
        per = Math.ceil(n / (n > 5 ? 2 : 1));
      c.here.forEach((p, i) => {
        const x = g.b[p.id];
        if (!x) return;
        const r = Math.floor(i / per),
          many = r ? n - per : per,
          jump = Math.max(0, Math.sin((g.t - fin.party) * 7 + i * 0.9)) * (fin.home ? 45 : 12) + (g.t - x.hop < 0.4 ? Math.sin(((g.t - x.hop) / 0.4) * 3.14) * 80 : 0); // prettier-ignore
        person(p.id, 800 + ((i % per) - (many - 1) / 2) * Math.min(260, 1300 / per), (n > 5 ? 390 : 500) + r * 265 - jump, 1.3, g.gain[p.id] ? '+' + g.gain[p.id] : '', fin.home && '#ffd23f'); // prettier-ignore
      });
    } else {
      const shows = new Set();
      for (const x of g.cheers) {
        if (shows.has(x.id)) continue;
        shows.add(x.id);
        const per = Math.min(4, x.of),
          wide = ((per - 1) * 135) / 2,
          mid = Math.max(80 + wide, Math.min(1520 - wide, x.x + x.away * (105 + wide))),
          up = Math.abs(Math.sin((g.t - x.at) * 6)) * 45 * Math.max(0, 1 - (g.t - x.at) / 1.6);
        person(x.id, mid + (x.k % 4) * 135 - wide, x.y - 5 - up + Math.floor(x.k / 4) * 125, 1.15, x.n, '#ffd23f');
      }
      const s = { x: rig.x - rig.face * 0.125 * BIG, y: rig.y - 0.2 * BIG - bump };
      if (g.b[rig.cab] && !shows.has(rig.cab)) person(rig.cab, s.x, s.y, 0.84, '');
      else if (g.b[rig.cab]) o.push(...face('r' + rig.cab, rig.cab, [s.x, s.y, 1]));
    }
    // An old TV can't draw more than this: what's only for looks goes first.
    let rows = [...ground, ...o, ...up];
    for (const what of [/^track/, /^puff/, /^tufts/, /^dot.*d/, /^flower/, /^field/, /^chain/])
      if (rows.length + b.length > 70) rows = rows.filter(r => !what.test(NAMES[r[3]] + ' ' + String(r[0])[0]));
    return { ...f, o: rows, b };
  }

  const NEWS = ['Everybody pulls', 'Mud!', 'Lights on, it’s night!'],
    title = (c, p) => {
      const at = c.g.goals[p.id];
      if (at === HAY) return t('All together: get the hay!');
      return t(c.g.fin ? 'Home! To the barn!' : PLACES[at].text);
    };
  const game = rounds({
    total: 3,
    secs: 40,
    begin(c) {
      const { g } = c;
      field.begin(c);
      Object.assign(g, { goals: {}, cheers: [], helped: g.helped || {}, fin: null, drove: 0, night: g.n === 3 });
      g.rig = { x: MID[0] + 60, y: MID[1], vx: 0, vy: 0, face: 1, wx: MID[0] - 175, wy: MID[1], wface: 1, ox: MID[0], oy: MID[1], far: 0, since: 0, cab: null }; // prettier-ignore
      // Somebody else begins at the wheel each round.
      g.rig.cab = c.here.length ? c.here[(g.n - 1) % c.here.length].id : null;
      field.add(c, 'field1', { x: 800, y: 130 });
      field.add(c, 'field1', { x: 800, y: 790 });
      for (const [x, y] of [[330, 450], [1290, 440], [640, 520], [980, 380]]) field.add(c, 'tufts', { x, y });
      if (g.n === 2) for (const [x, y, size] of MUD) field.add(c, 'mud', { x, y, size });
      PLACES.forEach((p, i) => field.add(c, p.name + 'At', { x: p.at[0], y: p.at[1], hit: -9 }));
      for (const [x, y] of [[60, 460], [1540, 450], [400, 800], [1200, 110]]) field.add(c, 'flower', { x, y });
      for (let i = 0; i < 4; i++) field.add(c, 'chicken', { x: 920 + i * 70, y: 270 });
      // Everybody another place, but once, and nobody knows, they all want the same.
      const same = any([0, 1, 4, 5]),
        list = shuffle(PLACES.map((_, i) => i));
      c.here.forEach((p, i) => (g.goals[p.id] = g.n === 2 ? same : list[i % list.length]));
      if (g.night) field.backdrop(c, '#1c2450');
    },
    over: c => c.g.step === 1 && !!c.g.fin.home && c.g.t - c.g.fin.home > 0.6,
    then(c) {
      const { g } = c;
      if (g.n < g.total) return 0;
      if (!g.step) {
        startHay(c);
        return RAIN;
      }
      if (g.step > 1) return 0;
      startParty(c);
      return 5;
    },
    show: 7,
    tv(c) {
      const { g } = c,
        v = field.tv(c),
        all = { ...kinds };
      c.players.slice(0, MOST).forEach((p, i) => {
        all['face' + i] = { r: 40, picture: p.icon, color: p.color };
        all['dot' + i] = { r: 10, shape: 'ball', color: p.color };
      });
      return {
        ...v,
        field: { ...v.field, kinds: all },
        kicker: g.fin
          ? t('Rain is coming! Bring the hay home!')
          : say.join('  ·  ', say('Round {n} of {total}', { n: g.n, total: g.total }), t(NEWS[g.n - 1])),
      };
    },
    phone(c, p) {
      const { g } = c;
      if (g.step > 1) return { title: t(g.fin.home ? 'Hooray! Tap to jump!' : 'Soaking wet! Tap to splash!'), tap: { ...who(p), picture: 'hand' } }; // prettier-ignore
      // Never anything new during a round, or it would take the joystick from under a small thumb that stays down. The TV shows the place.
      if (p.little) return { title: t('Drive the tractor!'), ...field.phone(c, p) };
      const at = g.goals[p.id];
      if (at == null) return { title: say('Look at the TV!'), ...field.phone(c, p) };
      return { title: title(c, p), drawing: at === HAY ? sketch.hay : sketch[PLACES[at].name], ...field.phone(c, p) };
    },
    title(c) {
      const { g } = c,
        n = Math.round((g.drove || 0) / 40);
      if (g.fin && g.fin.home && g.fin.got > 1) return g.fin.got === g.fin.of ? t('All the hay is home and dry. Hooray!') : t('Home before the rain, with {n} bales!', { n: g.fin.got }); // prettier-ignore
      if (g.fin && g.fin.home) return t('Home and dry! But where’s the hay?');
      if (g.fin) return t('Too late: wet hay and wet pants!');
      return g.n === 2 ? t('{n} meters, and mud everywhere!', { n }) : t('You drove {n} meters. Mostly in circles!', { n });
    },
    after(c) {
      const list = c.players.filter(p => c.g.helped[p.id] > 1).sort((a, b) => c.g.helped[b.id] - c.g.helped[a.id]);
      return list.length ? { lines: [t('{name} helped the others most', { name: list[0].name })] } : {};
    },
  });

  return {
    ...game,
    ...field.parts,
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      return f && c.g.rig ? picture(c, f) : f;
    },
    input(c, p, m) {
      const b = c.g.b && c.g.b[p.id];
      if (m.tap && b) b.hop = c.g.t;
      if (b && b.stale > c.g.t && !m.tap) {
        if (m.x || m.y) return;
        b.stale = 0;
      }
      field.parts.input(c, p, m);
    },
    leave(c, p) {
      field.parts.leave(c, p);
      if (c.g.goals) delete c.g.goals[p.id];
    },
    name: 'One Big Tractor',
    min: 2,
    color: '#c0392b',
    icon: '<circle cx="15" cy="33" r="9"/><circle cx="15" cy="33" r="3"/><circle cx="38" cy="36" r="6"/><path d="M8 23V8h15v14h15q5 0 5 6v4M24 34h8M35 22V12h3M23 22v6"/>',
    blurb: t('All of you, one tractor, eight ideas'),
    legend: [
      { svg: tractor(0) },
      { svg: PLACES[1].svg(false), word: '+100' },
      { svg: PLACES[6].svg(false), word: '+100' },
      { picture: 'bale', word: '+10' },
    ],
    thumb: 'stick',
    rules: [
      { text: t('You all pull one tractor. Push where you want to go!'), pic: 'field' },
      { text: t('Your phone shows your secret place. Get everybody there!'), pic: 'secret' },
      { text: t('Help somebody get there, and you get points too.'), pic: 'heart' },
    ],
    scoring: [
      { n: '+100', what: t('your place') },
      { n: '+50', what: t('you helped') },
    ],
    look: { page: ['#7cc7f2', '#4f9a35'], pattern: 'hills', accent: '#ffd23f', field: 'full', round: 'chip', clock: 'round', players: 'hidden', phone: '#2c4a1c' }, // prettier-ignore
  };
};
