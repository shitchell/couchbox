// Shh, Lolo! Grandpa sleeps with a plate of snacks on his belly, and all of you take them, one at a time, without a word or a sign. Two hands
// within a second wake him up, and everything goes back. From round 2 he opens one eye now and then: then no hand may be out at all. And
// after all that silence, the end is the other way round: one big flan, and everybody at once.
// When somebody pressed is what counts, not when we heard of it (when() below). A hand is on its way for a second, plus LATE for messages
// that take long, and only then does it get its snack.
module.exports = ({ rounds, arena, say, award, who, played, secretly, asking, believed, any }) => {
  // ---- three languages. The ## is never shown.
  const TEXTS = {
    'Shh…': ['Shh…', '嘘……'],
    'Merienda time': ['Merienda na', '下午茶时间'],
    'He opens one eye!': ['Dumidilat ang isang mata!', '他会睁开一只眼！'],
    'Midnight snack': ['Midnight snack', '半夜偷吃'],
    'The big flan: everybody at once!': ['Ang malaking leche flan: sabay-sabay!', '大布丁：大家一起上！'],
    'Yum! Now somebody else.': ['Sarap! Iba naman.', '真香！换别人来。'],
    'Your hand is asleep…': ['Tulog pa ang kamay mo…', '你的手睡着了……'],
    'He’s awake! Tap to giggle!': ['Gising na siya! I-tap para humagikgik!', '他醒了！点一下偷笑！'],
    'It was you! Tap to say sorry!': ['Ikaw ’yun! I-tap para mag-sorry!', '就是你！点一下说对不起！'],
    'Shh… he’s falling asleep again.': ['Shh… nakakatulog na ulit siya.', '嘘……他又要睡着了。'],
    'Got it! Tap to jump!': ['Ayos! I-tap para tumalon!', '到手！点一下跳起来！'],
    'ALL TOGETHER!': ['SABAY-SABAY!', '大家一起！'],
    'NOW!': ['NOW NA!', '现在！'],
    'Nobody? Mine!': ['Wala? Akin na!', '没人要？ 我吃！'],
    'I was awake!': ['Gising ako!', '我一直醒着！'],
    'Steal Grandpa’s snacks. Don’t say a word': ['Kunin ang merienda ni Lolo. Walang iingay!', '偷吃爷爷的点心，别出声'],
    'Take his snacks, one hand at a time. No talking, no signs!': ['Kumuha ng merienda, paisa-isang kamay lang. Bawal magsalita o sumenyas!', '拿点心时，全场一次只能有一只手。不许说话，不许打手势！'],
    'Two hands within a second? He wakes, it all goes back. Your best run counts.': ['Dalawang kamay sa isang segundo? Gising siya, balik lahat. Pinakamaraming sunod-sunod ang bilang.', '一秒内伸出两只手？他就醒了，点心全放回去。算最好的一次。'],
    'Tap = grab!': ['Tap = dampot!', '点一下 = 拿一个！'],
    'Your hand is sound asleep… Shh!': ['Himbing na himbing ang kamay mo… Shh!', '你的手睡得可香了……嘘！'],
    'Hands ready… 3, 2, 1': ['Ihanda ang kamay… 3, 2, 1', '准备好手……3，2，1'],
    'NOW! Grab the flan!': ['NOW NA! Kunin ang flan!', '现在！抓布丁！'],
    'Nobody twice in a row. And one eye open? Hands off!': ['Bawal kumuha nang 2 beses na magkasunod. At pag nakadilat ang isang mata, walang gagalaw!', '同一个人不能连拿两次。他睁开一只眼时，手别动！'],
    'Best run: {n} snacks, so +{p} for everybody': ['Pinakamaraming sunod-sunod: {n} merienda, kaya +{p} sa lahat', '最多一口气拿了 {n} 个：每人 +{p}'],
    'Empty plate: +{p} more for everybody': ['Simot ang plato: +{p} pa sa lahat', '盘子空了：每人再 +{p}'],
    'each snack, for everybody': ['bawat merienda, para sa lahat', '每份点心，每人得'],
    'you took it': ['ikaw ang kumuha', '是你拿的'],
    'An empty plate, and he’s still asleep!': ['Simot ang plato, at tulog pa rin siya!', '盘子空了，他还在睡！'],
    '{n} in one go. Then came the roar!': ['{n} na sunod-sunod. Tapos, sumigaw si Lolo!', '一口气拿了 {n} 个，然后他大吼一声！'],
    '{n} in one go, and he never noticed': ['{n} na sunod-sunod, at hindi niya napansin', '一口气拿了 {n} 个，他完全没发现'],
    'Only one snack. Shh, softer!': ['Isa lang ang nakuha. Shh, dahan-dahan!', '只拿到一个。嘘，轻一点！'],
    'Not one snack! What a light sleeper.': ['Wala ni isa! Ang babaw ng tulog niya.', '一个都没拿到！他睡得真浅。'],
    'Grandpa was awake the whole time!': ['Kanina pa pala gising si Lolo!', '原来爷爷一直都醒着！'],
    'SPLAT! Not enough hands for the flan.': ['BLAG! Kulang ang kamay para sa flan.', '啪叽！手不够，布丁掉了。'],
    'Quietest fingers: {name}, {n} snacks': ['Pinakatahimik na daliri: {name}, {n} merienda', '最轻的手指：{name}，{n} 个点心'],
    'Loudest hands: {name}': ['Pinakamaingay na kamay: {name}', '最吵的手：{name}'],
  }; // prettier-ignore
  const add = (en, tl, zh) => {
    say.words.tl.ui[en + '##lolo'] = tl;
    say.words.zh.ui[en + '##lolo'] = zh;
  };
  for (const [en, [tl, zh]] of Object.entries(TEXTS)) add(en, tl, zh);
  const t = (en, values) => {
    if (!TEXTS[en]) throw Error('no such text: ' + en);
    return say(en + '##lolo', values);
  };

  // ---- the rules in numbers, in seconds
  const WINDOW = 1, // two hands closer together than this wake him
    LATE = 0.3, // and this long we wait for somebody who pressed in that second
    GO = 0.8, // a hand's way to the plate
    WARN = 1.2, // no more snoring: he's about to open an eye
    SEEN = 0.5, // ...and from here on people can have noticed that
    HUSH = 0.8,
    ROAR = 4.8,
    BACK = 2.4, // ...and from here on the snacks fly back
    CALM = 2.7, // ...of which this long everybody can giggle. Then the phones say shh
    STILL = 0.6, // and presses right after it were still meant for that
    DARE = [12, 8], // nobody dares: he takes one himself. The first time, and then
    AGAIN = 8, // after so long without any hand, whoever was last may go again: maybe nobody else wants to
    NAPS = [2.5, 12, 18], // how long a hand sleeps that woke him, for the first, second and third time in a round
    CHILD = 7, // a small child's hand sleeps this long after each snack
    ZERO = 5, // the big flan: when everybody has to press, from its start
    SECS = [40, 45, 50],
    MOST = 12; // people, and snacks

  // ---- pictures: what goes in a 100 x 100 svg
  const INK = '#3b2417',
    SKIN = '#dda074',
    PALM = '#ffd9b0',
    path = (d, fill = 'none', w = 2.5, color = INK) =>
      `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
    oval = (x, y, rx, ry, fill, w = 2.5, color = INK) =>
      `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w ? ` stroke="${color}" stroke-width="${w}"` : ''}/>`,
    dot = (x, y, r = 2, color = INK) => oval(x, y, r, r, color, 0),
    // A line with a dark edge
    limb = (d, color, w, edge = 5) => path(d, 'none', w + edge) + path(d, 'none', w, color);

  const SNACKS = [
    // pandesal
    path('M10 60q0-32 40-32t40 32q0 16-40 16T10 60z', '#e3a04f', 5) + path('M22 50q8-12 26-13', 'none', 5, '#f6cd8c') + dot(56, 44, 2, '#f9e2b5') + dot(68, 52, 2, '#f9e2b5') + dot(44, 56, 2, '#f9e2b5'),
    // ube cake
    path('M12 44L74 26q14 4 14 18v26L12 78z', '#8e4ec6', 5) + path('M12 60L88 54', 'none', 6, '#fff') + path('M12 44L74 26q14 4 14 18z', '#fff', 5) + oval(58, 26, 8, 8, '#e23b2e', 4),
    // banana cue
    path('M4 74L96 30', 'none', 7) + path('M4 74L96 30', 'none', 3.5, '#e8c48a') + limb('M26 52q12 16 22 12', '#e08a1e', 15) + limb('M50 40q12 16 22 12', '#e08a1e', 15) + path('M28 54q8 9 14 9M52 42q8 9 14 9', 'none', 3.5, '#ffd27a'),
    // a halved mango
    path('M12 58q4-34 40-34 36 0 38 30-4 26-40 26T12 58z', '#ffb52e', 5) + path('M24 58q4-22 28-23 24 0 27 20-4 14-28 14T24 58z', '#ffd95c', 0) + path('M38 38l-6 26M52 36v31M66 38l5 24M28 50h48', 'none', 3, '#f09a12'),
    // a donut
    oval(50, 52, 38, 32, '#d98d43', 5) + path('M16 50q2-26 34-26t34 26q-4 10-12 4t-14 4-16 0-14-2-12-6z', '#ff7fae', 4) + oval(50, 47, 11, 7, '#8b5426', 4) + path('M30 38l6-3M60 31l5 4M70 44l5-4M36 52l4 3', 'none', 4, '#fff'),
    // lumpia
    limb('M20 66L72 34', '#d98d2b', 20) + limb('M32 78L84 46', '#eda53a', 20) + path('M40 70l10-6M60 58l10-6M30 56l10-6', 'none', 3.5, '#a9651a'),
  ]; // prettier-ignore

  // His head. eyes, mouth and what's more differ; everything else stays
  const HEAD = (eyes, mouth, { red, lift = 0, brows, front = '' } = {}) => {
      const skin = red ? '#e8714f' : SKIN,
        [a, b] = brows || [
          'M27 41q7-5 15 0',
          'M58 41q8-5 15 0',
        ];
      return (
        oval(18, 54, 7, 9, skin) + oval(82, 54, 7, 9, skin) +
        path('M20 46q-9-4-7-14 6 1 9-2 2-8 10-9l-4 24zM80 46q9-4 7-14-6 1-9-2-2-8-10-9l4 24z', '#fff') +
        path('M20 52q-2-38 30-38t30 38q1 36-30 38-31-2-30-38z', skin) +
        path('M46 15q-6-10 2-12M51 14q0-9 7-10M56 15q6-7 10-4', 'none', 2.2, '#fff') + path('M46 15q-6-10 2-12M51 14q0-9 7-10M56 15q6-7 10-4', 'none', 1.2) +
        path('M38 25q12-4 24 0M41 31q9-3 18 0', 'none', 1.8, red ? '#a83a22' : '#b0774d') + oval(28, 62, 6, 4, '#f08a6c', 0) + oval(72, 62, 6, 4, '#f08a6c', 0) +
        eyes + limb(a, '#fff', 4.5, 3) + limb(b, '#fff', 4.5, 3) +
        mouth +
        `<g transform="translate(0 ${-lift})">` + path('M50 68q-6-5-13-3-10 2-14 12 9 1 14-1 8-1 13-4 5 3 13 4 5 2 14 1-4-10-14-12-7-2-13 3z', '#fff', 2.2) + '</g>' +
        oval(50, 60, 9, 7, red ? '#f08a6c' : '#e8ad80') + front
      ); // prettier-ignore
    },
    SHUT = path('M28 50q7 6 14 0M58 50q7 6 14 0', 'none', 2.8),
    wide = (x, r, px, py = 0, p = 3) => oval(x, 49, r, r, '#fff', 2.4) + dot(x + px, 49 + py, p),
    O = (rx, ry) => oval(50, 80, rx, ry, '#7a2230', 2.2),
    HEADS = {
      out: HEAD(SHUT, O(4, 3.4), { lift: 2 }),
      in: HEAD(SHUT, O(9, 7), { lift: 3 }),
      twitch: HEAD(path('M28 52l12-3-11-3M72 52l-12-3 11-3', 'none', 2.8), path('M42 81q4-4 8 0t8 0', 'none', 2.6), { brows: ['M27 38l15 5', 'M58 43l15-5'] }),
      eye: HEAD(wide(35, 9.5, 3.5, 0, 3.8) + path('M58 50q7 6 14 0', 'none', 2.8), path('M43 80h14', 'none', 2.6), { brows: ['M24 33q9-7 20-1', 'M58 43q8-4 15 0'] }),
      roar: HEAD(wide(34, 9.5, 2, 1, 2.6) + wide(66, 9.5, -2, 1, 2.6), path('M30 74q20-9 40 0 4 20-20 23-24-3-20-23z', '#6b1420') + oval(50, 91, 11, 5, '#ff7d8f', 0) + path('M41 73h8v7h-8z', '#fff', 1.8), { red: true, lift: 5, brows: ['M22 31l20 9', 'M58 40l20-9'] }),
      chew: HEAD(SHUT, path('M38 80q12 7 24 0', 'none', 2.6) + oval(74, 72, 9, 8, '#e8ad80', 2), { lift: 1 }),
      smile: HEAD(path('M27 51q8-10 16 0M57 51q8-10 16 0', 'none', 3), path('M33 76q17 24 34 0z', '#7a2230') + path('M46 77h7v5h-7z', '#fff', 1.6), { lift: 3 }),
      wink: HEAD(wide(35, 9, 1, 1, 4) + path('M57 48l13 4-13 3', 'none', 3), path('M33 76q17 24 34 0z', '#7a2230') + path('M46 77h7v5h-7z', '#fff', 1.6), { lift: 3, brows: ['M24 34q9-7 20-1', 'M58 42q8-4 15 0'] }),
      splat: HEAD('', path('M35 80q15 14 30 0z', '#7a2230'), {
        front: path('M12 40q2-26 38-28 38 2 39 29 3 14-6 15-3 13-9 12-4 0-5-9-6 1-9 9-5 9-11 0-3-9-9-7-3 14-10 13-7-2-7-15-10-3-11-19z', '#f7b733') + path('M20 32q8-13 26-13M66 52v9M36 52v7', 'none', 4, '#ffe08a') + oval(35, 45, 7, 7, '#fff', 2.2) + dot(36, 45, 3) + oval(65, 45, 7, 7, '#fff', 2.2) + dot(64, 45, 3),
      }),
    }; // prettier-ignore

  // The chair: rattan, with a round back
  const CHAIR = (() => {
      const cane = '#c8893f',
        ribs = [-60, -36, -12, 12, 36, 60].map(a => {
          const x = Math.sin((a * Math.PI) / 180),
            y = Math.cos((a * Math.PI) / 180);
          return `M${(50 + x * 8).toFixed(1)} ${(50 - y * 8).toFixed(1)}L${(50 + x * 29).toFixed(1)} ${(33 - y * 26).toFixed(1)}`;
        });
      return (
        oval(50, 94, 40, 4.5, '#000" fill-opacity=".16', 0) +
        path('M18 60q-6-56 32-57 38 1 32 57z', '#e9b46a', 5) + path('M18 60q-6-56 32-57 38 1 32 57z', '#e9b46a', 2.6, cane) + path('M24 60q-4-49 26-50 30 1 26 50', 'none', 1.6, '#a96c2a') +
        path(ribs.join(''), 'none', 1.5, '#a96c2a') +
        path('M16 66v26M84 66v26', 'none', 5.5) + path('M16 66v26M84 66v26', 'none', 3, cane) + path('M14 64h72v20H14z', '#d99a4e') + path('M14 70h72M14 77h72', 'none', 1, '#a96c2a')
      ); // prettier-ignore
    })(),
    // Everything of him that keeps still: shoulders, arms on the armrests, shorts and slippers
    BODY =
      path('M27 40q2-13 23-13t23 13l5 26H22z', '#fff', 1.6) +
      path('M39 28q0 10 11 10t11-10l-3-3H42z', SKIN, 1.6) +
      limb('M29 38Q15 48 14 62', SKIN, 10, 2.6) + limb('M71 38Q85 48 86 62', SKIN, 10, 2.6) +
      limb('M9 65h15M76 65h15', '#c8893f', 5, 2.6) + oval(15, 63, 6.5, 4.6, SKIN, 1.6) + oval(85, 63, 6.5, 4.6, SKIN, 1.6) + path('M12 62v4M15 62v5M18 62v4M82 62v4M85 62v5M88 62v4', 'none', 1.1) +
      limb('M40 82L34 92M60 82L66 92', SKIN, 9, 2.6) +
      path('M26 74h48l2 16H53l-3-6-3 6H24z', '#4d8dff', 1.6) + path('M26 80h48M25 86h21M54 86h21M33 74l-1 16M41 74v16M59 74v16M67 74l1 16', 'none', 1.2, '#cfe0ff') +
      oval(33, 95, 8, 4.6, '#e23b2e', 1.6) + oval(67, 95, 8, 4.6, '#e23b2e', 1.6) + oval(33, 93.4, 5.5, 3, SKIN, 1.2) + oval(67, 93.4, 5.5, 3, SKIN, 1.2) + path('M27 95q6-5 12 0M61 95q6-5 12 0', 'none', 1.8, '#8f1a12'), // prettier-ignore
    BELLY =
      path('M4 46q2-36 46-36t46 36q0 36-46 38Q4 82 4 46z', '#fff', 2.2) +
      path('M12 68q38 14 76 0-8 15-38 16-30-1-38-16z', SKIN, 2.2) + path('M48 77q2 3 5 0', 'none', 2) + path('M20 34q-8 10-6 24M80 34q8 10 6 24', 'none', 2, '#d5dbe6'), // prettier-ignore
    PLATE =
      oval(50, 52, 47, 9, '#000" fill-opacity=".15', 0) + oval(50, 49, 47, 10, '#f4fbff', 2) + oval(50, 48, 37, 6.5, '#d8ecf7', 1.2, '#7fb6d6') + path('M8 48l5 1M16 43l5 1M30 40.5l4 1M66 41.5l4-1M79 44l5-1M87 49l5-1', 'none', 1.6, '#3f8fc4'), // prettier-ignore
    FLAN =
      oval(50, 74, 46, 11, '#c9670c', 2) + path('M18 36L10 72q0 10 40 10t40-10l-8-36z', '#ffc545', 2) + path('M18 36q-3 14 3 14t5 6 7 0 6-4 7 8 7-1 6-6 7 5 6-7 7 1 5-16z', '#b9560a', 0) + oval(50, 36, 32, 9, '#d9750f', 2) + path('M30 34q8-4 18-4', 'none', 3, '#ffb35c') + oval(50, 29, 5, 5, '#e23b2e', 1.8) + path('M50 24q1-6 6-7', 'none', 1.6); // prettier-ignore

  // Hands reach to the right; they're mirrored on the other side
  const hand = color =>
      path('M30 37L48 16M52 38L84 27M54 47L93 43M54 57L90 60M50 66L78 74', 'none', 17) + path('M24 34h24q12 2 12 18T44 70H24z', PALM, 5) +
      path('M30 37L48 16M52 38L84 27M54 47L93 43M54 57L90 60M50 66L78 74', 'none', 12, PALM) + path('M26 38h20q10 4 10 15T44 66H26z', PALM, 0) + path('M3 30h22v44H3z', color, 5) + path('M20 32v40', 'none', 4, '#fff'), // prettier-ignore
    ZZ = (x, y, k) => path(`M${x} ${y}h${11 * k}l${-11 * k} ${13 * k}h${11 * k}`, 'none', 4.5 * k + 4) + path(`M${x} ${y}h${11 * k}l${-11 * k} ${13 * k}h${11 * k}`, 'none', 4.5 * k, '#fff'), // prettier-ignore
    asleep = color =>
      path('M24 48h30q26-2 30 14 2 18-20 20H24z', PALM, 5) + path('M62 80q-2-9 6-9M50 81q-2-9 6-9', 'none', 3.5) + path('M38 62q4 5 9 0M56 60q4 5 9 0', 'none', 3.5) + path('M3 42h22v44H3z', color, 5) + path('M20 44v40', 'none', 4, '#fff') + ZZ(44, 24, 1) + ZZ(68, 6, 1.3), // prettier-ignore
    cross =
      path('M16 16L84 84M84 16L16 84', 'none', 19, '#fff') + path('M16 16L84 84M84 16L16 84', 'none', 12, '#e5132e');

  // The room
  const FRAME = path('M12 6h76v88H12z', '#a8692f', 4) + path('M20 14h60v72H20z', '#dff0e4', 3),
    grandma = shock =>
      FRAME + path('M26 86q2-22 24-22t24 22z', '#b45fc9', 3) + oval(50, 42, 19, 20, '#eec39c', 3) + path('M30 42q-4-26 20-26t20 26q-4-14-20-14T30 42z', '#d9dbe8', 3) + oval(50, 14, 8, 6, '#d9dbe8', 3) +
      oval(42, 43, shock ? 6.5 : 5.5, shock ? 7 : 5.5, '#fff', 2.4) + oval(58, 43, shock ? 6.5 : 5.5, shock ? 7 : 5.5, '#fff', 2.4) + path('M47.5 43h5', 'none', 2) + dot(shock ? 43 : 43.5, 44, shock ? 1.6 : 2.2) + dot(shock ? 57 : 59.5, 44, shock ? 1.6 : 2.2) +
      (shock ? oval(50, 55, 4, 4.5, '#7a2230', 2) : path('M43 53q7 6 14 0', 'none', 2.6)), // prettier-ignore
    SKY = [
      ['#a7e0ff', oval(68, 32, 11, 11, '#ffe05c', 0) + path('M18 40q4-10 12-6 6-8 13 0 9 0 6 8H22q-6 0-4-2z', '#fff', 0)],
      ['#ff9c5b', oval(52, 62, 17, 17, '#ffe08a', 0) + path('M14 34h26M54 26h30', 'none', 4, '#ffd0a3')],
      ['#1c2454', path('M62 20a16 16 0 1 0 14 24 13 13 0 0 1-14-24z', '#fff3b0', 0) + [[24, 26], [36, 44], [80, 20], [28, 60]].map(([x, y]) => dot(x, y, 2.2, '#fff')).join('')], // prettier-ignore
    ].map(([sky, more]) =>
      path('M8 8h84v78H8z', sky, 5) + more + path('M10 74q14-12 28-3 16-10 28-1 12-7 24 2v13H10z', '#4b9a4e', 0) +
      path('M50 8v78M8 46h84', 'none', 8) + path('M50 8v78M8 46h84', 'none', 4.5, '#fff') + path('M8 8h84v78H8z', 'none', 9) + path('M8 8h84v78H8z', 'none', 5, '#fff') + path('M2 88h96v7H2z', '#fff', 3)
    ), // prettier-ignore
    CAT = path('M10 82q-4-30 28-34 34-4 46 16 8 20-8 22H18q-8 0-8-4z', '#f0954a', 3.5) + path('M34 50l-2 13M48 47v13M62 50l3 11', 'none', 4, '#c26a22') + path('M58 84q-26 6-34-4', 'none', 11) + path('M58 84q-26 6-34-4', 'none', 6, '#f0954a') +
      path('M60 60l1-16 11 8h8l10-9 3 16q4 24-17 25-20-1-16-24z', '#f0954a', 3.5) + path('M66 67q4 4 7 0M80 67q4 4 7 0', 'none', 3) + path('M74 74l3 3 3-3z', '#ff8fa3', 1.6), // prettier-ignore
    CATUP = path('M22 84q-6-62 26-46 28-16 30 46l-9 1-5-20-14 2-10-2-7 20z', '#f0954a', 3.5) + path('M22 62Q2 50 10 16', 'none', 12) + path('M22 62Q2 50 10 16', 'none', 7, '#f0954a') + path('M10 16l-7-4M10 22l-9 2M12 30l-8 5M12 14l5-6', 'none', 3) +
      path('M36 34l-2-22 14 9h12l14-10v23q2 21-18 21-21 0-20-21z', '#f0954a', 3.5) + oval(47, 34, 6, 7, '#fff', 2.4) + oval(64, 34, 6, 7, '#fff', 2.4) + dot(47, 34, 2) + dot(64, 34, 2) + oval(55, 46, 4, 5, '#7a2230', 2), // prettier-ignore
    TABLE = path('M8 50h84v9H8z', '#a8692f', 3.5) + path('M20 59l-5 36M80 59l5 36', 'none', 7) + path('M20 59l-5 36M80 59l5 36', 'none', 3.5, '#a8692f') +
      path('M20 22h50v28H20z', '#d8492f', 3.5) + oval(34, 36, 8.5, 8.5, '#ffe9c4', 3) + path('M48 31h16M48 37h16M48 43h9', 'none', 2.5, '#ffe9c4') + path('M62 22L78 2', 'none', 2.6) + dot(78, 2, 3) + path('M80 50q-3-12 3-14t6 14z', '#7ec8ff', 2.5), // prettier-ignore
    FLOOR = planks => {
      const [wood, seam] = planks;
      return `<path d="M0 50h100v50H0z" fill="${wood}"/><path d="M0 51.2h100" stroke="#fff" stroke-opacity=".35" stroke-width="2.4"/><path d="M0 60h100M0 71h100M22 52v8M71 52v8M46 60v11M92 60v11M14 71v14M64 71v14" stroke="${seam}" stroke-width=".7"/>`;
    },
    BOARD = path('M6 10h88v76H6z', '#a8692f', 4) + path('M13 17h74v62H13z', '#2f5d4a', 2.5),
    RECORD = BOARD + path('M50 0l6 12 13 2-10 9 3 13-12-7-12 7 3-13-10-9 13-2z', '#ffd23f', 3), // prettier-ignore
    COUNT = path('M50 6q30 0 42 22-9 1-9 9-10 0-9 12 8 4 18-2 1 45-42 46Q8 92 8 50 8 7 50 6z', '#d98d43', 4) + dot(24, 34, 4, '#8b5426') + dot(38, 18, 4, '#8b5426') + dot(22, 66, 4, '#8b5426') + dot(74, 76, 4, '#8b5426') + dot(44, 82, 3.5, '#8b5426'); // prettier-ignore

  // A balloon with words. They're drawn, so that they can be large, and each language has its own.
  const words = (en, draw) => {
      const [tl, zh] = TEXTS[en];
      add(draw(en), draw(tl), draw(zh));
      return say(draw(en) + '##lolo');
    },
    // How wide it is, in letters: a Chinese one is as wide as two
    wideness = text => [...text].reduce((n, ch) => n + (/[⺀-鿿＀-￯]/.test(ch) ? 1.75 : /[il’ !.,…]/.test(ch) ? 0.55 : 1.05), 0), // prettier-ignore
    // On two lines, if there's a space in the middle somewhere
    twoLines = (text, y, most, tall, color) => {
      const cut = text.indexOf(' ');
      if (cut < 0) return letters(text, y, most, tall * 1.3, color);
      return (
        letters(text.slice(0, cut), y - tall * 0.52, most, tall, color) +
        letters(text.slice(cut + 1), y + tall * 0.52, most, tall, color)
      );
    },
    letters = (text, y, most, tall, color, edge) => {
      const size = Math.min(tall, (most / wideness(text)) * 1.55).toFixed(1);
      return `<text x="50" y="${(y + size * 0.36).toFixed(1)}" font-family="sans-serif" font-weight="900" font-size="${size}" text-anchor="middle" fill="${color}"${edge ? ` stroke="${edge}" stroke-width="${(size / 7).toFixed(1)}" stroke-linejoin="round" paint-order="stroke"` : ''}>${text}</text>`;
    },
    BANG =
      'M50 20l9 9 13-8 3 11 18-4-6 11 12 5-10 8 9 11-16 0-2 12-15-6-9 11-9-10-14 8-3-12-20 3 7-12-15-5 12-8-9-10 17-1 1-13 15 8z',
    CLOUD = 'M22 66Q3 65 5 50 4 36 20 37 26 22 42 29 56 18 67 30 86 26 88 40 99 46 92 57 86 69 72 65 60 75 46 68 32 74 22 66z', // prettier-ignore
    SIGN = {
      who: path(BANG, '#fff', 2) + letters('HOY!!', 47, 64, 30, '#c2202f'),
      mine: words('Nobody? Mine!', s => path(CLOUD, '#fff', 2) + path('M22 74l-9 12', 'none', 0) + oval(24, 76, 5, 4, '#fff', 2) + oval(14, 86, 3, 2.6, '#fff', 2) + twoLines(s, 48, 62, 15, INK)), // prettier-ignore
      awake: words('I was awake!', s => path('M12 28h76q9 0 9 9v16q0 9-9 9H32L14 80l5-18h-7q-9 0-9-9V37q0-9 9-9z', '#fff', 2) + letters(s, 45, 80, 20, INK)), // prettier-ignore
      together: words('ALL TOGETHER!', s => letters(s, 50, 92, 22, '#ffd23f', INK)),
      now: words('NOW!', s => letters(s, 50, 84, 34, '#fff', '#c2202f')),
    };

  const NUMBER = n => oval(50, 50, 42, 42, '#ffd23f', 4) + letters(String(n), 50, 70, 66, '#fff', INK);
  const DREAMS = [
      oval(50, 46, 14, 8, '#7fc4e8', 2) + path('M63 46l10-8v16z', '#7fc4e8', 2) + dot(42, 44, 1.8), // a fish
      path('M50 60C30 46 32 34 41 34q7 0 9 7 2-7 9-7c9 0 11 12-9 26z', '#ff5d7c', 2), // love
      path('M44 52L66 34', 'none', 8) + path('M44 52L66 34', 'none', 4.5, '#5d5f6e') + oval(68, 32, 8, 8, '#9aa0b0', 2) + path('M30 40v-9l8-2v9M30 40a2 2 0 1 1-1-2M38 38a2 2 0 1 1-1-2', 'none', 2), // karaoke
    ].map(s => path(CLOUD, '#fff', 2) + oval(24, 77, 5, 4, '#fff', 2) + oval(13, 88, 3, 2.6, '#fff', 2) + s); // prettier-ignore

  // Everything there is. r is half of it, divided by 1.15: a picture is 2.3 r wide.
  const box = (wide, svg) => ({ r: wide / 2.3, svg }),
    PLANKS = [['#c98a52', '#9c6435'], ['#b0703f', '#86502a'], ['#4d3d5e', '#382c47']]; // prettier-ignore
  const kinds = {
    chair: box(900, CHAIR),
    body: box(800, BODY),
    belly: box(470, BELLY),
    plate: box(480, PLATE),
    flan: box(330, FLAN),
    slice: box(95, FLAN),
    nose: box(
      100,
      oval(50, 50, 44, 44, '#d7f1ff" fill-opacity=".75', 3, '#6fb3d6') + path('M30 34q6-10 16-11', 'none', 7, '#fff')
    ),
    zz: box(130, ZZ(18, 52, 2) + ZZ(58, 14, 2.4)),
    heart: { picture: 'heart', r: 34 },
    n3: box(330, NUMBER(3)),
    n2: box(330, NUMBER(2)),
    n1: box(330, NUMBER(1)),
    hold: box(
      270,
      oval(50, 50, 46, 46, '#fff', 3) +
        `<g transform="translate(14 14) scale(.74)">${hand('#8a94a8')}</g>` +
        path('M20 20L80 80', 'none', 9, '#e5132e') +
        oval(50, 50, 41, 41, 'none', 10, '#e5132e')
    ),
    glow: box(330, path(BANG, '#ffe05c', 0)),
    cup: box(
      120,
      path('M28 14h44v22q0 24-22 26-22-2-22-26z', '#ffd23f', 4) +
        path('M28 20H12q0 22 18 24M72 20h16q0 22-18 24', 'none', 5) +
        path('M50 62v14M32 84q0-8 18-8t18 8z', '#ffd23f', 4)
    ),
    pillow: box(
      150,
      path('M8 34q-6-12 8-10 34 6 68 0 14-2 8 10-6 20 0 38 6 12-8 10-34-6-68 0-14 2-8-10 6-18 0-38z', '#cfe3ff', 3.5) +
        path('M20 34q30 5 60 0M20 72q30-5 60 0', 'none', 2.5, '#8fb0e0')
    ),
    record: box(150, RECORD),
    count: box(150, COUNT),
    grandma: box(170, grandma()),
    shock: box(170, grandma(true)),
    cat: box(170, CAT),
    catup: box(190, CATUP),
    table: box(210, TABLE),
    gap: box(230, path('M50 2l9 13 15-7 2 17 17 0-6 15 13 9-13 9 6 15-17 0-2 17-15-7-9 13-9-13-15 7-2-17-17 0 6-15-13-9 13-9-6-15 17 0 2-17 15 7z', '#c2202f', 3)), // prettier-ignore
    look: box(250, path('M4 50q46-52 92 0-46 52-92 0z', '#fff', 5) + oval(50, 50, 21, 21, '#8b5a2b', 4) + dot(50, 50, 10) + dot(57, 43, 5, '#fff')), // prettier-ignore
  };
  SKY.forEach((svg, i) => (kinds['window' + i] = box(270, svg)));
  PLANKS.forEach((p, i) => (kinds['floor' + i] = box(804, FLOOR(p))));
  SNACKS.forEach((svg, i) => (kinds['snack' + i] = box(88, svg)));
  DREAMS.forEach((svg, i) => (kinds['dream' + i] = box(250, svg)));
  for (const name of Object.keys(HEADS)) kinds['h_' + name] = box(330, HEADS[name]);
  for (const name of Object.keys(SIGN)) kinds['s_' + name] = box({ who: 440, together: 900, now: 760, awake: 480 }[name] || 380, SIGN[name]); // prettier-ignore
  // Each player's own: these get their colors in tv()
  for (let i = 0; i < MOST; i++) {
    kinds['hand' + i] = box(105, '<g/>');
    kinds['nap' + i] = box(105, '<g/>');
    kinds['arm' + i] = box(74, '<g/>');
  }
  const NAMES = Object.keys(kinds),
    INDEX = Object.fromEntries(NAMES.map((name, i) => [name, i])),
    WALLS = ['#f3c97c', '#e79a6a', '#39407a'];

  // ---- drawings for the phones, with their six pens
  const line = (c, ...p) => ({ c, p }),
    ring = (c, x, y, rx, ry = rx, from = 0, to = 6.4) => {
      const p = [];
      for (let i = 0; i <= 20; i++) p.push(Math.round(x + Math.cos(from + ((to - from) * i) / 20) * rx), Math.round(y + Math.sin(from + ((to - from) * i) / 20) * ry)); // prettier-ignore
      return line(c, ...p);
    },
    z = (x, y, s) => line(2, x, y, x + s, y, x, y + s * 1.1, x + s, y + s * 1.1),
    SKETCH = {
      nap: [line(0, 150, 420, 150, 800, 260, 800, 260, 420, 150, 420), line(0, 260, 450, 560, 440, 740, 470, 800, 560, 790, 690, 700, 770, 260, 780), line(0, 610, 770, 600, 690, 670, 690), line(0, 500, 775, 490, 695, 560, 695), ring(0, 420, 560, 45, 35, 0.2, 2.9), ring(0, 610, 560, 45, 35, 0.2, 2.9), z(500, 230, 90), z(660, 80, 140)],
      yum: [ring(0, 500, 520, 330), ring(0, 370, 440, 60, 60, 3.3, 6.1), ring(0, 630, 440, 60, 60, 3.3, 6.1), ring(1, 500, 600, 150, 110, 0, 3.15), line(1, 350, 600, 650, 600), ring(5, 700, 620, 70, 60), line(5, 880, 700, 900, 720), line(5, 860, 800, 880, 830), line(5, 780, 860, 790, 890)],
    }; // prettier-ignore

  // ---- helpers
  const PILE = n => {
      // Where each snack lies, the lowest first
      const out = [];
      let row = 1;
      while ((row * (row + 1)) / 2 < n && row < 5) row++;
      for (let y = 0; out.length < n; y++, row = Math.max(1, row - 1)) {
        const has = Math.min(row, n - out.length);
        for (let i = 0; i < has; i++) out.push([(i - (has - 1) / 2) * 76, -y * 52]);
      }
      return out;
    },
    PLATE_AT = [800, 580],
    breath = g => Math.sin((g.t * Math.PI) / 2), // one in 4 seconds
    asleepNow = g => ['sleep', 'eat', 'grin'].includes(g.lolo.mode),
    since = g => g.t - g.lolo.at,
    mode = (g, name, more) => (g.lolo = { mode: name, at: g.t, ...more }),
    left = g => g.size - g.run.length - g.lost,
    snackKind = (g, i) => 'snack' + ((i * 5 + g.n) % SNACKS.length),
    ease = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 2,
    // Where somebody sits: in a column on each side, or two with many
    seat = (i, n) => {
      const side = i % 2,
        k = i >> 1,
        m = side ? n >> 1 : (n + 1) >> 1,
        two = m > 4,
        rows = two ? Math.ceil(m / 2) : m,
        row = two ? k >> 1 : k,
        x = two ? (k % 2 ? 250 : 90) : 135,
        gap = Math.min(230, 590 / Math.max(1, rows - 1)),
        y = 500 + (row - (rows - 1) / 2) * gap + (two && k % 2 ? 70 : two ? -20 : 0);
      return { x: side ? 1600 - x : x, y };
    },
    inward = b => (b.x < 800 ? 1 : -1);

  // When somebody pressed, in seconds of this round. An older server doesn't have believed(): then it's halfway the message's way.
  function when(c, p, m) {
    const at = believed ? believed(c, p, m.at) : c.now - (c.delay ? c.delay(p) : 0) / 2;
    return c.g.t - Math.max(0, Math.min(0.6, ((c.now - at) / 1000) * (c.speed || 1)));
  }
  const little = (c, id) => {
      const p = c.here.find(p => p.id === id);
      return !!(p && p.little);
    },
    napping = (g, id) => (g.naps[id] || 0) > g.t,
    // Whoever took the last one waits for somebody else, but not forever.
    full = (g, id) => g.last === id && g.t - g.quiet < AGAIN;

  function wake(c, ids, how) {
    const { g } = c;
    mode(g, 'hush', { ids, how });
    field.sound(c, 'spring');
  }
  function take(c, r) {
    const { g } = c,
      b = g.b[r.id];
    r.got = g.t;
    r.kind = snackKind(g, left(g) - 1);
    g.run.push(r.id);
    g.last = r.id;
    g.quiet = g.t;
    g.took[r.id] = (g.took[r.id] || 0) + 1;
    if (r.child) g.naps[r.id] = g.t + CHILD;
    if (g.run.length > g.best.length) {
      g.best = g.run.slice();
      g.lit = g.t;
    }
    if (g.best.length > g.record) g.record = g.best.length;
    field.sound(c, 'pop');
    if (b) field.float(c, { x: PLATE_AT[0], y: 400 }, g.run.length, '#fff');
  }
  function press(c, p, m) {
    const { g } = c,
      b = g.b[p.id],
      at = when(c, p, m),
      { mode: now } = g.lolo;
    if (!b) return;
    b.hop = g.t;
    g.tried[p.id] = true;
    if (now === 'roar')
      return void (
        field.every(c, 'giggle', 0.7) &&
        since(g) > 0.7 &&
        since(g) < CALM &&
        field.sound(c, g.lolo.ids.includes(p.id) ? 'quack' : 'giggle')
      );
    if (g.t - g.slept < STILL || (m.k && String(m.k).endsWith('roar'))) return; // that was still about the last thing
    if (g.flan) return grab(c, p, at);
    // Whoever was still in that second belongs to it too, also when we only hear it now.
    if (now === 'hush' && !p.little && !napping(g, p.id)) {
      const { ids, how } = g.lolo;
      if (!ids.includes(p.id) && g.last !== p.id && how === 'two' && at - g.reach[0].at < WINDOW) {
        ids.push(p.id);
        g.reach.push({ id: p.id, at });
      }
      return;
    }
    if (g.shut || !['sleep', 'warn', 'eye'].includes(now)) return;
    if (napping(g, p.id) || full(g, p.id) || g.reach.some(r => r.id === p.id && !r.eaten)) return;
    const out = g.reach.filter(r => !r.got);
    // A small child never wakes him. Their hand goes when it's quiet, and otherwise only waves.
    if (p.little) {
      if (now !== 'sleep' || out.length || left(g) < 1) g.naps[p.id] = g.t + 1.5;
      else g.reach.push({ id: p.id, at, child: true });
      return;
    }
    const r = { id: p.id, at },
      close = out.filter(x => !x.child && Math.abs(x.at - at) < WINDOW);
    if (!close.length && out.length >= left(g)) return; // that one is somebody else's already
    g.reach.push(r);
    if (close.length) {
      g.reach = g.reach.filter(x => x === r || close.includes(x)).sort((x, y) => x.at - y.at);
      return wake(c, g.reach.map(x => x.id), 'two'); // prettier-ignore
    }
    if (now === 'eye') wake(c, [p.id], 'eye');
    else if (now === 'warn' && at - g.lolo.at > SEEN) r.seen = true;
  }

  // ---- the end: one big flan
  function grab(c, p, at) {
    const { g } = c,
      f = g.flan,
      s = at - f.at;
    if (f.judged || f.hands[p.id] != null) return;
    if (s < ZERO - 0.15) {
      if (!(f.early[p.id] > g.t - 0.6)) field.sound(c, 'boing');
      f.early[p.id] = g.t;
    } else {
      f.hands[p.id] = g.t;
      field.sound(c, 'hop');
    }
  }
  function flan(c) {
    const { g } = c,
      f = g.flan,
      s = g.t - f.at;
    if (!f.fell && s > 0.7) {
      f.fell = true;
      field.sound(c, 'boing');
    }
    const n = Math.ceil(ZERO - s);
    if (n > 0 && n < 4 && n !== f.n) {
      f.n = n;
      field.sound(c, 'ding');
    }
    if (!f.go && s > ZERO) {
      f.go = true;
      field.sound(c, 'whistle');
    }
    if (!f.judged && s > ZERO + 2.4) {
      const big = c.here.filter(p => !p.little).length,
        hands = Object.keys(f.hands).length;
      f.judged = g.t;
      f.good = hands >= Math.max(Math.min(2, c.here.length), Math.ceil(big * 0.6));
      field.sound(c, f.good ? 'slideUp' : 'whistleFall');
    }
    if (!f.judged) return;
    const k = g.t - f.judged,
      moments = f.good
        ? [[0.8, () => field.sound(c, 'ding')], [1.9, () => field.sound(c, 'bonk')], [3.1, () => field.sound(c, 'laugh')], [3.9, () => field.sound(c, 'hooray')]]
        : [[0.6, () => { field.sound(c, 'splat'); field.burst(c, { x: 800, y: 230 }, '#f7b733', 30); }], [1.5, () => field.sound(c, 'bonk')], [2.9, () => field.sound(c, 'laugh')], [3.9, () => field.sound(c, 'giggle')]]; // prettier-ignore
    while (f.beat < moments.length && k > moments[f.beat][0]) moments[f.beat++][1]();
    f.done = k > 7;
  }

  // ---- one step of the rest
  function sleep(c) {
    const { g } = c,
      { lolo } = g,
      s = since(g),
      out = g.reach.filter(r => !r.got);
    // Hands that have been out for long enough, alone
    if (['sleep', 'warn'].includes(lolo.mode))
      for (const r of out) if (!r.seen && g.t - r.at > WINDOW + LATE) left(g) > 0 ? take(c, r) : (g.reach = g.reach.filter(x => x !== r)); // prettier-ignore
    for (const r of g.reach) {
      if (!r.got || r.eaten || g.t - r.got < 0.55) continue;
      r.eaten = true;
      field.sound(c, 'crunch');
      if (g.b[r.id]) field.burst(c, { x: g.b[r.id].x + inward(g.b[r.id]) * 80, y: g.b[r.id].y }, '#e3a04f', 6);
    }
    g.reach = g.reach.filter(r => !r.eaten);
    const free = !g.reach.length;
    // There's always somebody who may go: if everybody rests, the sleeping hands wake up, and then whoever was last.
    const big = c.here.filter(p => !p.little),
      stuck = () => big.length > 0 && big.every(p => napping(g, p.id) || full(g, p.id));
    if (free && lolo.mode === 'sleep' && stuck()) {
      // Those who woke him the least first
      for (const p of big.slice().sort((x, y) => (g.blame[x.id] || 0) - (g.blame[y.id] || 0)))
        if (stuck()) delete g.naps[p.id];
      if (stuck()) g.last = null;
    }
    if (lolo.mode === 'sleep') {
      const half = Math.floor(g.t / 2);
      if (half !== g.snored && s > 0.3) {
        g.snored = half;
        field.sound(c, half % 2 ? 'slideDown' : 'raspberry');
      }
      if (g.shut && free && left(g) < 1 && g.run.length) g.cleared = true; // the last one, just in time
      if (g.shut || !free) return;
      if (left(g) < 1) {
        mode(g, 'grin');
        g.cleared = true;
        field.sound(c, g.run.length ? 'hooray' : 'giggle');
      } else if (g.t > g.next) {
        mode(g, 'warn');
        field.sound(c, 'pop'); // the bubble on his nose
      } else if (g.t - g.quiet > DARE[Math.min(1, g.lost)] && s > 2) mode(g, 'eat');
      else if (g.t > g.dreams) {
        g.dreams = g.t + 9 + Math.random() * 5;
        g.dream = { at: g.t, i: any([0, 1, 2]) };
      }
    } else if (lolo.mode === 'eat') {
      if (!lolo.bit && s > 1) {
        lolo.bit = true;
        g.lost++;
        g.last = null;
        field.sound(c, 'crunch');
      }
      if (s < 3) return;
      g.quiet = g.t;
      mode(g, 'sleep');
    } else if (lolo.mode === 'warn') {
      const seen = g.reach.filter(r => r.seen && !r.got);
      if (s < WARN || g.reach.some(r => !r.seen && !r.got)) return;
      if (seen.length) return wake(c, seen.map(r => r.id), 'eye'); // prettier-ignore
      mode(g, 'eye', { secs: 1.5 + Math.random() * 1.2 });
      field.sound(c, 'boing');
    } else if (lolo.mode === 'eye') {
      if (s < lolo.secs) return;
      mode(g, 'sleep');
      g.next = g.t + 7 + Math.random() * 6;
      g.quiet = Math.max(g.quiet, g.t - 5);
    } else if (lolo.mode === 'hush') {
      if (s < HUSH) return;
      const { ids, how } = lolo,
        gap = how === 'two' ? Math.abs(g.reach[1].at - g.reach[0].at) : null;
      for (const id of ids) {
        g.woke[id] = (g.woke[id] || 0) + 1;
        g.blame[id] = (g.blame[id] || 0) + 1;
        // Who does it again and again has to wait a bit longer, so that the others get a chance.
        g.naps[id] = g.t + ROAR + NAPS[Math.min(NAPS.length, g.blame[id]) - 1];
      }
      mode(g, 'roar', { ids, how, gap, back: g.run.map((id, i) => ({ id, i })) });
      g.wakes++;
      Object.assign(g, { reach: [], run: [], lost: 0, last: null });
      field.sound(c, 'boom');
      field.burst(c, { x: 800, y: 250 }, '#ff6b3d', 26);
    } else if (lolo.mode === 'roar') {
      const beats = [[0.35, 'honk'], [1.3, 'silly'], [1.9, 'laugh'], [BACK, 'slideUp'], [BACK + 0.5, 'ding']]; // prettier-ignore
      lolo.beat = lolo.beat || 0;
      while (lolo.beat < beats.length && s > beats[lolo.beat][0]) field.sound(c, beats[lolo.beat++][1]);
      if (s < ROAR) return;
      mode(g, 'sleep');
      g.slept = g.quiet = g.t;
      g.next = Math.max(g.next, g.t + 6);
    } else if (lolo.mode === 'grin' && s > 3) g.finished = true;
  }

  const field = arena({
    back: WALLS[0],
    kinds,
    place: (c, p, i, n) => seat(i, n),
    step(c, dt) {
      const { g } = c,
        people = field.people(c),
        near = 1 - Math.exp(-9 * dt);
      if (g.flan) flan(c);
      else sleep(c);
      const { lolo } = g,
        caught = lolo.mode === 'roar' && since(g) < BACK ? lolo.ids.filter(id => g.b[id]) : [],
        wide = Math.min(640, 900 / Math.max(1, caught.length - 1));
      const tight = people.length > 6 ? 0.4 : 1; // hops, where somebody else's name is just above
      people.forEach((b, i) => {
        const k = caught.indexOf(b.id),
          to = k < 0 ? { ...seat(i, people.length), size: people.length > 6 ? 0.9 : 1.1 } : { x: 800 + (k - (caught.length - 1) / 2) * wide, y: 640, size: caught.length > 3 ? 1.6 : 2.3 }; // prettier-ignore
        b.sx = (b.sx ?? b.x) + (to.x - (b.sx ?? b.x)) * near;
        b.sy = (b.sy ?? b.y) + (to.y - (b.sy ?? b.y)) * near;
        b.size = Math.round(((b.size || 1.1) + (to.size - (b.size || 1.1)) * near) * 20) / 20;
        if (Math.abs(b.size - to.size) < 0.21) b.size = to.size;
        const party = lolo.mode === 'grin' || (g.flan && g.flan.judged && g.t - g.flan.judged > 3.1),
          glee = party ? (g.flan ? 16 : 34) : lolo.mode === 'roar' && k < 0 ? 16 : 0,
          hop =
            g.t - b.hop < 0.35 && !(k >= 0)
              ? Math.sin(((g.t - b.hop) / 0.35) * Math.PI) * (party || lolo.mode === 'roar' ? 45 : 10)
              : 0;
        b.x = b.sx + (k < 0 ? 0 : Math.sin(g.t * 40 + k) * 7);
        b.y = b.sy - Math.abs(Math.sin(g.t * 8 + i)) * glee * tight - hop * tight;
        b.ring = k >= 0 || (lolo.mode === 'hush' && lolo.ids.includes(b.id)) ? '#ff3b2f' : null;
      });
    },
  });

  // ---- the picture: rows for the TV, from what's in g. Every step anew; nothing of it is kept.
  function picture(c, f) {
    const { g } = c,
      { lolo } = g,
      s = since(g),
      o = [],
      people = field.people(c),
      fin = g.flan,
      k = fin && fin.judged ? g.t - fin.judged : -1, // since the flan went up, or fell
      put = (id, kind, x, y, { size = 1, flip, faint, word } = {}) => o.push([id, Math.round(x), Math.round(y), INDEX[kind], flip ? 1 : 0, Math.round(size * 100), faint ? 1 : 0, ...(word == null ? [] : [String(word)])]); // prettier-ignore
    const roar = lolo.mode === 'roar',
      loud = roar && s < BACK - 0.2,
      still = lolo.mode === 'warn' || lolo.mode === 'eye' || lolo.mode === 'hush' || (k > 1.9 && k < 3.1),
      air = still ? 0 : roar ? Math.sin(g.t * 30) : breath(g),
      day = Math.min(2, g.n - 1),
      shake = loud ? Math.sin(g.t * 47) * 9 : 0;

    // The room
    put('f0', 'floor' + day, 400, 740);
    put('f1', 'floor' + day, 1200, 740);
    put('window', 'window' + day, 1215, 345);
    put('grandma', roar ? 'shock' : 'grandma', 385, 345);
    // The star is the best run of this round, which is what counts: it lights up when it gets better, and when all goes back.
    const lit = g.best.length > 0 && !fin && ((roar && s > BACK + 0.4) || g.t - g.lit < 0.9);
    if (lit) put('glow', 'glow', 385, 165 + Math.sin(g.t * 9) * 4);
    put('record', 'record', 385, 160, { word: g.best.length, size: lit ? 1.3 : 1 });
    if (g.n > 1 && g.record) put('cup', 'cup', 385, 500, { word: g.record });
    put('table', 'table', 1240, 690);
    put(
      'cat',
      roar && s < BACK + 0.4 ? 'catup' : 'cat',
      365,
      715 - (roar && s < 0.6 ? Math.sin((s / 0.6) * Math.PI) * 90 : 0)
    );
    // Grandpa
    put('chair', 'chair', 800 + shake / 2, 435);
    put('body', 'body', 800 + shake, 490);
    put('belly', 'belly', 800 + shake, 660 - air * 6);
    if (!fin) put('count', 'count', 1215, 135, { word: g.run.length + '/' + (g.size - g.lost) });
    const [px, py] = [PLATE_AT[0] + shake, PLATE_AT[1] - air * 7],
      head = fin
        ? k < 0 ? (Math.floor(g.t / 2) % 2 ? 'out' : 'in')
          : fin.good ? (k < 1.9 ? 'in' : k < 3.1 ? 'eye' : Math.floor(k * 1.2) % 3 === 1 ? 'wink' : 'smile')
          : k < 0.6 ? 'in' : k < 2.9 ? 'splat' : Math.floor(k * 1.2) % 3 === 1 ? 'wink' : 'smile'
        : { sleep: g.dream && g.t - g.dream.at < 0.7 ? 'twitch' : Math.floor(g.t / 2) % 2 ? 'out' : 'in', warn: 'twitch', eye: 'eye', hush: 'eye', roar: s < BACK + 0.3 ? 'roar' : 'twitch', eat: s < 1 ? 'in' : 'chew', grin: 'smile' }[lolo.mode]; // prettier-ignore
    put('head', 'h_' + head, 800 + shake * 1.4 + (lolo.mode === 'warn' ? Math.sin(g.t * 35) * 4 : 0), 215 - air * 4, { flip: head === 'eye' && Math.floor(s * 1.3) % 2, size: loud ? 1.15 : 1 }); // prettier-ignore
    put('plate', 'plate', px, py + 10);

    // What's on the plate. Whoever is about to take one has it in their fingers already.
    const spots = PILE(g.size),
      has = fin ? 0 : left(g);
    for (let i = 0; i < has; i++) {
      const home = lolo.back && lolo.back.find(x => g.size - 1 - x.i === i),
        from = home && g.b[home.id];
      let [x, y] = [px + spots[i][0], py - 28 + spots[i][1]];
      if (from) {
        // Back they go, one after another
        const n = Math.max(0, Math.min(1, (s - BACK - (home.i * 1.2) / lolo.back.length) / 0.7)),
          at = seat(people.indexOf(from), people.length);
        x = at.x + (x - at.x) * ease(n);
        y = at.y + (y - at.y) * ease(n) - Math.sin(n * Math.PI) * 160;
      } else if (loud) y -= Math.abs(Math.sin(g.t * 16 + i * 1.7)) * 26;
      if (lolo.mode === 'eat' && i === has - 1 && s < 1) [x, y] = [x + (800 - x) * s, y + (300 - y) * s];
      put('p' + i, snackKind(g, i), x, y);
    }
    if (fin && !(k > 0.8)) {
      const fall = Math.min(1, (g.t - fin.at) / 0.7),
        up = k < 0 ? 0 : ease(k / 0.6),
        n = Object.keys(fin.hands).length;
      if (fin.good || k < 0.6) put('flan', 'flan', px, 470 - (1 - fall * fall) * 620 - up * (fin.good ? 130 : 230) + (n && k < 0 ? Math.sin(g.t * 30) * Math.min(5, n) : 0)); // prettier-ignore
    }

    // His nose, his dreams, and what he says
    if (asleepNow(g) && lolo.mode !== 'grin' && k < 0) {
      const part = (g.t % 4) / 4,
        blow = part < 0.5 ? 0.3 + part * 0.3 : 0.45 + Math.sin((part - 0.5) * 2 * Math.PI) * 0.75;
      if (lolo.mode === 'sleep')
        put('nose', 'nose', 838 + blow * 26, 236 + blow * 14, { size: Math.round(blow * 12) / 10 });
      if (g.dream && g.t - g.dream.at < 3.2 && !fin)
        put('dream', 'dream' + g.dream.i, 1000, 105 + Math.sin(g.t * 2) * 5);
      else if (!fin && lolo.mode === 'sleep') {
        const up = (g.t % 2) / 2;
        put('z' + Math.floor(g.t / 2), 'zz', 955 + up * 60, 150 - up * 75, { size: 0.8, faint: up > 0.75 });
      }
    }
    if (lolo.mode === 'eat') put('mine', 's_mine', 990, 145);
    if (loud) put('who', 's_who', 1125, 195 + shake);

    const arm = g.reach.some(r => !r.got && !r.child);
    // Hands: in the lap of whoever may go, asleep, with a snack, or on their way
    people.forEach((b, i) => {
      const n = c.players.findIndex(p => p.id === b.id) % MOST,
        way = inward(b),
        flip = way < 0,
        big = b.size > 1.3,
        x = b.x + way * (big ? 0 : 88),
        r = g.reach.find(r => r.id === b.id),
        joined = fin && fin.hands[b.id],
        early = fin && fin.early[b.id] > g.t - 0.4;
      if (n < 0) return;
      if (big) {
        // The hand that did it, as large as the face
        if (since(g) < BACK) put('h' + b.id, 'hand' + n, b.x + (b.x < 800 ? 145 : -145) * (b.size / 2.3), b.y + 70, { size: b.size > 2 ? 1.9 : 1.2, flip: b.x >= 800 }); // prettier-ignore
        return;
      }
      if (r || joined || early) {
        let to = fin ? 0.45 : 1,
          reach;
        if (r) {
          const [tx, ty] = spots[Math.max(0, Math.min(spots.length, left(g)) - (r.got ? 0 : 1))] || [0, 0];
          reach = { x: px + tx - way * 62, y: py - 20 + ty };
          to = r.got ? 1 - ease((g.t - r.got) / 0.5) : ease((g.t - r.at) / GO);
        } else {
          // All around the flan
          reach = {
            x: 800 - way * (fin.judged && k > 0.8 ? 200 : 185),
            y: 400 + ((i >> 1) % 4) * 48 - (k > 0 && fin.good ? ease(k / 0.6) * 130 : 0),
          };
          if (joined) to = k > 0.8 ? 1 - ease((k - 0.8) / 0.5) : ease((g.t - joined) / 0.35);
        }
        const x0 = b.x + way * 60,
          hx = x0 + (reach.x - x0) * to,
          hy = b.y + (reach.y - b.y) * to + (r && !r.got && to < 0.98 ? Math.sin(g.t * 14) * 5 : 0),
          far = Math.hypot(hx - x0, hy - b.y),
          many = g.reach.length + (fin ? Object.keys(fin.hands).length : 0),
          dots = Math.min(many > 6 ? 3 : many > 3 ? 5 : 12, Math.floor(far / 50));
        for (let d = 1; d <= dots; d++) put('a' + n + '.' + d, 'arm' + n, x0 + ((hx - way * 40 - x0) * (d - 0.5)) / dots, b.y + ((hy - b.y) * (d - 0.5)) / dots); // prettier-ignore
        put('h' + b.id, 'hand' + n, hx, hy, { flip });
        if (r && r.got) put('t' + b.id, r.kind, hx + way * 48, hy);
        if (joined && fin.good && k > 0.8 && to > 0) put('t' + b.id, 'slice', hx + way * 48, hy - 10);
      } else if (napping(g, b.id) && !fin) {
        // Whoever keeps waking him: that hand gets a pillow and a bit of love.
        const cosy = g.blame[b.id] > 1;
        if (cosy) {
          put('w' + b.id, 'pillow', x + way * 14, b.y + 26);
          put('v' + b.id, 'heart', x + way * 40 + Math.sin(g.t * 2) * 6, b.y - 42 - ((g.t * 14) % 26), { size: 0.5 });
        }
        put('h' + b.id, 'nap' + n, x + (cosy ? way * 8 : 0), b.y + 12 + Math.sin(g.t * 2) * 3, { flip });
      } else if (full(g, b.id) && g.run.length && !fin)
        put('h' + b.id, snackKind(g, left(g)), x - way * 6, b.y + 14 + Math.abs(Math.sin(g.t * 7)) * -5, { size: 0.8 }); // prettier-ignore
      else if (arm || lolo.mode === 'eye' || lolo.mode === 'hush' || (k > 1.9 && k < 3.1))
        return; // behind their backs
      else put('h' + b.id, 'hand' + n, x - way * 12, b.y + 14 + Math.sin(g.t * 3 + i) * 4, { flip, size: 0.8 });
    });

    if (roar && s < BACK && s > 0.25) {
      if (lolo.how === 'eye') put('look', 'look', lolo.ids.length > 1 ? 800 : 1090, 660);
      else if (lolo.ids.length === 2) put('gap', 'gap', 800, 660, { word: lolo.gap.toFixed(1) + '"' });
    }
    if (!fin && ((lolo.mode === 'sleep' && arm) || lolo.mode === 'warn' || lolo.mode === 'eye'))
      put('hold', 'hold', 800, 735, { size: lolo.mode === 'eye' && g.t % 0.5 < 0.25 ? 1.2 : 1.1 });
    if (fin && k < 0) {
      const at = g.t - fin.at;
      if (at > ZERO) put('now', 's_now', 800, 740 + Math.sin(g.t * 20) * 8);
      else if (at > ZERO - 3)
        put('n' + Math.ceil(ZERO - at), 'n' + Math.ceil(ZERO - at), 800, 690, {
          size: Math.ceil((1.25 - ((at + 9 - ZERO) % 1) * 0.3) * 10) / 10,
        });
      else if (at > 0.4) put('all', 's_together', 800, 750 + Math.sin(g.t * 5) * 8);
    }
    if (k > 3.1) put('awake', 's_awake', 1125, 170);
    if (k > 3.1 || (lolo.mode === 'grin' && g.run.length)) {
      for (let i = 0; i < 3; i++) {
        const up = (g.t * 0.6 + i / 3) % 1;
        put(
          'l' + i + '.' + Math.floor(g.t * 0.6 + i / 3),
          'heart',
          620 + i * 60 + Math.sin(up * 6 + i) * 20,
          330 - up * 260
        );
      }
    }
    // An old TV can't draw more than 70: sleeves go first, every other bit of them.
    let rows = o;
    for (const odd of [1, 0]) if (rows.length + f.b.length > 70) rows = rows.filter(r => !(/^a\d+\.\d+$/.test(r[0]) && r[0].split('.')[1] % 2 === odd)); // prettier-ignore
    // Under each face what they have earned. It goes up at the moment a snack is theirs, so everybody sees what for.
    const b = f.b.map(row => {
      const n = fin ? (k > 3.1 && fin.hands[row[0]] != null ? FLANS[fin.good ? 0 : 1] : 0) : worth(g, row[0]);
      return [...row.slice(0, 7), n ? '+' + n : ''];
    });
    return {
      ...f,
      o: rows,
      b,
      back: loud ? '#b3261e' : lolo.mode === 'eye' || lolo.mode === 'hush' ? '#5b2440' : WALLS[day],
    };
  }

  const EACH = 30, // for everybody, for each snack of the best run
    OWN = 20, // for whoever took it
    CLEAR = 100,
    FLANS = [200, 50],
    NEWS = ['Merienda time', 'He opens one eye!', 'Midnight snack'],
    // What this round is worth so far: the TV shows it under each face, and end() gives it.
    worth = (g, id) =>
      g.best.length * EACH + g.best.filter(x => x === id).length * OWN + (g.cleared && g.run.length ? CLEAR : 0),
    busy = g => !['sleep', 'warn', 'eye'].includes(g.lolo.mode) || !!g.reach.length,
    most = list => Object.keys(list).sort((a, b) => list[b] - list[a])[0],
    named = (c, id) => (c.players.find(p => p.id === id) || {}).name;

  const game = rounds({
    total: 3,
    begin(c) {
      const { g } = c,
        n = c.here.length;
      field.begin(c);
      Object.assign(g, {
        size: Math.max(5, Math.min(MOST, Math.ceil(n * 0.5) + 3 + g.n)),
        lolo: { mode: 'sleep', at: 0 },
        reach: [], // hands that are out: { id, at, child, seen, got, kind, eaten }
        run: [], // who took the snacks since he last woke up
        best: [],
        lost: 0, // what he ate himself
        last: null,
        quiet: 0, // since when nobody took anything
        naps: {}, // whose hand sleeps, until when
        blame: {},
        wakes: 0,
        lit: -9, // when the star last got better
        slept: -9, // when he last fell asleep again
        next: g.n > 1 ? 5 + Math.random() * 4 : 1e6, // when he opens an eye
        dreams: 3 + Math.random() * 3,
        dream: null,
        snored: -1,
        shut: false,
        cleared: false,
        finished: false,
        flan: null,
        record: g.record || 0,
        took: g.took || {},
        tried: g.tried || {}, // who has pressed the button before
        woke: g.woke || {},
      });
      return SECS[g.n - 1];
    },
    during(c) {
      if (c.g.step && !c.g.noClock) secretly(c, 'play', Math.max(1, c.g.secs - played(c)));
    },
    over({ g }) {
      if (g.flan) return !!g.flan.done;
      return g.finished || (g.shut && !busy(g));
    },
    then(c) {
      const { g } = c;
      if (!g.shut) {
        // Whoever is on their way may still get there, and a roar isn't cut off.
        g.shut = true;
        if (busy(g) && !g.finished) return 6;
      }
      if (g.n < g.total || g.flan) return 0;
      Object.assign(g, { reach: [], lolo: { mode: 'sleep', at: g.t } });
      g.flan = { at: g.t, hands: {}, early: {}, beat: 0, fell: false, go: false, judged: 0, good: false, done: false };
      return 20;
    },
    end(c) {
      const { g } = c,
        give = (id, n) => n && award(c, g.gain, id, n);
      for (const p of c.here) give(p.id, worth(g, p.id));
      if (g.flan) for (const p of c.here) if (p.id in g.flan.hands) give(p.id, FLANS[g.flan.good ? 0 : 1]);
    },
    show: 7,
    tv(c) {
      const { g } = c,
        v = field.tv(c),
        all = { ...kinds };
      c.players.slice(0, MOST).forEach((p, i) => {
        all['hand' + i] = { ...kinds['hand' + i], svg: hand(p.color) };
        all['nap' + i] = { ...kinds['nap' + i], svg: asleep(p.color) };
        all['arm' + i] = { ...kinds['arm' + i], svg: oval(50, 50, 45, 45, p.color, 8) + path('M22 38q28-22 56 0', 'none', 9, '#ffffff" stroke-opacity=".55') }; // prettier-ignore
      });
      return {
        ...v,
        field: { ...v.field, kinds: all },
        kicker: g.flan ? t('The big flan: everybody at once!') : say.join('  ·  ', say('Round {n} of {total}', { n: g.n, total: g.total }), t(NEWS[g.n - 1])), // prettier-ignore
      };
    },
    phone(c, p) {
      const { g } = c,
        { mode: now, ids } = g.lolo,
        button = { ...who(p), picture: 'hand', key: asking(c) };
      if (g.flan) {
        if (g.flan.judged || g.flan.hands[p.id] != null) return { title: t('Got it! Tap to jump!'), tap: button };
        // A stop sign until it's time: then it's the hand.
        if (g.t - g.flan.at < ZERO - 0.3)
          return { title: t('Hands ready… 3, 2, 1'), tap: { ...button, picture: 'stop', key: button.key + 'wait' } };
        return { title: t('NOW! Grab the flan!'), tap: button };
      }
      if (now === 'grin') return { title: t('Got it! Tap to jump!'), tap: button };
      if (now === 'roar') {
        const tap = { ...button, key: button.key + 'roar' };
        // The button stays as large as it was: whoever is still tapping would hit the bar below a smaller one, and open the menu.
        if (since(g) > CALM) return { title: t('Shh… he’s falling asleep again.'), tap: { ...tap, picture: 'cloud' } };
        return { title: t(ids.includes(p.id) ? 'It was you! Tap to say sorry!' : 'He’s awake! Tap to giggle!'), tap };
      }
      const out = g.reach.some(r => r.id === p.id);
      if (full(g, p.id) && !out) return { title: t('Yum! Now somebody else.'), drawing: SKETCH.yum, ...(p.little && { tap: button }) }; // prettier-ignore
      if (napping(g, p.id)) return { title: t(g.blame[p.id] > 1 ? 'Your hand is sound asleep… Shh!' : 'Your hand is asleep…'), drawing: SKETCH.nap, ...(p.little && { tap: button }) }; // prettier-ignore
      return { title: t(g.tried[p.id] ? 'Shh…' : 'Tap = grab!'), tap: button };
    },
    title({ g }) {
      const n = g.best.length;
      if (g.flan) return t(g.flan.good ? 'Grandpa was awake the whole time!' : 'SPLAT! Not enough hands for the flan.');
      if (g.cleared && g.run.length) return t('An empty plate, and he’s still asleep!');
      if (!n) return t('Not one snack! What a light sleeper.');
      if (n === 1) return t('Only one snack. Shh, softer!');
      return t(g.wakes ? '{n} in one go. Then came the roar!' : '{n} in one go, and he never noticed', { n });
    },
    after(c) {
      const { g } = c,
        thief = most(g.took),
        noisy = most(g.woke),
        lines = [];
      if (g.best.length > 1)
        lines.push(t('Best run: {n} snacks, so +{p} for everybody', { n: g.best.length, p: g.best.length * EACH }));
      if (g.cleared && g.run.length) lines.push(t('Empty plate: +{p} more for everybody', { p: CLEAR }));
      if (g.n > 1 && g.took[thief] > 1 && named(c, thief)) lines.push(t('Quietest fingers: {name}, {n} snacks', { name: named(c, thief), n: g.took[thief] })); // prettier-ignore
      if (named(c, noisy)) lines.push(t('Loudest hands: {name}', { name: named(c, noisy) }));
      lines.splice(2);
      return { lines };
    },
  });

  return {
    ...game,
    ...field.parts,
    frame(c, secs) {
      const f = field.parts.frame(c, secs);
      return f && c.g.lolo ? picture(c, f) : f;
    },
    input(c, p, m) {
      if (m.tap && c.g.phase === 'play' && c.g.b && c.g.lolo) press(c, p, m);
    },
    leave(c, p) {
      const { g } = c;
      field.parts.leave(c, p);
      if (!g.lolo) return;
      if (g.last === p.id) g.last = null;
      if (g.lolo.mode !== 'hush') g.reach = g.reach.filter(r => r.id !== p.id);
    },
    name: 'Shh, Lolo!',
    min: 3,
    color: '#7a4a9e',
    icon: '<path d="M10 25c0-20 28-20 28 0 0 14-6 19-14 19S10 39 10 25z"/><path d="M15 23q3 3 6 0M27 23q3 3 6 0M24 26v4"/><path d="M24 33q-4-4-10 1 6 2 10 0 4 2 10 0-6-5-10-1zM22 39h4M36 11h5l-5 6h5M42 2h4l-4 5h4"/>',
    blurb: t('Steal Grandpa’s snacks. Don’t say a word'),
    legend: [
      { svg: `<g transform="translate(-6 18) scale(.72)">${hand('#2f7fff')}</g><g transform="translate(48 22) scale(.55)">${SNACKS[4]}</g>`, word: '+' + EACH }, // prettier-ignore
      { svg: `<g transform="translate(0 6) scale(.6)">${hand('#e6194b')}</g><g transform="translate(100 38) scale(-.6 .6)">${hand('#14a44d')}</g><g transform="translate(29 28) scale(.42)">${cross}</g>` }, // prettier-ignore
      { svg: HEADS.eye + `<g transform="translate(58 56) scale(.42)">${cross}</g>` },
    ],
    thumb: 'tap',
    rules: [
      { text: t('Take his snacks, one hand at a time. No talking, no signs!'), pic: 'secret' },
      { text: t('Two hands within a second? He wakes, it all goes back. Your best run counts.'), pic: 'crash' },
      { text: t('Nobody twice in a row. And one eye open? Hands off!'), pic: 'stop' },
    ],
    scoring: [
      { n: '+' + EACH, what: t('each snack, for everybody') },
      { n: '+' + OWN, what: t('you took it') },
    ],
    look: { page: ['#6b4a8c', '#2b1d45'], pattern: 'stars', accent: '#ffd23f', field: 'full', round: 'chip', clock: 'round', players: 'hidden', phone: '#2f1f4a' }, // prettier-ignore
  };
};
