// Who Drives Me? Everybody draws a creature. The drawings come alive and hunt for food, each steered by somebody else, who secretly loves
// one drawing above all: their own. Hugging it gives points, and gives them away. Then everybody guesses who drove theirs, and it all comes
// out. In round 2 you first dress up the one you drove. With only 3 people a robot plays along: otherwise it could be worked out.
//
// The steps of a round (g.step): DRAW, MEET (which one am I?), NAMES (who drew what), CHASE, GUESS, SHOW. A creature is known by who drew it (its artist), and
// g.by says who drives it. People on the field (g.b) are the drivers, but frame() never sends those: only creatures, without their driver.
module.exports = ({ rounds, arena, say, allDone, award, choices, picked, played, late, secretly, shuffle, any, who, drawing, asking }) => {
  const DRAW = 0,
    MEET = 1,
    NAMES = 2,
    CHASE = 3,
    GUESS = 4,
    SHOW = 5;
  const SECS = { draw: 50, dress: 28, meet: 10, names: 3, chase: 40, guess: 20 },
    CAKE = 13, // seconds before the end of the last chase, a cake falls
    BITE = 10, // for the driver, and half of it for the artist
    RUNNER = 50, // the same
    HUG = 50,
    HUGS = 3, // so many are paid
    HOLD = 0.8, // seconds of touching that make a hug
    FOUND = 150,
    HIDDEN = 150,
    ROBO = 'robo',
    SPEED = 470,
    BODY = 78, // from the middle of a creature to where it touches others
    TALL = 126, // and to its edge, both at size 1
    W = 1600,
    MOST = 12;

  // ---- texts: { English: [Taglish, Chinese] }
  const WORDS = {
    'Draw something that can walk!': ['Mag-drawing ng kahit anong nakakalakad!', '画一个会走路的东西！'],
    'An idea: {what}': ['Halimbawa: {what}', '比如：{what}'],
    'You drove this one. Give it a hat, or something silly!': ['Ito ang minaneho mo. Lagyan ng sumbrero o kahit anong kalokohan!', '刚才你开的是它。给它戴顶帽子，或者来点搞笑的！'], // prettier-ignore
    'Your own one: give it a hat, or something silly!': ['Sarili mong drawing: lagyan ng sumbrero o kahit anong kalokohan!', '这是你自己的画：给它戴顶帽子，或者来点搞笑的！'], // prettier-ignore
    'Round 2: dress up the one you drove!': ['Round 2: bihisan ang minaneho ninyo!', '第 2 轮：给你们刚才开的那只打扮一下！'],
    'It’s alive! Make it hop': ['Buhay na! Patalunin mo', '它活了！让它跳一跳'],
    'Which one are you? Look at your phone. Shh!': ['Sino ka diyan? Tingin sa phone. Shh!', '你是哪一只？看手机。嘘！'],
    'You drive this. It’s {name}’s.': ['Ito ang imamaneho mo. Drawing ni {name}.', '你开这只。它是{name}画的。'],
    'Yours is out there: sneak up and hug it!': ['Nandiyan din ang sa iyo: lapitan nang palihim at yakapin!', '你自己的画也在场上：悄悄靠近，抱抱它！'],
    'The name is who DREW it. Who drives it? Shh!': ['Pangalan ng NAG-DRAWING. Sino ang driver?', '名字是画它的人。谁在开？嘘！'],
    'A hug! Was that their own drawing? Hmm…': ['Yakap! Sariling drawing kaya niya ’yon? Hmm…', '抱了一下！那是自己的画吗？嗯……'],
    'Got it!': ['Gets ko!', '明白！'],
    'Eat! And secretly hug your OWN drawing': ['Kain na! Yakapin nang palihim ang SARILING drawing', '快吃！再偷偷抱抱自己的画'],
    'You drive {name}’s. Hug YOURS: push against it!': ['Kay {name} ang minamaneho mo. Yakapin ang SA IYO: itulak!', '你开的是{name}的画。去抱你自己的：顶住它！'], // prettier-ignore
    'Who drove your drawing?': ['Sino ang nagmaneho ng drawing mo?', '谁开了你的画？'],
    'Somebody hugs their own drawing. Yours hugged {a}’s and {b}’s.': ['May yumayakap sa sarili niyang drawing. Niyakap ng drawing mo ang kay {a} at kay {b}.', '有人会抱自己的画。你的画抱过{a}和{b}的画。'], // prettier-ignore
    'Somebody hugs their own drawing. Yours hugged {a}’s.': ['May yumayakap sa sarili niyang drawing. Niyakap ng drawing mo ang kay {a}.', '有人会抱自己的画。你的画抱过{a}的画。'], // prettier-ignore
    'Yours hugged nobody. Just guess!': ['Walang niyakap ang drawing mo. Hulaan mo na lang!', '你的画谁也没抱。随便猜吧！'],
    'Who drove yours? Everybody hugs their OWN!': ['Sino’ng driver? Yakap nila ang SARILING drawing!', '谁开了你的画？大家都爱抱自己的！'], // prettier-ignore
    'You said {name}. We’ll see!': ['Sabi mo si {name}. Tingnan natin!', '你猜是{name}。等着瞧！'],
    'And the drivers were…': ['At ang mga driver ay…', '司机原来是……'],
    'Who was it? Make yours hop': ['Sino kaya? Patalunin ang sa iyo', '到底是谁？让你的画跳一跳'],
    'It was {name}! You knew it': ['Si {name}! Tama ang hula mo', '是{name}！你猜对了'],
    'It was {name}! Did you see that coming?': ['Si {name} pala! Inasahan mo ba ’yon?', '原来是{name}！没想到吧？'],
    'You’re in with the next round. Tap for fun!': ['Kasali ka sa susunod na round. Tap lang muna!', '下一轮你就能玩了。先点着玩！'],
    'You’re a guest: eat!': ['Bisita ka: kain na!', '你是客人：快吃！'],
    'Nobody guessed their driver!': ['Walang nakahula ng driver nila!', '谁也没猜中自己的司机！'],
    'Guessed right: {names}': ['Tama ang hula: {names}', '猜对了：{names}'],
    '{n} of {all} guessed their driver': ['{n} sa {all} ang nakahula ng driver nila', '{all} 人里有 {n} 人猜中了司机'],
    'Best driver: {name} (bites: {bites}, hugs: {hugs})': ['Pinakamagaling na driver: {name} (kagat: {bites}, yakap: {hugs})', '最佳司机：{name}，吃了 {bites} 口，抱了 {hugs} 次'], // prettier-ignore
    'You drove {name}’s, and nobody knew!': ['Ikaw ang driver ng drawing ni {name}, at walang nakaalam!', '你开了{name}的画，没人发现！'],
    'You drove {name}’s, and got caught!': ['Ikaw ang driver ng drawing ni {name}, at nahuli ka!', '你开了{name}的画，被抓到了！'],
    'eating +{n}': ['pagkain +{n}', '吃东西 +{n}'],
    'your drawing ate +{n}': ['kumain ang drawing mo +{n}', '你的画吃了 +{n}'],
    'hugs +{n}': ['yakap +{n}', '抱抱 +{n}'],
    'guessed right +{n}': ['tama ang hula +{n}', '猜对了 +{n}'],
    'not caught +{n}': ['hindi nahuli +{n}', '没被抓到 +{n}'],
    // Ideas
    'a cow on roller skates': ['baka na naka-roller skates', '穿旱冰鞋的奶牛'],
    'a chicken with muscles': ['manok na may muscles', '有肌肉的鸡'],
    'a very, very long dog': ['asong sobrang haba', '特别特别长的狗'],
    'a fish with legs': ['isdang may paa', '长了腿的鱼'],
    'a sleepy monster': ['inaantok na monster', '犯困的怪兽'],
    'a carabao with sunglasses': ['kalabaw na naka-shades', '戴墨镜的水牛'],
    'a banana with feet': ['saging na may paa', '长脚的香蕉'],
    'an angry egg': ['galit na itlog', '生气的鸡蛋'],
    'a jeepney with legs': ['jeepney na may paa', '长腿的吉普尼'],
    'a shark in slippers': ['pating na naka-tsinelas', '穿拖鞋的鲨鱼'],
    'a snail in a hurry': ['kuhol na nagmamadali', '赶时间的蜗牛'],
    'a cat in a dress': ['pusang naka-dress', '穿裙子的猫'],
    'a tractor with a face': ['traktora na may mukha', '有脸的拖拉机'],
    'a house that runs away': ['bahay na tumatakas', '会逃跑的房子'],
    'a cactus that wants a hug': ['cactus na gustong magpayakap', '想要抱抱的仙人掌'],
    'a ghost with a big belly': ['multong malaki ang tiyan', '肚子圆滚滚的鬼'],
    // The rules screen
    'Your drawing runs, and somebody else drives': ['Tatakbo ang drawing mo, iba ang driver', '你的画会跑，开它的是别人'],
    'Draw something that can walk.': ['Mag-drawing ng nakakalakad.', '画一个会走路的东西。'],
    'Somebody else secretly drives it. You drive another one.': ['Iba ang palihim na magmamaneho nito. Iba rin ang imamaneho mo.', '别人偷偷开它。你开另一只。'],
    'Push against your OWN drawing: a hug! But don’t get caught!': ['Itulak ang SARILI mong drawing: yakap ’yon! Pero huwag kang pahuhuli!', '顶住你自己的画：就是抱抱！但别被发现！'], // prettier-ignore
    'a hug with your own drawing, 3 times at most': ['bawat yakap sa sarili mong drawing, hanggang 3', '抱一次自己的画，最多 3 次'],
    'you guess your driver, or nobody guesses you': ['nahulaan mo ang driver mo, o hindi ka nahulaan', '猜中你的司机，或没人猜中你'],
  };
  const TAG = '##drive';
  for (const en of Object.keys(WORDS)) [say.words.tl.ui[en + TAG], say.words.zh.ui[en + TAG]] = WORDS[en];
  const t = (en, values) => {
    if (!WORDS[en]) throw Error('no such text: ' + en);
    return say(en + TAG, values);
  };
  const IDEAS = Object.keys(WORDS).filter(en => /^an? /.test(en) && !/^a (bite|hug)/.test(en));

  // ---- drawings
  const INK = ['#1b1b2f', '#e6194b', '#2f7fff', '#14a44d', '#f7b500', '#8b5a2b'],
    oval = (c, x, y, rx, ry, from = 0, to = 1) => {
      const p = [];
      for (let i = 0; i <= 16; i++) {
        const a = (from + ((to - from) * i) / 16) * 2 * Math.PI;
        p.push(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry));
      }
      return { c, p };
    },
    line = (c, ...p) => ({ c, p }),
    // For whoever drew nothing in time: a potato. And what the robot draws.
    POTATO = [
      oval(5, 500, 430, 300, 240), oval(5, 400, 520, 14, 10), oval(5, 640, 300, 16, 12), oval(5, 330, 330, 10, 10),
      line(0, 400, 660, 380, 880, 300, 880), line(0, 600, 660, 620, 880, 700, 880),
      line(0, 205, 450, 90, 380), line(0, 795, 450, 910, 380),
      oval(0, 420, 400, 40, 50), oval(0, 590, 400, 40, 50), oval(0, 430, 410, 9, 12), oval(0, 580, 410, 9, 12),
      oval(1, 505, 500, 90, 60, 0, 0.5),
    ], // prettier-ignore
    BOT = [
      line(2, 220, 420, 780, 420, 780, 760, 220, 760, 220, 420), line(2, 330, 420, 330, 160, 680, 160, 680, 420),
      line(0, 500, 160, 500, 60), oval(1, 500, 45, 28, 28), oval(0, 425, 270, 34, 34), oval(0, 585, 270, 34, 34),
      line(0, 420, 360, 460, 340, 500, 360, 540, 340, 580, 360), oval(4, 330, 590, 32, 32), oval(1, 440, 590, 32, 32),
      line(3, 540, 540, 700, 540, 700, 650, 540, 650, 540, 540), line(0, 220, 500, 90, 620), line(0, 780, 500, 920, 400),
      line(0, 330, 760, 330, 900, 240, 900), line(0, 670, 760, 670, 900, 770, 900),
    ]; // prettier-ignore
  const box = list => {
    let [x0, y0, x1, y1] = [1000, 1000, 0, 0];
    for (const { p } of list)
      for (let i = 0; i < p.length; i += 2) {
        x0 = Math.min(x0, p[i]);
        x1 = Math.max(x1, p[i]);
        y0 = Math.min(y0, p[i + 1]);
        y1 = Math.max(y1, p[i + 1]);
      }
    return [x0, y0, x1, y1];
  };
  // As large as fits on the page, with room above it for a hat: also on phones it's then easy to see what it is.
  function fitted(list) {
    const [x0, y0, x1, y1] = box(list),
      k = Math.min(2, 800 / Math.max(80, x1 - x0), 720 / Math.max(80, y1 - y0)),
      dx = 500 - ((x0 + x1) / 2) * k,
      dy = 960 - y1 * k;
    return list.map(({ c, p }) => ({ c, p: p.map((v, i) => Math.round(v * k + (i % 2 ? dy : dx))) }));
  }
  // What a phone shows under a hat that's being drawn. All of it has one color there, so what was colored in would hide everything else:
  // only the black lines then, if they're most of it.
  function outline(list) {
    const black = list.filter(s => !s.c);
    if (!black.length) return list;
    const [a, b] = [box(black), box(list)];
    return a[2] - a[0] > (b[2] - b[0]) * 0.6 && a[3] - a[1] > (b[3] - b[1]) * 0.6 ? black : list;
  }
  // The robot dresses up what nobody else does: a red hat.
  function hat(list) {
    const [x0, y0, x1] = box(list),
      x = (x0 + x1) / 2,
      w = Math.max(60, (x1 - x0) * 0.22),
      y = Math.max(150, y0 + 25),
      at = (dx, dy) => [Math.round(Math.max(0, Math.min(1000, x + dx * w))), Math.round(y - dy)];
    return [
      line(1, ...at(-0.62, 0), ...at(-0.55, 130), ...at(0.55, 130), ...at(0.62, 0)),
      line(1, ...at(-0.5, 60), ...at(0.5, 60), ...at(-0.5, 90), ...at(0.5, 90)),
      line(0, ...at(-1.2, 0), ...at(1.2, 0)),
    ];
  }
  // A drawing as a sticker: as large as fits, with its feet at the bottom, and a white edge. Every line is only once in it, and as steps
  // from the point before, so that 8 busy ones are still small. Worked out once for each drawing.
  const stickers = new WeakMap();
  function sticker(list) {
    if (stickers.has(list)) return stickers.get(list);
    const [x0, y0, x1, y1] = box(list),
      k = Math.min(1.5, 440 / Math.max(80, x1 - x0, y1 - y0)), // on 500 x 500. A tiny one gets larger, but a dot stays small
      dx = 250 - ((x0 + x1) / 2) * k,
      dy = 475 - y1 * k,
      parts = [];
    for (const { c, p } of list) {
      let d = '',
        [x, y] = [0, 0];
      for (let i = 0; i < p.length; i += 2) {
        const X = Math.round(p[i] * k + dx),
          Y = Math.round(p[i + 1] * k + dy);
        if (!i) d += 'M' + X + ' ' + Y;
        else if (X !== x || Y !== y) d += (i === 2 ? 'l' : X - x < 0 ? '' : ' ') + (X - x) + (Y - y < 0 ? '' : ' ') + (Y - y);
        else continue;
        [x, y] = [X, Y];
      }
      if (!/l/.test(d)) d += 'h1';
      const same = parts.find(s => s.c === c);
      if (same) same.d += d;
      else parts.push({ c, d });
    }
    parts.sort((a, b) => !a.c - !b.c); // one path for each color, and black on top of what's colored in
    const use = (i, more = '') => `<use xlink:href="#p${i}"${more}/>`,
      out =
        '<defs>' + parts.map((s, i) => `<path id="p${i}" d="${s.d}"/>`).join('') + '</defs>' +
        `<g stroke="#fff" stroke-width="41">${parts.map((_, i) => use(i)).join('')}</g>` +
        `<g stroke-width="18">${parts.map((s, i) => use(i, ` stroke="${INK[s.c]}"`)).join('')}</g>`; // prettier-ignore
    stickers.set(list, out);
    return out;
  }
  // Leaning to one side or the other: they waddle.
  const leaning = (list, by) =>
    `<g xmlns:xlink="http://www.w3.org/1999/xlink" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${by} 50 92) scale(.2)">${sticker(list)}</g>`;

  // ---- pictures of our own, as with colored pencils
  const pen = (d, color, w = 4, fill = 'none') =>
      `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    INKY = '#1b1b2f',
    bitten = 'M50 20c-9-7-30-6-34 16-3 22 12 44 26 45 4 0 5-2 8-2s4 2 8 2c10-1 20-12 24-26-11 1-17-13-8-20-6-14-17-19-24-15z',
    APPLE = pen(bitten, INKY, 4, '#ff6b5e') + pen('M50 20c0-8 3-12 8-15', '#8b5a2b', 5) + pen('M30 36c-3 7-2 14 1 20', '#fff', 5),
    COOKIE = pen('M50 14a36 36 0 1 0 36 38c-9 3-15-2-14-9-9 2-15-4-13-12-7 0-11-8-9-17z', INKY, 4, '#e0a055') + pen('M36 40h.1M52 60h.1M34 64h.1M66 70h.1M46 28h.1', '#5b2f10', 10), // prettier-ignore
    POP = pen('M28 62V32c0-28 44-28 44 0v30z', INKY, 4, '#ff8fc0') + pen('M28 44h44', '#fff', 6) + pen('M50 64v24', INKY, 13) + pen('M50 66v21', '#e8c58a', 7), // prettier-ignore
    EGG =
      pen('M38 78l-6 14h-8M60 78l8 13h9', INKY, 5) +
      pen('M50 10c20 0 30 28 30 42 0 18-13 29-30 29S20 70 20 52c0-14 10-42 30-42z', INKY, 4, '#ffd23f') +
      pen('M40 44v7M58 44v7', INKY, 7) + pen('M42 64q8-9 15 0', INKY, 5) + pen('M33 34l10 4M66 34l-10 4', INKY, 4) + pen('M84 30l8-6M87 42l10-1', '#2f7fff', 4), // prettier-ignore
    cakeOf = layers => {
      const y = 86 - layers * 21;
      let s = '';
      for (let i = 0; i < layers; i++) {
        const w = 40 - i * 9,
          Y = 86 - (i + 1) * 21;
        s += pen(`M${50 - w} ${Y}h${2 * w}v21h${-2 * w}z`, INKY, 3, ['#ff8fc0', '#fff3d6', '#8fd0f5'][i]);
        s += pen(`M${50 - w} ${Y + 5}` + 'q4 9 8 0'.repeat(Math.floor(w / 4)), '#fff', 4);
      }
      return s + pen(`M50 ${y}v-9`, '#e6194b', 5) + pen(`M50 ${y - 15}v2`, '#f7b500', 6) + pen('M4 88h92', INKY, 4);
    },
    HEART = pen('M50 84C14 58 12 42 16 30c6-15 26-14 34 3 8-17 28-18 34-3 4 12 2 28-34 54z', INKY, 4, '#ff4d6d') + pen('M27 38c1-5 5-8 9-7', '#fff', 5), // prettier-ignore
    tick = (color = '#12a150') => pen('M20 54l20 22 42-52', '#fff', 26) + pen('M20 54l20 22 42-52', color, 15),
    CROSS = pen('M26 26l48 48M74 26L26 74', '#fff', 26) + pen('M26 26l48 48M74 26L26 74', '#e5132e', 15),
    PENCIL = '<g transform="rotate(38 50 50)">' + pen('M41 6h18v62l-9 20-9-20z', INKY, 4, '#ffd23f') + pen('M41 68h18', INKY, 3) + pen('M41 18h18', INKY, 3) + pen('M50 82v5', INKY, 6) + '</g>', // prettier-ignore
    THINK = pen('M22 66C2 62 2 36 20 34 20 12 46 6 56 16c18-8 38 6 32 22 14 10 6 32-12 30-12 10-24 8-30 2-8 6-20 4-24-4z', INKY, 3, '#fff') + '<circle cx="22" cy="80" r="6" fill="#fff" stroke="#1b1b2f" stroke-width="3"/><circle cx="11" cy="91" r="3.5" fill="#fff" stroke="#1b1b2f" stroke-width="3"/>', // prettier-ignore
    ASK = pen('M32 34c0-26 38-26 38 0 0 16-19 15-19 30M51 82v.1', '#fff', 26) + pen('M32 34c0-26 38-26 38 0 0 16-19 15-19 30M51 82v.1', '#e6194b', 14); // prettier-ignore
  const TREE = pen('M44 94c3-12 3-22 1-34M58 94c-3-12-3-22 0-34M38 95h28', '#a9794b', 4) + pen('M30 62C8 60 10 36 26 36 26 12 52 8 60 20c20-6 32 16 18 26 6 18-16 24-26 16-6 6-16 6-22 0z', '#6dbb74', 4) + pen('M26 50l12-14M36 56l18-26M50 56l16-24M64 54l10-14', '#9bd6a0', 4), // prettier-ignore
    SUN = pen('M50 28a22 22 0 1 0 .1 0M50 6v10M50 84v10M6 50h10M84 50h10M19 19l7 7M74 74l7 7M81 19l-7 7M26 74l-7 7', '#f5b942', 5) + pen('M38 44l12-10M36 56l24-20M44 64l20-18', '#fbd98a', 4) + pen('M43 47v3M57 47v3M42 58q8 7 16 0', '#d99a1f', 4), // prettier-ignore
    POND = pen('M14 56c-6-18 16-26 32-22 12-10 42-4 40 14 12 14-8 28-24 24-18 8-44 2-48-16z', '#7db8e8', 4) + pen('M28 50q6-6 12 0t12 0M46 62q6-6 12 0t12 0', '#a9d3f3', 4), // prettier-ignore
    HOUSE = pen('M22 94V48h56v46zM14 50l36-32 36 32M42 94V70h16v24M30 58h10v9H30zM60 58h10v9H60zM66 30V18h8v20', '#d98b7a', 4) + pen('M28 44l20-18M38 46l18-16M50 46l14-12', '#efb9ae', 4), // prettier-ignore
    GRASS = pen('M20 70q2-12-4-20M28 70q0-16 4-24M36 70q2-10 8-16M62 84q2-10-4-16M70 84q0-12 4-18M78 84q2-8 8-12', '#9ccf8f', 4),
    BLOOM = pen('M50 92V56M50 76q12-2 14-12M50 84q-10-2-13-10', '#8cc78a', 4) + pen('M50 46c-6-18 18-18 8-2 18-4 14 18-2 10 4 18-18 14-10 0-16 6-16-16 4-8z', '#e79ac4', 4) + pen('M52 48h.1', '#f5b942', 9); // prettier-ignore

  // name, how large, picture. The arts come first; frames say which one with its number, so the order never changes.
  const kinds = {};
  for (let i = 0; i <= MOST; i++) for (const lean of 'ab') kinds[lean + i] = { svg: '<g/>', r: 110 };
  Object.assign(kinds, {
    guesta: { svg: leaning(POTATO, -5), r: 110 },
    guestb: { svg: leaning(POTATO, 5), r: 110 },
    shade: { svg: '<ellipse cx="50" cy="50" rx="40" ry="9" fill="#1b1b2f" fill-opacity=".13"/>', r: 110 },
    apple: { svg: APPLE, r: 36, good: true },
    cookie: { svg: COOKIE, r: 36, good: true },
    pop: { svg: POP, r: 38, good: true },
    egg: { svg: EGG, r: 50, good: true, walls: 'bounce' },
    cake1: { svg: cakeOf(1), r: 170 },
    cake2: { svg: cakeOf(2), r: 170 },
    cake3: { svg: cakeOf(3), r: 170 },
    heart: { svg: HEART, r: 38 },
    heartbig: { svg: HEART, r: 56 },
    name: { svg: '<g/>', r: 37 }, // only for its word
    count: { svg: '<g/>', r: 66 }, // the same, larger
    done: { svg: tick(), r: 34 },
    yes: { svg: tick(), r: 74 },
    no: { svg: CROSS, r: 66 },
    pencil: { svg: PENCIL, r: 46 },
    think: { svg: THINK, r: 150 },
    ask: { svg: ASK, r: 66 },
    tree: { svg: TREE, r: 130 },
    sun: { svg: SUN, r: 92 },
    pond: { svg: POND, r: 135 },
    house: { svg: HOUSE, r: 118 },
    grass: { svg: GRASS, r: 58 },
    bloom: { svg: BLOOM, r: 52 },
  });
  const KINDS = Object.keys(kinds),
    FOOD = ['apple', 'cookie', 'pop'],
    PLACES = [['sun', 1490, 100], ['tree', 110, 190], ['house', 1130, 120], ['pond', 800, 470], ['tree', 1480, 640], ['bloom', 330, 90], ['bloom', 1250, 800], ['bloom', 90, 700],
      ['grass', 420, 330], ['grass', 640, 780], ['grass', 1190, 420], ['grass', 250, 560], ['grass', 780, 150], ['grass', 1010, 700]]; // prettier-ignore

  // ---- who is who
  const slot = (g, id) => g.cast.indexOf(id), // which of the kinds a0 to a12 is theirs
    sizeOf = n => (n <= 4 ? 1.2 : n <= 6 ? 1.05 : n <= 8 ? 0.92 : 0.72),
    nameOf = (c, id) => (id === ROBO ? 'Robo' : (c.byId(id) || { name: '…' }).name),
    // A driver's creature
    drivenBy = (g, id) => g.list.find(a => g.by[a] === id),
    give = (c, id, n) => id !== ROBO && c.byId(id) && award(c, c.g.gain, id, n);
  function castOf(c, id) {
    const { g } = c;
    if (slot(g, id) < 0 && g.cast.length <= MOST) g.cast.push(id);
    return slot(g, id) >= 0;
  }
  // Everybody in, and somebody else for each to drive. With many people not the same one as last time.
  function deal(c) {
    const { g } = c,
      list = c.here.map(p => p.id).filter(id => castOf(c, id));
    if (list.length <= 3 && castOf(c, ROBO)) list.push(ROBO);
    for (const id of list) g.art[id] = g.art[id] || fitted(id === ROBO ? BOT : POTATO);
    let by = list.slice(1).concat(list[0]);
    for (let i = 0; i < 300; i++) {
      const mixed = shuffle(list);
      if (mixed.some((id, k) => id === list[k])) continue;
      if (list.length > 5 && i < 250 && mixed.some((id, k) => id === (g.was || {})[list[k]])) continue;
      by = mixed;
      break;
    }
    Object.assign(g, { list, by: {}, hugs: {}, own: {}, ate: {}, near: {}, hearts: [], warm: [], why: {}, still: 0, moment: -9, guess: {}, guests: {} });
    list.forEach((id, i) => {
      g.by[id] = by[i];
      g.hugs[id] = {};
      g.ate[id] = 0;
    });
  }
  // What somebody has to draw now: 'new', or the id of the artist whose drawing they dress up.
  function task(c, p) {
    const { g } = c;
    if (g.did[p.id] || (slot(g, p.id) < 0 && g.cast.length > MOST)) return null;
    if (g.n === 1 || !g.art[p.id]) return 'new';
    const [mine] = Object.keys(g.was || {}).filter(a => g.was[a] === p.id && g.art[a]);
    return mine || p.id;
  }
  const maySuspect = (c, p) => c.g.list.map(id => c.g.by[id]).filter(id => id !== p.id).sort((a, b) => slot(c.g, a) - slot(c.g, b)); // prettier-ignore
  const ICONS = { cat: '🐱', bunny: '🐰', bear: '🐻', paw: '🐾', fish: '🐟', owl: '🦉', ghost: '👻', robot: '🤖', alien: '👽', skull: '💀', rocket: '🚀', ufo: '🛸', crown: '👑', star: '⭐', moon: '🌙', sun: '☀️', bolt: '⚡', flame: '🔥', leaf: '🍃', flower: '🌸', tree: '🌲', pizza: '🍕', cone: '🍦', note: '🎵', gem: '💎' }, // prettier-ignore
    label = (c, id) => (id === ROBO ? '🤖' : ICONS[(c.byId(id) || {}).icon] || '') + ' ' + nameOf(c, id);
  const loves = (g, a) =>
    Object.keys(g.hugs[a] || {})
      .filter(x => g.list.includes(x))
      .sort((x, y) => g.hugs[a][y] - g.hugs[a][x] || slot(g, x) - slot(g, y))
      .slice(0, 2);

  // ---- where they stand when they aren't running
  function cells(n) {
    const cols = n <= 4 ? n : n <= 6 ? 3 : 4,
      rows = Math.ceil(n / cols),
      out = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols),
        inRow = row === rows - 1 ? n - row * cols : cols;
      out.push({ x: ((i % cols) + 0.5 + (cols - inRow) / 2) * (W / cols), y: (row + 0.5) * (900 / rows), rows });
    }
    return out;
  }

  // ---- the chase
  const field = arena({
    back: '#fbf3dc',
    r: BODY,
    speed: SPEED,
    solid: true,
    kinds,
    step(c, dt) {
      const { g } = c;
      if (g.step === NAMES)
        g.list.forEach((a, i) => {
          if (Math.floor((g.t - g.from - 0.2) / 0.12) === i && g.told <= i) {
            g.told = i + 1;
            field.sound(c, 'pop'); // their names come one by one
          }
        });
      if (g.step === SHOW) return showing(c);
      if (g.step !== CHASE || g.t < g.still) return;
      const now = g.t - g.from,
        people = field.people(c),
        n = people.length;
      for (const b of people) {
        steer(c, b, now, dt);
        b.x = Math.max(105, Math.min(W - 105, b.x));
        b.y = Math.max(TALL * b.size + 22, Math.min(900 - TALL * b.size - 40, b.y));
      }
      hugging(c, people);
      // Food, and an egg that would rather not be eaten
      if (field.every(c, 'food', 3.6 / Math.max(1, n)) && g.o.filter(o => FOOD.includes(o.kind)).length < 4 + n) field.add(c, any(FOOD)); // prettier-ignore
      for (const kind of FOOD)
        field.collect(c, kind, b => {
          eat(c, b, BITE);
          field.sound(c, 'pop');
        });
      if (now > 5 && !field.things(c, 'egg').length && field.every(c, 'egg', 8)) {
        field.add(c, 'egg');
        field.sound(c, 'cluck');
      }
      for (const egg of field.things(c, 'egg')) {
        const b = field.nearest(people, egg);
        if (b && field.far(b, egg) < 330) field.flee(egg, b, 310);
        else field.wander(c, egg, 170);
      }
      field.collect(c, 'egg', b => {
        eat(c, b, RUNNER);
        field.burst(c, b, '#ffd23f', 20);
        field.sound(c, 'honk');
      });
      if (g.n === g.total) cake(c, now, people);
    },
  });
  // Points, and what for: phones say that afterwards.
  function earn(c, id, what, n) {
    const { why } = c.g;
    why[id] = why[id] || {};
    why[id][what] = (why[id][what] || 0) + n;
    give(c, id, n);
  }
  // Points while it's on: a driver sees them on their own phone, and nobody on the TV sees whose they are.
  function eat(c, b, n) {
    const { g } = c;
    field.float(c, { x: b.x, y: b.y - 60 }, '+' + n, '#ffd23f');
    if (b.art) g.ate[b.art] = (g.ate[b.art] || 0) + 1;
    if (!b.lazy) earn(c, b.id, 'eats', n);
    if (b.art && g.by[b.art] !== b.art) earn(c, b.art, 'art', n / 2);
  }
  // Whoever's phone is still, has left, or is a robot: then it goes by itself.
  function steer(c, b, now, dt) {
    const { g } = c;
    if (!b.robot && Math.hypot(b.ix, b.iy) > 0.05) b.last = now;
    b.lazy = !b.robot && now - b.last > 4;
    if (b.robot) {
      if (now > (b.turns || 0)) {
        b.turns = now + 1.2 + Math.random() * 1.6;
        const r = Math.random(),
          others = g.list.filter(a => a !== b.art && a !== ROBO);
        b.goal = r < 0.22 && b.id === ROBO && (g.own[ROBO] || 0) < 2 ? ROBO : r < 0.36 ? any(others) : null;
      }
      const to = b.goal ? field.people(c).find(x => x.art === b.goal) : field.nearest(g.o.filter(o => FOOD.includes(o.kind)), b), // prettier-ignore
        far = to ? field.far(to, b) || 1 : 1;
      b.ix = to ? ((to.x - b.x) / far) * 0.8 : 0;
      b.iy = to ? ((to.y - b.y) / far) * 0.8 : 0;
    }
    let vx = b.vx,
      vy = b.vy;
    if (b.lazy) {
      const to = field.nearest(g.o.filter(o => FOOD.includes(o.kind)), b),
        far = to ? field.far(to, b) || 1 : 1;
      vx = to ? ((to.x - b.x) / far) * 170 : 0;
      vy = to ? ((to.y - b.y) / far) * 170 : 0;
      b.x += vx * dt;
      b.y += vy * dt;
    }
    b.moves = Math.hypot(vx, vy) > 40;
    if (Math.abs(vx) > 30) b.flip = vx < 0 ? 1 : 0;
  }
  // A hug is pushing against somebody for a moment. Just bumping into each other is none, or it would say nothing about who's driving. It looks the same for everybody: only the driver knows whether it was the one they love.
  function hugging(c, people) {
    const { g } = c;
    g.hearts = g.hearts.filter(h => g.t - h.t < (h.big ? 2 : 1));
    g.warm = []; // hearts that are growing: where, and how far
    for (const a of people)
      for (const b of people) {
        if (a === b || !a.art || !b.art || a.lazy) continue;
        const key = a.art + ' ' + b.art,
          far = field.far(a, b) || 1,
          push = (a.ix * (b.x - a.x) + a.iy * (b.y - a.y)) / far; // how hard it goes for the other: 1 is straight at them
        if (!field.touch(a, b, 25) || push < 0.7) {
          if (g.near[key] && g.t - g.near[key][1] > 0.15) delete g.near[key];
          continue;
        }
        const near = (g.near[key] = g.near[key] || [g.t, g.t]),
          long = g.t - near[0],
          at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 40 };
        near[1] = g.t;
        if (long > HOLD * 0.35) g.warm.push([at.x, at.y, long / HOLD]);
        if (long < HOLD) continue;
        delete g.near[key];
        g.hugs[a.art][b.art] = (g.hugs[a.art][b.art] || 0) + 1;
        if (b.art === a.id && (g.own[a.id] || 0) < HUGS) {
          g.own[a.id] = (g.own[a.id] || 0) + 1;
          earn(c, a.id, 'hugs', HUG);
        }
        g.hearts.push({ ...at, t: g.t, big: !g.hugged });
        if (!g.hugged) {
          // The first one of the game: everything stands still, so that all see what a hug is.
          g.hugged = true;
          g.moment = g.t;
          freeze(c, 1.8);
          field.burst(c, at, '#ff4d6d', 40);
          field.sound(c, 'giggle');
          return;
        }
        field.push(a, b, 520);
        field.push(b, a, 420);
        field.sound(c, any(['hop', 'boing', 'bump']));
      }
  }
  function freeze(c, secs) {
    c.g.still = c.g.t + secs;
    for (const b of field.people(c)) b.stuck = c.g.still;
  }
  function cake(c, now, people) {
    const { g } = c,
      at = SECS.chase - CAKE;
    if (now < at) return field.countdown(c, at - now);
    let [big] = g.o.filter(o => /^cake/.test(o.kind));
    if (!big && !g.caked) {
      field.countdown(c, 0);
      g.caked = true;
      big = field.add(c, 'cake3', { x: W / 2, y: -150, bites: 6 * people.length, all: 6 * people.length });
      field.sound(c, 'whistleFall');
    }
    if (!big) return;
    if (big.y < 450) {
      big.y = Math.min(450, big.y + 14);
      if (big.y < 450) return;
      field.sound(c, 'boom');
      field.burst(c, big, '#ff8fc0', 40);
    }
    for (const b of people) {
      const far = field.far(b, big) || 1,
        near = 100 + BODY * b.size;
      if (far > near + 25) continue;
      if (far < near) {
        b.x += ((b.x - big.x) / far) * (near - far);
        b.y += ((b.y - big.y) / far) * (near - far);
      }
      if (now < (b.bite || 0) || !big.bites) continue;
      b.bite = now + 0.7;
      big.bites--;
      eat(c, b, BITE);
      field.sound(c, 'crunch');
      field.burst(c, { x: (b.x + big.x) / 2, y: (b.y + big.y) / 2 }, '#ff8fc0', 5);
    }
    big.kind = 'cake' + Math.max(1, Math.ceil((3 * big.bites) / big.all));
    if (big.bites) return;
    big.gone = true;
    field.burst(c, big, '#ffd23f', 40);
    field.sound(c, 'hooray');
  }
  function release(c) {
    const { g } = c,
      at = cells(g.list.length),
      size = sizeOf(g.list.length);
    g.b = {};
    g.o = [];
    g.caked = false;
    g.list.forEach((art, i) => {
      const id = g.by[art];
      g.b[id] = { id, art, robot: id === ROBO, x: at[i].x, y: at[i].y, vx: 0, vy: 0, ix: 0, iy: 0, size, last: 0, flip: 0 }; // prettier-ignore
    });
  }

  // ---- the show: one by one to the middle, what the artist thought, and then the driver jumps on
  const paceOf = g => (g.list.length > 8 ? 3 : g.list.length > 5 ? 3.5 : 4.3),
    LAND = 2, // when the driver sits
    TELL = 2.35; // and whether that was guessed
  const right = (g, a) => !!g.guess[a] && g.guess[a] === g.by[a];
  // The robot guesses too: whoever's drawing its own one hugged most.
  function roboGuesses(g) {
    if (!g.list.includes(ROBO) || g.guess[ROBO]) return;
    g.guess[ROBO] = loves(g, ROBO)[0] || any(g.list.filter(id => id !== ROBO));
  }
  function showing(c) {
    const { g } = c,
      pace = paceOf(g),
      now = g.t - g.from,
      say1 = (at, fn) => {
        if (now < at || g.told >= at) return;
        g.told = at;
        fn();
      };
    g.order.forEach((a, i) => {
      const t0 = i * pace;
      say1(t0 + 0.01, () => field.sound(c, 'boing'));
      say1(t0 + 0.6, () => field.sound(c, 'pop'));
      for (const k of [1, 1.25, 1.5]) say1(t0 + k, () => field.sound(c, 'tick'));
      say1(t0 + 1.6, () => field.sound(c, 'whistleFall'));
      say1(t0 + LAND, () => {
        field.sound(c, 'spring');
        field.burst(c, { x: 800, y: 165 }, (c.byId(g.by[a]) || { color: '#9aa3b5' }).color, 24);
      });
      say1(t0 + TELL, () => {
        const yes = right(g, a);
        field.sound(c, yes ? 'ding' : 'laugh');
        if (yes && a !== ROBO) field.float(c, { x: 230, y: 330 }, '+' + FOUND, '#7dffa8');
        if (!yes && g.by[a] !== ROBO) field.float(c, { x: 980, y: 150 }, '+' + HIDDEN, '#7dffa8');
      });
    });
    say1(g.order.length * pace + 0.1, () => field.sound(c, 'hooray'));
  }

  // ---- what the TV gets. Rows as in arena.js: things [id, x, y, kind, flip, size, faint, word], people [id, x, y, ring, faint, size, holds, tag]
  function picture(c) {
    const { g } = c,
      o = [],
      b = [],
      T = g.t - (g.from || 0);
    const thing = (id, x, y, kind, { flip = 0, size = 1, faint = 0, word } = {}) => o.push([id, Math.round(x), Math.round(y), KINDS.indexOf(kind), flip, Math.round(size * 100), faint, ...(word == null ? [] : [String(word)])]), // prettier-ignore
      person = (id, x, y, { size = 1, holds = '', faint = 0 } = {}) => b.push([id, Math.round(x), Math.round(y), 0, faint, Math.round((size * 5000) / BODY), KINDS.indexOf(holds), '']), // prettier-ignore. size 1 is 50 to the edge
      name = (a, x, y, plain) => {
        const word = nameOf(c, a);
        thing('n' + a, x, y, 'name', { word });
        if (!plain) thing('q' + a, x - [...word].reduce((n, l) => n + (/[MWw]/.test(l) ? 14 : /[ijlIt1.]/.test(l) ? 5 : l > '⺀' ? 16 : 9.5), 0) - 26, y - 4, 'pencil', { size: 0.42 }); // drawn by
      },
      jump = a => {
        const k = (g.t - (g.hop[a] ?? -9)) / 0.4;
        return k < 1 ? Math.sin(k * Math.PI) * 55 : 0;
      };
    // A creature with its shadow. moves: it waddles
    const creature = (a, x, y, { size, flip = 0, moves, hop = 0, kind, key = a, faint }) => {
      const i = kind ? 0 : slot(g, a),
        beat = g.t * (moves ? 5 : 1.1) + i * 0.37,
        up = moves ? Math.abs(Math.sin(beat * Math.PI)) * 24 * size : hop;
      thing('s' + key, x, y + TALL * size * 0.92, 'shade', { size, faint });
      thing('c' + key, x, y - up, (kind || '') + (Math.floor(beat) % 2 ? 'a' : 'b') + (kind ? '' : i), { flip, size, faint }); // prettier-ignore
    };
    const scenery = () => PLACES.forEach(([kind, x, y], i) => thing('p' + i, x, y, kind)),
      cut = v => String(v).slice(0, 14);

    if (g.step === DRAW) {
      scenery();
      const ids = c.here.map(p => p.id).filter(id => g.cast.includes(id) || g.cast.length <= MOST),
        extra = g.art[ROBO] ? [ROBO] : [],
        all = ids.concat(extra),
        at = cells(Math.max(1, all.length)),
        size = sizeOf(all.length);
      all.forEach((id, i) => {
        const { x } = at[i],
          y = at[i].y - 18;
        if (g.art[id] && slot(g, id) >= 0) {
          const k = Math.min(1, (g.t - (g.born[id] ?? -9)) / 0.45); // it falls onto the paper
          creature(id, x, y - (1 - k * k) * 500, { size, hop: jump(id) });
          name(id, x, y + TALL * size + 26);
        }
        if (id === ROBO || g.did[id]) return;
        // Still drawing: the pencil goes on
        const busy = g.art[id] ? { x: x + 105 * size, y: y - 60, size: 0.9 } : { x, y, size: 1.9 };
        person(id, busy.x, busy.y, { size: busy.size });
        thing('w' + id, busy.x + 54 * busy.size + Math.sin(g.t * 7 + i) * 9, busy.y + 38 * busy.size + Math.cos(g.t * 9 + i) * 6, 'pencil', { size: busy.size * 0.68 }); // prettier-ignore
      });
    } else if (g.step === MEET) {
      scenery();
      const at = cells(g.list.length),
        size = sizeOf(g.list.length);
      g.list.forEach((a, i) => {
        const hop = Math.max(0, Math.sin(T * 4.5 - i * 0.8)) * 34;
        creature(a, at[i].x, at[i].y - 18, { size, hop });
        name(a, at[i].x, at[i].y - 18 + TALL * size + 26);
      });
    } else if (g.step === NAMES) {
      // Nothing moves but the names
      scenery();
      field.people(c).forEach(p => {
        if (!p.art) return;
        creature(p.art, p.x, p.y, { size: p.size });
        const k = (T - 0.2) / 0.12 - g.list.indexOf(p.art);
        if (k > 0) name(p.art, p.x, p.y + TALL * p.size + 24 - Math.sin(Math.min(1, k / 2.5) * Math.PI) * 45);
      });
    } else if (g.step === CHASE) {
      scenery();
      const people = field.people(c).sort((p, q) => p.y - q.y);
      for (const x of g.o)
        thing('o' + x.id, x.x, x.y + (x.kind === 'egg' ? -Math.abs(Math.sin(g.t * 12)) * 14 : 0), x.kind, { flip: x.vx < 0 ? 1 : 0 });
      for (const p of people) {
        if (!p.art) {
          creature(p.id, p.x, p.y, { size: 0.6, flip: p.flip, moves: p.moves, kind: 'guest', key: 'g' + p.id });
          person(p.id, p.x, p.y - 80, { size: 0.8 });
          continue;
        }
        creature(p.art, p.x, p.y, g.t < g.still ? { ...p, moves: false } : p);
        name(p.art, p.x, p.y + TALL * p.size + 24);
      }
      g.warm.forEach(([x, y, k], i) => thing('v' + i, x, y, 'heart', { size: k < 0.7 ? 0.7 : 1, faint: 1 }));
      g.hearts.forEach((h, i) => {
        const age = g.t - h.t;
        thing('h' + i, h.x, Math.max(130, h.y - age * (h.big ? 25 : 110)), 'heartbig', { size: !h.big ? 1 : age < 0.12 ? 1.5 : age < 0.24 || (age > 0.7 && age < 0.85) ? 3 : 2.5 }); // prettier-ignore
      });
    } else if (g.step === GUESS) {
      // The evidence: whom they hugged most
      const at = cells(g.list.length);
      g.list.forEach((a, i) => {
        const { x, y, rows } = at[i],
          [size, up, low, mini] = [[1.35, 180, 190, 0.6], [0.82, 90, 118, 0.4], [0.52, 72, 82, 0.29]][rows - 1] || [0.4, 60, 60, 0.2],
          top = y - up,
          list = loves(g, a).sort((p, q) => slot(g, p) - slot(g, q)), // not which of them more: who watched, knows
          wide = 215 * Math.max(mini, 0.36),
          under = y + low + 12;
        creature(a, x, top, { size, hop: jump(a) });
        name(a, x, top + TALL * size + 22);
        if (g.guess[a]) thing('d' + a, x + TALL * size * 0.8, top - TALL * size * 0.6, 'done', { size: 1.3 });
        list.forEach((l, k) => {
          const X = x + (k - (list.length - 1) / 2) * wide * 2;
          thing('l' + k + a, X - wide * 0.42, under, 'a' + slot(g, l), { size: mini });
          thing('m' + k + a, X + wide * 0.42, under, 'heart', { size: rows > 2 ? 0.8 : 1 });
        });
      });
    } else if (g.step === SHOW) {
      const pace = paceOf(g),
        turn = Math.floor(T / pace),
        n = g.order.length,
        apart = W / n,
        size = Math.min(0.64, (apart / TALL / 2) * 0.98), // of those who wait below
        base = 785;
      g.order.forEach((a, i) => {
        const driver = g.by[a],
          at = T - i * pace;
        if (i !== turn) {
          const x = (i + 0.5) * apart,
            party = turn >= n ? Math.abs(Math.sin(T * 6 + i)) * 40 : jump(a),
            y = base - (n > 5 && i % 2 ? 26 : 0);
          creature(a, x, y, { size, hop: party, faint: turn < n && i > turn ? 1 : 0 });
          name(a, x, y + TALL * size + 24, true);
          if (i < turn) person('r' + driver, x, y - party - TALL * size * 0.86, { size: 0.75 });
          return;
        }
        // On stage
        const y = 355;
        creature(a, 800, y, { size: 1.5, hop: at < 0.4 ? Math.sin((at / 0.4) * Math.PI) * 70 : at > LAND && at < LAND + 0.3 ? -14 : 0 }); // prettier-ignore
        name(a, 800, y + TALL * 1.5 + 24);
        person('a' + a, 230, 440, { size: 1.8 });
        const guessed = g.guess[a];
        if (at > 0.6) {
          thing('think', 420, 245, 'think');
          if (guessed) person('g' + guessed, 435, 256, { size: 1.4 });
          else thing('ask', 432, 232, 'ask');
        }
        if (at > TELL && guessed) thing('mark', 545, 330, right(g, a) ? 'yes' : 'no');
        if (at > 1.6) {
          const k = Math.min(1, (at - 1.6) / (LAND - 1.6));
          person('r' + driver, 800, -90 + (y - TALL * 1.5 + 90) * k * k + (at > LAND && at < LAND + 0.3 ? 14 : 0), { size: 1.4 }); // prettier-ignore
        } else if (at > 0.9) thing('who', 800, 110 + Math.sin(at * 14) * 8, 'ask', { size: 1.1 });
        // What the two of them did: bites, and hugs with the driver's own drawing
        if (at > LAND + 0.15) {
          thing('tellfood', 1230, 230, 'apple', { size: 1.8 });
          thing('tellate', 1370, 236, 'count', { word: '× ' + cut(g.ate[a] || 0) });
          if (g.own[driver] && slot(g, driver) >= 0) {
            thing('tellown', 1230, 430, 'a' + slot(g, driver), { size: 0.62 });
            thing('tellhug', 1370, 430, 'heartbig', { word: g.own[driver] });
          }
        }
      });
    }
    return { b, o };
  }

  // ---- the screens
  function tv(c) {
    const { g } = c,
      v = field.tv(c),
      now = { ...kinds };
    g.cast.forEach((id, i) => {
      const art = g.art[id];
      if (!art) return;
      now['a' + i] = { ...kinds['a' + i], svg: leaning(art, -5) };
      now['b' + i] = { ...kinds['b' + i], svg: leaning(art, 5) };
    });
    // Somebody can be there more than once: as the artist, in a thought, and on a back
    const robot = { id: ROBO, name: 'Robo', color: '#7c86a0', icon: 'robot' },
      list = [...v.who, robot];
    return {
      ...v,
      kicker: [
        g.n > 1 ? t('Round 2: dress up the one you drove!') : t('Draw something that can walk!'),
        t('Which one are you? Look at your phone. Shh!'),
        t('The name is who DREW it. Who drives it? Shh!'),
        g.t - g.moment < 3 ? t('A hug! Was that their own drawing? Hmm…') : t('Eat! And secretly hug your OWN drawing'),
        t('Who drove yours? Everybody hugs their OWN!'),
        t('And the drivers were…'),
      ][g.step],
      field: { ...v.field, kinds: now },
      who: g.step === SHOW ? [...list, ...['a', 'g', 'r'].flatMap(k => list.map(p => ({ ...p, id: k + p.id })))] : list,
    };
  }
  const running = g => g.step === NAMES || g.step === CHASE;
  function clue(c, id) {
    const [a, b] = loves(c.g, id).sort((x, y) => slot(c.g, x) - slot(c.g, y)).map(x => nameOf(c, x)); // prettier-ignore
    if (!a) return t('Yours hugged nobody. Just guess!');
    return b ? t('Somebody hugs their own drawing. Yours hugged {a}’s and {b}’s.', { a, b }) : t('Somebody hugs their own drawing. Yours hugged {a}’s.', { a }); // prettier-ignore
  }
  const PARTS = [['eats', 'eating +{n}'], ['art', 'your drawing ate +{n}'], ['hugs', 'hugs +{n}'], ['guess', 'guessed right +{n}'], ['hidden', 'not caught +{n}']]; // prettier-ignore
  const toy = p => ({ tap: { ...who(p), picture: 'hand' } });
  function phone(c, p) {
    const { g } = c;
    if (g.step === DRAW) {
      const what = task(c, p);
      if (!what) return { title: t('It’s alive! Make it hop'), ...toy(p) };
      const draw = { key: asking(c), ...(what !== 'new' && { start: { drawing: outline(g.art[what]) } }) };
      if (what === 'new') return { title: t('Draw something that can walk!'), note: t('An idea: {what}', { what: t(IDEAS[g.ideas[slot(g, p.id)] ?? 0]) }), draw }; // prettier-ignore
      return { title: what === p.id ? t('Your own one: give it a hat, or something silly!') : t('You drove this one. Give it a hat, or something silly!'), draw }; // prettier-ignore
    }
    const mine = drivenBy(g, p.id);
    if (running(g) && g.b[p.id]) {
      const { stick } = field.phone(c, p);
      if (!mine) return { stick: { ...stick, hint: t('You’re a guest: eat!') } };
      return { stick: { ...stick, hint: t('You drive {name}’s. Hug YOURS: push against it!', { name: nameOf(c, mine) }) }, ...(p.little && { drawing: g.art[mine] }) }; // prettier-ignore
    }
    if (!g.list.includes(p.id) || !mine) return { title: t('You’re in with the next round. Tap for fun!'), ...toy(p) };
    if (g.step === MEET) return { title: t('You drive this. It’s {name}’s.', { name: nameOf(c, mine) }), note: t('Yours is out there: sneak up and hug it!'), drawing: g.art[mine], options: choices(c, [t('Got it!')], () => !!g.met[p.id]) }; // prettier-ignore
    if (g.step === GUESS) {
      if (g.guess[p.id]) return { title: t('You said {name}. We’ll see!', { name: nameOf(c, g.guess[p.id]) }), ...toy(p) }; // prettier-ignore
      return { title: t('Who drove your drawing?'), note: clue(c, p.id), options: choices(c, maySuspect(c, p).map(id => label(c, id))) }; // prettier-ignore
    }
    // Only what the TV has shown: who drove theirs, and whether they were caught
    const shown = a => g.told >= g.order.indexOf(a) * paceOf(g) + TELL,
      as = { name: nameOf(c, mine) },
      note = shown(mine) ? (right(g, mine) ? t('You drove {name}’s, and got caught!', as) : t('You drove {name}’s, and nobody knew!', as)) : undefined; // prettier-ignore
    if (!shown(p.id)) return { title: t('Who was it? Make yours hop'), note, ...toy(p) };
    const name = nameOf(c, g.by[p.id]);
    return { note, title: right(g, p.id) ? t('It was {name}! You knew it', { name }) : t('It was {name}! Did you see that coming?', { name }), ...toy(p) }; // prettier-ignore
  }

  const game = rounds({
    total: 2,
    ready: 0,
    secs: SECS.draw,
    grace: true, // unfinished drawings come in by themselves
    show: 6,
    begin(c) {
      const { g } = c;
      g.cast = g.cast || [];
      g.art = g.art || {};
      g.ideas = g.ideas || shuffle(IDEAS.map((_, i) => i));
      for (const p of c.here) castOf(c, p.id);
      field.begin(c);
      Object.assign(g, { did: {}, born: {}, hop: {}, met: {}, from: 0, list: [], by: {}, told: 0, guess: {} });
      return g.n === 1 ? SECS.draw : SECS.dress;
    },
    during(c) {
      const { g } = c;
      if (g.step === SHOW && !g.noClock) secretly(c, 'play', g.secs - played(c)); // nothing to hurry for
    },
    over(c) {
      const { g } = c;
      if (g.step === DRAW) return allDone(c, p => !task(c, p), { grace: 10 });
      if (g.step === MEET && g.t - g.from > 4 && allDone(c, p => g.met[p.id] || !g.list.includes(p.id))) return true;
      if (g.step === GUESS && allDone(c, p => p.id in g.guess || !g.list.includes(p.id), { grace: 8 })) return true;
      if (g.step === SHOW && g.t - g.from > g.order.length * paceOf(g) + 2.2) return true;
      return late(c); // no moment longer: that's only for drawings
    },
    then(c) {
      const { g } = c,
        next = g.step + 1;
      if (g.step === DRAW) {
        // What nobody dressed up gets the robot's hat.
        if (g.n > 1)
          for (const a of Object.keys(g.art))
            if (g.did[a] !== 'new' && !Object.values(g.did).includes(a)) dress(g, a, hat(g.art[a]));
        deal(c);
      }
      g.from = g.t;
      g.left = null;
      if (next === MEET) return SECS.meet;
      if (next === NAMES) {
        release(c);
        freeze(c, SECS.names);
        g.told = 0;
        return SECS.names;
      }
      if (next === CHASE) {
        freeze(c, 0);
        for (let i = 0; i < 3 + g.list.length; i++) field.add(c, any(FOOD));
        field.sound(c, 'whistle');
        return SECS.chase;
      }
      if (next === GUESS) return SECS.guess;
      if (next !== SHOW) return 0;
      roboGuesses(g);
      g.told = 0;
      g.order = shuffle(g.list);
      return g.order.length * paceOf(g) + 4;
    },
    end(c) {
      const { g } = c;
      for (const a of g.list)
        if (right(g, a)) earn(c, a, 'guess', FOUND);
        else earn(c, g.by[a], 'hidden', HIDDEN);
      g.was = g.by;
    },
    title(c) {
      const { list } = c.g,
        ok = list.filter(a => right(c.g, a));
      if (!ok.length) return t('Nobody guessed their driver!');
      if (ok.length > 3) return t('{n} of {all} guessed their driver', { n: ok.length, all: list.length });
      return t('Guessed right: {names}', { names: ok.map(a => nameOf(c, a)).join(', ') });
    },
    after(c) {
      const { g } = c,
        sum = id => ['eats', 'hugs', 'hidden'].reduce((n, k) => n + ((g.why[id] || {})[k] || 0), 0),
        [best] = g.list.map(a => g.by[a]).filter(id => id !== ROBO && sum(id)).sort((a, b) => sum(b) - sum(a)); // prettier-ignore
      if (!best) return {};
      return { lines: [t('Best driver: {name} (bites: {bites}, hugs: {hugs})', { name: nameOf(c, best), bites: g.ate[drivenBy(g, best)] || 0, hugs: g.own[best] || 0 })] }; // prettier-ignore
    },
    tv,
    phone,
  });
  function dress(g, a, more) {
    g.art[a] = g.art[a].concat(more);
  }
  return {
    ...game,
    ...field.parts,
    phone(c, p) {
      const v = game.phone(c, p),
        why = c.g.phase === 'reveal' && c.g.why && c.g.why[p.id];
      if (!why) return v;
      return { ...v, note: say.join('  ·  ', ...PARTS.filter(([k]) => why[k]).map(([k, en]) => t(en, { n: why[k] }))) };
    },
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      return f && { ...f, ...picture(c) };
    },
    action(c, p, a) {
      const { g } = c;
      if (g.phase !== 'play') return;
      if (g.step === DRAW && a.key === asking(c)) {
        const what = task(c, p);
        if (!what) return;
        const art = drawing(a.drawing, what === 'new' ? 1200 : 500);
        if (!art) return say('Draw something first!');
        if (!castOf(c, p.id)) return;
        if (what === 'new') g.art[p.id] = fitted(art);
        else dress(g, what, art);
        g.did[p.id] = what;
        g.born[what === 'new' ? p.id : what] = g.t;
        field.sound(c, what === 'new' ? 'spring' : 'giggle');
        return;
      }
      if (g.step === MEET && picked(c, a, [0]) === 0) g.met[p.id] = true;
      if (g.step !== GUESS || !g.list.includes(p.id) || g.guess[p.id]) return;
      const list = maySuspect(c, p),
        i = picked(c, a, list);
      if (i >= 0) g.guess[p.id] = list[i];
    },
    input(c, p, m) {
      const { g } = c;
      if (g.phase !== 'play') return;
      if (running(g)) return field.parts.input(c, p, m);
      if (!m.tap || g.t - (g.hop[p.id] ?? -9) < 0.45) return;
      g.hop[p.id] = g.t;
      field.sound(c, 'hop');
    },
    // During the chase somebody new is a guest, a potato with their face on it, and whoever comes back has their own one again.
    join(c, p) {
      const { g } = c;
      if (!g.cast) return; // the rules are still up
      castOf(c, p.id);
      if (!running(g) || !g.b) return;
      const old = g.b['gone' + p.id];
      if (old) {
        delete g.b['gone' + p.id];
        g.b[p.id] = { ...old, id: p.id, robot: false, last: g.t - g.from, ix: 0, iy: 0 };
      } else if (!g.b[p.id]) g.b[p.id] = { id: p.id, ...field.somewhere(c), vx: 0, vy: 0, ix: 0, iy: 0, size: 0.6, last: g.t - g.from, flip: 0 }; // prettier-ignore
    },
    leave(c, p) {
      const { g } = c,
        b = g.b && g.b[p.id];
      if (!b) return;
      delete g.b[p.id];
      if (running(g) && b.art) g.b['gone' + p.id] = { ...b, id: 'gone' + p.id, robot: true };
    },
    name: 'Who Drives Me?',
    min: 3,
    color: '#b8336a',
    icon: '<path d="M10 33c-3-14 5-20 14-20s17 6 14 20c-6 4-22 4-28 0z"/><path d="M15 35l-2 8H9M22 36v7h-4M27 36v7h4M34 35l2 8h4"/><path d="M18 22v3M30 22v3M19 29q5 4 10 0"/><path d="M20 7c0-5 8-5 8-1 0 3-4 2-4 5"/><path d="M6 22L2 18M42 22l4-4"/>',
    blurb: t('Your drawing runs, and somebody else drives'),
    legend: [
      { svg: APPLE, word: '+' + BITE },
      { svg: HEART, word: '+' + HUG },
      { svg: ASK, word: '+' + FOUND },
    ],
    thumb: 'draw',
    rules: [
      { text: t('Draw something that can walk.'), pic: 'pencil' },
      { text: t('Somebody else secretly drives it. You drive another one.'), pic: 'secret' },
      { text: t('Push against your OWN drawing: a hug! But don’t get caught!'), pic: 'heart' },
    ],
    scoring: [
      { n: '+' + HUG, what: t('a hug with your own drawing, 3 times at most') },
      { n: '+' + FOUND, what: t('you guess your driver, or nobody guesses you') },
    ],
    look: { page: ['#8a5a34', '#5b3819'], pattern: 'wood', accent: '#ffd23f', font: 'hand', round: 'label', clock: 'label', field: 'wide', players: 'hidden', phone: '#3d2314' }, // prettier-ignore
  };
};
