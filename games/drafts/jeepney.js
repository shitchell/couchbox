// Jeepney Crew: everybody drives one jeepney to the fiesta. Your phone says what it needs, but the button for that is on somebody else's
// phone, so you have to yell it. Too slow, and bits fall off.
//
// The server decides everything, as in every game (the TV only draws). What's where in here:
//   TWEAK     every number of the game's rules
//   THINGS    what can be asked for: add a line, and it's in the game
//   JEEP...   the drawing: what's on the TV, and where
//   then the rules themselves, and the screens

// ---- all the numbers to play with
const TWEAK = {
  rounds: 3,
  secs: 45, // a round
  ready: 5, // seconds before each round, to have a look at your buttons

  // Seconds you get for one order: from the first one of the game to the last. It goes down evenly.
  order: { first: 10, last: 5.5 },
  crowd: { from: 4, extra: 0.25 }, // more than 4 people: this many seconds longer for each of them, as it's harder to hear anything
  little: 1.6, // times as long when a phone with the child lock on has to ask or press
  pause: 1, // seconds between an order and your next one

  buttons: [3, 4, 4], // on each phone, in round 1, 2 and 3. Fewer when there are so many people that the things run out
  fewest: 2, // but no fewer than this, up to 15 people
  littleButtons: 2, // with the child lock on
  spare: 4, // things that nobody has, so that there's something new to swap in
  swap: [15, 11, 8], // every so many seconds one button of everybody becomes another one, in round 1, 2 and 3

  out: 3, // seconds without buttons after pressing what nobody asked for
  calm: 1.2, // seconds that a wrong press is forgiven: that order was only just over, or the button is only just there
  sleepy: 2, // misses in a row after which somebody seems to have put their phone down, and is hardly asked any more...
  nudge: 0.1, // ...only this often (0 to 1), until they press something

  press: 30, // points for pressing what somebody asked for
  yell: 20, // points for getting your order done
  bonus: 10, // points for everybody, for each bit that's still on the jeepney when a round ends
  toughness: 0.35, // misses per person until a bit falls off. Higher is easier
};

// ---- drawings: what goes in a 100 x 100 svg, looking to the right
const LINE = 'stroke="#2b1b3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"',
  eye = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#2b1b3d"/>`,
  tire = `<circle cx="50" cy="50" r="42" fill="#2b2b35"/><circle cx="50" cy="50" r="24" fill="#c9d3da"/><circle cx="50" cy="50" r="8" fill="#e6194b"/>
    <path d="M50 28v10M50 62v10M28 50h10M62 50h10" stroke="#6b7680" stroke-width="5"/>`;
const ART = {
  horn: `<path d="M34 42L84 16v68L34 58z" fill="#ffc52e" ${LINE}/><circle cx="24" cy="50" r="16" fill="#e6194b" ${LINE}/><path d="M91 34l7-5M93 50h7M91 66l7 5" ${LINE}/>`,
  pig: `<path d="M30 74v14M42 76v12M62 76v12M74 72v16" ${LINE}/><ellipse cx="50" cy="56" rx="34" ry="24" fill="#ff9ec0" ${LINE}/>
    <path d="M16 52c-10-2-8-14 0-10" fill="none" ${LINE}/><path d="M60 34l4-16 14 12z" fill="#ff7fae" ${LINE}/><circle cx="76" cy="46" r="18" fill="#ff9ec0" ${LINE}/>
    <ellipse cx="88" cy="50" rx="8" ry="10" fill="#ff7fae" ${LINE}/>${eye(74, 40)}`,
  carabao: `<path d="M26 70v20M40 74v16M60 74v16M70 70v20" ${LINE}/><ellipse cx="46" cy="56" rx="34" ry="23" fill="#6d7480" ${LINE}/><path d="M12 50c-6 8-4 16-2 22" fill="none" ${LINE}/>
    <path d="M64 34C40 24 40 8 56 6c-4 12 6 18 18 20z" fill="#f1e6cf" ${LINE}/><path d="M66 28c14-8 26 2 28 16 2 10 0 18-8 18-12 0-22-10-24-20z" fill="#7d8591" ${LINE}/>
    <ellipse cx="88" cy="54" rx="7" ry="8" fill="#b9a7a0" ${LINE}/>${eye(80, 38)}`,
  goat: `<path d="M28 70v20M40 72v18M58 72v18M68 68v22" ${LINE}/><ellipse cx="46" cy="56" rx="30" ry="19" fill="#fff6e0" ${LINE}/><path d="M66 24c-2-12-12-18-20-14M74 22c0-10-6-16-12-18" fill="none" ${LINE}/>
    <path d="M60 50l4-24 14-4 16 16-4 10-14 2-6 10z" fill="#fff6e0" ${LINE}/><path d="M82 50l2 14 6-14z" fill="#c9b48a" ${LINE}/>${eye(77, 34)}`,
  mic: `<path d="M46 50L18 82l8 8 32-28z" fill="#5a4fcf" ${LINE}/><circle cx="64" cy="36" r="24" fill="#c9d3da" ${LINE}/><path d="M46 28l34 22M54 18l32 22M50 48l22-32M62 58l24-32" stroke="#7d8591" stroke-width="3"/>`,
  umbrella: `<path d="M50 48v34c0 12-16 12-16 0" fill="none" ${LINE}/><path d="M8 52C10 22 30 12 50 12s40 10 42 40c-8-8-20-8-28 0-8-8-20-8-28 0-8-8-20-8-28 0z" fill="#2f9bff" ${LINE}/><path d="M36 52c0-20 8-34 14-40 6 6 14 20 14 40-8-8-20-8-28 0z" fill="#ffd23f" ${LINE}/>`,
  fan: `<path d="M50 60v28M30 90h40" ${LINE}/><circle cx="50" cy="42" r="34" fill="#d9f3ff" ${LINE}/><path d="M50 42c-20-6-20-24-4-26 8 6 8 16 4 26zM50 42c16-14 30-2 24 12-8 4-18-2-24-12zM50 42c4 20-12 28-22 16 0-10 10-16 22-16z" fill="#14a4a4" ${LINE}/><circle cx="50" cy="42" r="5" fill="#fff" ${LINE}/>`,
  tire,
  mango: `<path d="M18 62c-4-26 20-44 44-40 22 4 28 26 16 42-14 20-54 24-60-2z" fill="#ffb52e" ${LINE}/><path d="M66 22c2-10 12-16 24-14-2 12-12 18-24 14z" fill="#3fae52" ${LINE}/><path d="M32 46c4-8 12-12 20-12" fill="none" stroke="#fff3c4" stroke-width="6" stroke-linecap="round"/>`,
  // The jeepney
  cab: `<path d="M0 34h100v24H0z" fill="#3b2a4a" opacity=".6"/><path d="M0 34h2v24H0zM49 34h3v24h-3zM98 34h2v24h-2z" fill="#c9d3da"/><path d="M0 26h100v6H0z" fill="#ffd23f"/><path d="M0 32h100v2.500H0z" fill="#e6194b"/>
    <path d="M0 57h100v28H0z" fill="#d81b46"/><path d="M0 57h100v2H0z" fill="#c9d3da"/><path d="M0 74h100v4H0z" fill="#ffd23f"/><path d="M0 79h100v2.500H0z" fill="#2f7fff"/><path d="M0 85h100v3H0z" fill="#c9d3da"/>
    <path d="M12.500 61l5 5-5 5-5-5zM87.500 61l5 5-5 5-5-5z" fill="#3fd0c0"/><circle cx="25" cy="66" r="4" fill="#ffd23f"/><circle cx="75" cy="66" r="4" fill="#ffd23f"/>`,
  hood: `<path d="M2 36L16 0h6L12 36z" fill="#c9d3da"/><path d="M0 35h74c14 0 18 8 18 18v31H0z" fill="#d81b46"/><path d="M0 35h74c6 0 10 2 13 5H0z" fill="#ff5d7c"/><path d="M0 62h92v7H0z" fill="#ffd23f"/><path d="M0 71h92v4H0z" fill="#2f7fff"/>
    <path d="M84 45h9v24h-9z" fill="#c9d3da"/><path d="M86 48h7M86 53h7M86 58h7M86 63h7" stroke="#6b7680" stroke-width="2"/><path d="M22 84a26 26 0 0 1 52 0z" fill="#2b1b3d"/><path d="M12 46l6 6-6 6-6-6zM34 44l6 6-6 6-6-6zM56 44l6 6-6 6-6-6z" fill="#3fd0c0"/>`,
  flag: `<path d="M20 98V6" ${LINE}/><path d="M22 8l66 18-66 20z" fill="#2f7fff"/><path d="M22 27l66-1-66 20z" fill="#e6194b"/><path d="M22 8l24 19-24 19z" fill="#fff"/><circle cx="31" cy="27" r="5" fill="#ffd23f"/>`,
  mirror: `<path d="M10 90L50 50" ${LINE}/><ellipse cx="60" cy="38" rx="26" ry="32" fill="#c9d3da" ${LINE}/><ellipse cx="60" cy="38" rx="17" ry="23" fill="#d9f3ff"/>`,
  lamp: `<circle cx="50" cy="50" r="42" fill="#c9d3da" ${LINE}/><circle cx="50" cy="50" r="29" fill="#fff3a0"/><circle cx="42" cy="42" r="9" fill="#fff"/>`,
  horse: `<path d="M22 96l6-26M38 96l-2-26M62 70l14 12M58 72l20-6" ${LINE}/><path d="M18 62c-8 2-12 10-10 20" fill="none" ${LINE}/><path d="M20 62c4-14 24-12 36-16l8-26 12-10 2 10 16 12-4 8-14-2c0 18-6 34-20 36-14 0-34 4-36-12z" fill="#e8eef2" ${LINE}/><path d="M62 18c-8 6-12 16-12 26" stroke="#ffd23f" stroke-width="7" fill="none"/>${eye(78, 22)}`,
  sign: `<rect x="2" y="30" width="96" height="38" rx="6" fill="#fffbe6" stroke="#2f7fff" stroke-width="5"/><text x="50" y="58" font-family="sans-serif" font-weight="bold" font-size="24" text-anchor="middle" textLength="80" fill="#d81b46">FIESTA</text>`,
  bumper: `<rect x="4" y="34" width="92" height="30" rx="12" fill="#c9d3da" ${LINE}/><path d="M14 44h72" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  // What it drives past
  road: `<path d="M0 29h100v45H0z" fill="#55525f"/><path d="M0 29h100v2H0zM0 72h100v2H0z" fill="#8a8794"/><path d="M8 51h34v3H8zM58 51h34v3H58z" fill="#ffe9a0"/>`,
  palm: `<path d="M46 98c2-24 0-40 6-62l7 2c-6 20-4 36-4 60z" fill="#9a6b3f"/><path d="M55 36C40 18 22 20 10 34c16-4 30-2 45 2zM55 36C52 16 36 6 22 8c14 6 24 16 33 28zM55 36c2-20 18-30 32-26-14 6-24 14-32 26zM55 36c14-14 32-10 40 6-14-6-26-6-40-6zM55 36c-14 4-24 14-26 28 8-12 16-20 26-28zM55 36c12 6 20 16 20 30-6-12-12-20-20-30z" fill="#2f9e4f"/><circle cx="52" cy="40" r="5" fill="#7a4a24"/><circle cx="60" cy="41" r="5" fill="#7a4a24"/>`,
  hut: `<path d="M22 70v28M78 70v28M50 70v28" stroke="#7a5230" stroke-width="5"/><path d="M18 44h64v30H18z" fill="#d9a860"/><path d="M18 52h64M18 60h64M18 68h64" stroke="#b98343" stroke-width="2"/><path d="M42 50h16v24H42z" fill="#5a3a20"/><path d="M4 48L34 10h32l30 38z" fill="#b8893f"/><path d="M20 46l20-34M50 46V12M80 46L60 12" stroke="#8f6628" stroke-width="3"/>`,
  icon: '<path d="M4 14h28v18H4zM32 20h8l4 5v7H32M4 21h28M13 14v7M22 14v7"/><circle cx="13" cy="34" r="4.500"/><circle cx="35" cy="34" r="4.500"/>',
};

// ---- the jeepney on the TV, on a field of 1600 x 900. r is about half as wide as it's drawn
const CAB = 560, // wide
  across = r => 2.3 * r, // how wide the TV draws something
  half = w => w / across(1); // and back: the r for something this wide
// What stays on, from back to front
const BODY = {
  cabBack: { svg: ART.cab, r: half(CAB), x: 380, y: 500 },
  cabFront: { svg: ART.cab, r: half(CAB), x: 935, y: 500 },
  hood: { svg: ART.hood, r: half(330), x: 1370, y: 585 },
  front: { svg: ART.tire, r: 62, x: 1365, y: 712 },
};
// What falls off, in this order. When all of it has, the jeepney stops.
const BITS = {
  flag: { svg: ART.flag, r: 58, x: 1165, y: 306 },
  mirror: { svg: ART.mirror, r: 30, x: 1285, y: 470 },
  lamp: { svg: ART.lamp, r: 32, x: 1492, y: 640 },
  horse: { svg: ART.horse, r: 54, x: 1420, y: 482 },
  spare: { svg: ART.tire, r: 50, x: 78, y: 610 },
  sign: { svg: ART.sign, r: 92, x: 657, y: 636 },
  bumper: { svg: ART.bumper, r: 52, x: 1500, y: 706 },
  wheel: { svg: ART.tire, r: 62, x: 330, y: 712 },
};
// The animals on board. of: the thing they are, so they jump when somebody presses that
const ANIMALS = {
  driver: { picture: 'chicken', r: 42, x: 1160, y: 478, of: 'chicken' }, // nobody else wanted to
  pigAboard: { svg: ART.pig, r: 46, x: 72, y: 478, of: 'pig' },
  goatAboard: { svg: ART.goat, r: 44, x: 1075, y: 326, of: 'goat' },
};
const JEEP = { ...BODY, ...BITS, ...ANIMALS },
  ALL = Object.keys(BITS).length;
// Seats, filled so that few people sit far apart: inside, and on the roof, as one does. More than that hang on below.
const SEAT = 172,
  inside = i => ({ x: 195 + i * SEAT, y: 480 }),
  roof = i => ({ x: 110 + i * SEAT, y: 322 }),
  SEATS = [
    ...[inside(1), roof(4), inside(4), roof(1), inside(2), roof(3), inside(5), roof(0), inside(3), roof(5), inside(0), roof(2)],
    ...[0, 2, 4, 1, 3, 5].map(i => ({ x: inside(i).x, y: 640 })),
  ];
const ROAD = { wide: 396, tiles: 6, y: 775 },
  SHAKE = { fast: 11, far: 4 }, // how it rattles
  HOP = { secs: 0.7, high: 70 },
  FALL = { pull: 1500, back: 380 }, // bits that come off
  DRIVE = { slow: 260, more: 130 }, // units a second, and more in each round
  SHOWN_AFTER = 1.6, // seconds that you still see it when all bits are gone
  RED = '#ff4d4d',
  YELLOW = '#ffd23f',
  GREEN = '#5fe08a';

module.exports = ({ rounds, played, arena, say, choices, picked, award, shuffle, any }) => {
  // What can be asked for: [name, its picture, on the button, the order, the sound when it's done]. The picture is a name from
  // public/pictures*.js, or one of ART. They have to look and sound different from each other.
  const THINGS = [
    ['horn', ART.horn, say('Horn'), say('Honk the horn!'), 'honk'],
    ['chicken', 'chicken', say('Chicken'), say('Feed the chicken!'), 'cluck'],
    ['pig', ART.pig, say('Pig'), say('Tickle the pig!'), 'giggle'],
    ['carabao', ART.carabao, say('Carabao'), say('Wash the carabao!'), 'splash'],
    ['goat', ART.goat, say('Goat'), say('Hug the goat!'), 'boing'],
    ['duck', 'duck', say('Duck'), say('Catch the duck!'), 'quack'],
    ['mic', ART.mic, say('Karaoke'), say('Sing karaoke!'), 'laugh'],
    ['fare', 'coin', say('Fare'), say('Pass the fare!'), 'ding'],
    ['stop', 'stop', say('Para!'), say('Para! Stop!'), 'bonk'],
    ['mango', ART.mango, say('Mango'), say('Slice the mango!'), 'crunch'],
    ['umbrella', ART.umbrella, say('Umbrella'), say('Open the umbrella!'), 'spring'],
    ['fan', ART.fan, say('Fan'), say('Turn on the fan!'), 'whistle'],
    ['tire', ART.tire, say('Tire'), say('Pump the tire!'), 'raspberry'],
    ['dog', 'dog', say('Dog'), say('Pet the dog!'), 'hop'],
    ['cat', 'cat', say('Cat'), say('Wake up the cat!'), 'spring'],
    ['frog', 'frog', say('Frog'), say('Kiss the frog!'), 'boing'],
    ['bee', 'bee', say('Bee'), say('Shoo the bee!'), 'zap'],
    ['spider', 'spider', say('Spider'), say('Eek, the spider!'), 'slideUp'],
    ['fish', 'fish', say('Fish'), say('Grill the fish!'), 'splash'],
    ['banana', 'banana', say('Banana'), say('Peel the banana!'), 'slideDown'],
    ['egg', 'egg', say('Egg'), say('Crack the egg!'), 'splat'],
    ['iceCream', 'iceCream', say('Ice cream'), say('Lick the ice cream!'), 'pop'],
    ['cake', 'cake', say('Cake'), say('Cut the cake!'), 'pop'],
    ['balloon', 'balloon', say('Balloon'), say('Pop the balloon!'), 'boom'],
    ['ball', 'ball', say('Ball'), say('Kick the ball!'), 'thud'],
    ['key', 'key', say('Key'), say('Turn the key!'), 'toot'],
    ['fire', 'fire', say('Fire'), say('Put out the fire!'), 'splash'],
    ['ghost', 'ghost', say('Ghost'), say('Scare the ghost!'), 'whistleFall'],
    ['flower', 'flower', say('Flower'), say('Smell the flower!'), 'ding'],
    ['gift', 'gift', say('Gift'), say('Open the gift!'), 'hooray'],
  ].map(([id, art, label, order, sound]) => ({
    id,
    label,
    order,
    sound,
    look: art.startsWith('<') ? { svg: art } : { picture: art },
  }));
  const LABELS = THINGS.map(x => x.label),
    EVERY = THINGS.map((_, i) => i); // in the state a thing is its number

  // ---- who has which buttons, and who asks for what. All of it by player id, in c.g:
  //   has     the things on their buttons
  //   asks    their order: { n: the thing, by: who has that button, from, due }
  //   next    when they get their next order            out     until when they have no buttons
  //   calls   how often their buttons were asked for    missed  how many of those in a row they missed
  //   news    how their last order went                 buzzes  counts up for each buzz
  // and by thing: calm, until when a wrong press on it is forgiven. Times are seconds since the round began.
  const connected = c => c.here.filter(p => c.connected(p)), // a phone that died is still in c.here
    isOut = (c, p) => c.g.out[p.id] > played(c),
    wanted = c => Object.values(c.g.asks).map(a => a.n),
    buzz = (c, id) => (c.g.buzzes[id] = (c.g.buzzes[id] || 0) + 1),
    calm = (c, n) => (c.g.calm[n] = played(c) + TWEAK.calm),
    inRound = (c, list) => list[Math.min(c.g.n, list.length) - 1],
    helped = p => p.little || p.bot; // can't be counted on to yell, so the TV shows what they need

  // Things on nobody's phone. If there are none, those of phones that aren't there.
  function free(c) {
    const { has } = c.g,
      left = EVERY.filter(n => !Object.values(has).some(list => list.includes(n)));
    if (left.length) return shuffle(left);
    const there = connected(c).map(p => p.id),
      gone = Object.keys(has).find(id => !there.includes(id) && has[id].length);
    if (!gone) return [];
    const list = has[gone];
    has[gone] = [];
    return shuffle(list);
  }
  // Everybody has as many buttons as they should, also who has just come.
  function deal(c, people) {
    const n = Math.max(1, c.here.length),
      fits = Math.floor((THINGS.length - TWEAK.spare) / n),
      fewest = Math.max(1, Math.min(TWEAK.fewest, Math.floor(THINGS.length / n))), // 1 when it's really crowded
      many = Math.max(fewest, Math.min(inRound(c, TWEAK.buttons), fits));
    for (const p of people) {
      const mine = (c.g.has[p.id] = c.g.has[p.id] || []),
        most = p.little ? Math.min(TWEAK.littleButtons, many) : many;
      if (mine.length >= most) continue;
      for (const n of free(c).slice(0, most - mine.length)) {
        mine.push(n);
        calm(c, n);
      }
    }
  }
  // One button of everybody becomes another one, unless somebody is yelling for it.
  function swap(c, people) {
    for (const p of people) {
      const mine = c.g.has[p.id],
        old = any(mine.filter(n => !wanted(c).includes(n))),
        [fresh] = free(c);
      if (old === undefined || fresh === undefined) continue;
      mine[mine.indexOf(old)] = fresh;
      calm(c, fresh);
      buzz(c, p.id);
    }
    field.sound(c, 'spring');
  }
  // Whoever's buttons were asked for least is next, so everybody has something to do.
  function order(c, p, people) {
    const { g } = c,
      now = played(c),
      others = people.filter(q => q !== p),
      awake = others.filter(q => !((g.missed[q.id] || 0) >= TWEAK.sleepy) || Math.random() < TWEAK.nudge),
      busy = wanted(c),
      able = q => g.has[q.id].some(n => !busy.includes(n)),
      // With nobody else there, for a moment, it's one of your own
      [by] = shuffle([awake, others, [p]].map(list => list.filter(able)).find(list => list.length) || []).sort(
        (a, b) => isOut(c, a) - isOut(c, b) || (g.calls[a.id] || 0) - (g.calls[b.id] || 0)
      );
    if (!by) return;
    const { first, last } = TWEAK.order,
      { from, extra } = TWEAK.crowd,
      far = Math.min(1, (g.n - 1 + now / TWEAK.secs) / g.total), // through the game, from 0 to 1
      secs = first + (last - first) * far + extra * Math.max(0, people.length - from);
    g.calls[by.id] = (g.calls[by.id] || 0) + 1;
    g.asks[p.id] = {
      n: any(g.has[by.id].filter(n => !busy.includes(n))),
      by: by.id,
      from: now,
      due: now + secs * (p.little || by.little ? TWEAK.little : 1),
    };
    buzz(c, p.id);
  }
  // This order is over. news: 'done', 'late', or nothing when it's nobody's fault
  function over(c, id, news) {
    calm(c, c.g.asks[id].n);
    delete c.g.asks[id];
    c.g.news[id] = news;
    c.g.next[id] = played(c) + (news ? TWEAK.pause : 0);
  }
  function late(c, id) {
    const { g } = c,
      { n, by } = g.asks[id],
      b = g.b[id];
    over(c, id, 'late');
    g.missed[by] = (g.missed[by] || 0) + 1;
    if (b) {
      fly(c, b, n, { faint: true });
      field.float(c, b, '!', RED);
    }
    field.sound(c, 'sad');
    g.hurt += 1 / (TWEAK.toughness * Math.max(1, connected(c).length));
    while (g.hurt >= 1 && g.lost < ALL) {
      g.hurt--;
      loseBit(c);
    }
  }
  function loseBit(c) {
    const bit = field.things(c, Object.keys(BITS)[c.g.lost++])[0];
    if (c.g.lost === ALL) c.g.broke = played(c);
    if (!bit) return;
    Object.assign(bit, { loose: true, vy: -420 });
    field.burst(c, bit, YELLOW, 24);
    field.sound(c, c.g.lost === ALL ? 'boom' : 'silly');
  }
  // The thing itself jumps up from somebody.
  const fly = (c, b, n, more) =>
    field.add(c, THINGS[n].id, { x: b.x, y: b.y - 70, vx: (Math.random() - 0.5) * 300, vy: -520, ...more });

  // ---- what moves on the TV
  const field = arena({
    back: 'page',
    r: 44,
    kinds: {
      road: { svg: ART.road, r: half(400), under: true, walls: 'wrap' }, // or it would be gone outside
      cloud: { picture: 'cloud', r: 70, under: true },
      palm: { svg: ART.palm, r: 165, under: true },
      hut: { svg: ART.hut, r: 165, under: true },
      ...JEEP,
      ...Object.fromEntries(THINGS.map(x => [x.id, { ...x.look, r: 42, falls: 1300, secs: 1.3 }])),
    },
    place(c) {
      const taken = field.people(c).map(b => b.seat),
        seat = Math.max(0, [...SEATS, null].findIndex((_, i) => !taken.includes(i))) % SEATS.length;
      return { ...SEATS[seat], seat };
    },
    step(c, dt) {
      const { g } = c,
        now = played(c),
        stopped = g.lost >= ALL,
        fast = stopped ? 0 : DRIVE.slow + DRIVE.more * g.n,
        rattle = i => (stopped ? 0 : Math.sin(g.t * SHAKE.fast + i) * SHAKE.far * (1 + g.lost / ALL));
      g.driven += fast * dt;
      if (!stopped && field.every(c, 'side', 1.6))
        field.add(c, any(['palm', 'palm', 'hut']), { x: 1750, y: 505, drift: 1 });
      if (!stopped && field.every(c, 'sky', 4)) field.add(c, 'cloud', { x: 1740, y: 70 + Math.random() * 90, drift: 0.3 });
      for (const o of field.things(c)) {
        const home = JEEP[o.kind];
        if (o.kind === 'road') {
          const all = ROAD.wide * ROAD.tiles; // each one that's left behind comes back in front
          o.x = ((((o.nr * ROAD.wide - g.driven) % all) + all) % all) - ROAD.wide / 2;
        } else if (o.drift) o.vx = -fast * o.drift;
        else if (o.loose) {
          o.vy += FALL.pull * dt;
          o.x -= FALL.back * dt; // by hand: what has a vx to the left is drawn mirrored, and a sign has letters
        } else if (home) {
          const up = (g.hops[o.kind] || 0) - g.t; // seconds left of its jump
          o.y = home.y + rattle(0) - (up > 0 ? Math.sin((up / HOP.secs) * Math.PI) * HOP.high : 0);
        }
      }
      for (const b of field.people(c)) {
        const ask = g.asks[b.id],
          p = c.byId(b.id),
          left = ask ? (ask.due - now) / (ask.due - ask.from) : 1;
        b.x = SEATS[b.seat].x;
        b.y = SEATS[b.seat].y + rattle(b.seat);
        b.ring = ask ? (left > 0.6 ? GREEN : left > 0.3 ? YELLOW : RED) : null;
        b.faint = g.out[b.id] > now;
        b.holds = ask && helped(p) ? THINGS[ask.n].id : null;
      }
    },
  });

  // ---- the game
  const game = rounds({
    total: TWEAK.rounds,
    secs: TWEAK.secs,
    ready: TWEAK.ready,
    begin(c) {
      field.begin(c);
      Object.assign(c.g, { has: {}, asks: {}, next: {}, out: {}, calls: {}, missed: {}, news: {}, calm: {}, hops: {} });
      Object.assign(c.g, { hurt: 0, lost: 0, driven: 0, broke: null, swapAt: inRound(c, TWEAK.swap) });
      c.g.buzzes = c.g.buzzes || {};
      for (let i = 0; i < ROAD.tiles; i++) field.add(c, 'road', { x: i * ROAD.wide - ROAD.wide / 2, y: ROAD.y, nr: i });
      for (const kind in JEEP) field.add(c, kind, { x: JEEP[kind].x, y: JEEP[kind].y });
      deal(c, shuffle(c.here));
    },
    during(c) {
      const { g } = c,
        now = played(c),
        people = connected(c),
        there = id => people.some(p => p.id === id);
      deal(c, people);
      for (const id in g.asks) {
        const ask = g.asks[id];
        // Somebody has gone, or their phone died: that's nobody's fault.
        if (!there(id) || !there(ask.by) || !g.has[ask.by].includes(ask.n)) over(c, id);
        else if (now >= ask.due) late(c, id);
      }
      if (g.lost >= ALL) return;
      if (now >= g.swapAt) {
        g.swapAt = now + inRound(c, TWEAK.swap);
        swap(c, people);
      }
      for (const p of shuffle(people)) if (!g.asks[p.id] && now >= (g.next[p.id] || 0)) order(c, p, people);
    },
    over: c => c.g.lost >= ALL && played(c) > c.g.broke + SHOWN_AFTER,
    end(c) {
      const left = ALL - c.g.lost;
      if (left) for (const p of c.here) award(c, c.g.gain, p.id, left * TWEAK.bonus);
    },
    title: c =>
      c.g.lost >= ALL
        ? say('The jeepney fell apart!')
        : c.g.n < c.g.total
          ? say('We made it to the next town!')
          : say('We made it to the fiesta!'),
    after: c => ({
      note: c.g.lost
        ? say('{n} of {all} bits fell off', { n: c.g.lost, all: ALL })
        : say('Not a scratch on the jeepney!'),
    }),
    tv: field.tv,
    phone(c, p) {
      const { g } = c,
        ask = g.asks[p.id],
        out = isOut(c, p),
        all = choices(c, LABELS, () => out),
        // A bot can't hear anybody, so it only gets the buttons that are asked for.
        mine = (g.has[p.id] || []).filter(n => !p.bot || Object.values(g.asks).some(a => a.n === n && a.by === p.id)),
        view = { options: mine.map(n => ({ ...all[n], ...THINGS[n].look })), buzz: g.buzzes[p.id] || 0 };
      if (g.phase === 'ready') return { ...view, title: say('These are your buttons'), show: { picture: 'hand' } };
      if (out) view.note = say('Oops, nobody asked for that!');
      if (ask) return { ...view, title: THINGS[ask.n].order, show: THINGS[ask.n].look };
      if (g.news[p.id] === 'done') return { ...view, title: say('Yes!'), show: { picture: 'star' } };
      if (g.news[p.id] === 'late') return { ...view, title: say('Too late!'), show: { picture: 'rock' } };
      return { ...view, title: say('Listen!'), show: { picture: 'hand' } };
    },
  });

  return {
    ...game,
    ...field.parts,
    input() {},
    join(c, p) {
      field.parts.join(c, p);
      if (c.g.has) deal(c, [p]);
    },
    leave(c, p) {
      field.parts.leave(c, p);
      if (!c.g.has) return;
      delete c.g.has[p.id];
      delete c.g.asks[p.id];
    },
    action(c, p, a) {
      const { g } = c,
        n = picked(c, a, LABELS);
      if (n < 0 || isOut(c, p) || !(g.has[p.id] || []).includes(n)) return;
      const id = Object.keys(g.asks).find(x => g.asks[x].n === n && g.asks[x].by === p.id),
        slept = g.missed[p.id] >= TWEAK.sleepy,
        b = g.b[p.id];
      g.missed[p.id] = 0;
      if (id === undefined) {
        if (g.calm[n] > played(c) || slept || g.lost >= ALL) return;
        g.out[p.id] = played(c) + TWEAK.out;
        field.sound(c, 'raspberry');
        if (b) field.float(c, b, '?!', RED);
        return;
      }
      over(c, id, 'done');
      if (b) {
        field.score(c, b, TWEAK.press);
        fly(c, b, n);
      }
      if (g.b[id] && id !== p.id) field.score(c, g.b[id], TWEAK.yell);
      for (const kind in ANIMALS) if (ANIMALS[kind].of === THINGS[n].id) g.hops[kind] = g.t + HOP.secs;
      field.sound(c, THINGS[n].sound);
    },
    name: 'Jeepney Crew',
    min: 2,
    color: '#c2263f',
    icon: ART.icon,
    blurb: say('Yell what the jeepney needs!'),
    thumb: 'pick',
    rules: [
      { text: say('Your phone says what the jeepney needs. Yell it!'), pic: 'chicken' },
      { text: say('The button is on somebody else’s phone. Listen for yours!'), pic: 'hand' },
      { text: say('Too slow, and bits of the jeepney fall off.'), pic: 'crash' },
      { text: say('Press what nobody asked for, and you’re out for {n} seconds.', { n: TWEAK.out }), pic: 'stop' },
    ],
    scoring: [
      { n: '+' + TWEAK.press, what: say('press what’s needed') },
      { n: '+' + TWEAK.yell, what: say('get your order done') },
      { n: '+' + TWEAK.bonus, what: say('all of you, for each bit still on') },
    ],
    look: {
      page: ['#8fd3f5', '#5fae4a'],
      pattern: 'hills',
      text: 'dark',
      field: 'full',
      round: 'label',
      clock: 'label',
      phone: '#2b1b3d',
    },
  };
};
