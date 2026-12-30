// Jeepney Crew: everybody drives one jeepney to the fiesta. Your phone says what it needs, but the button for that is on somebody else's
// phone, so you have to yell it. Too slow, and bits fall off, for the rest of the trip. Each round is another place, where something happens
// that needs everybody at once (EVENTS). Now and then the button is on your own phone after all, and on the last bit some things look alike.
//
// The server decides everything, as in every game (the TV only draws). What's where in here:
//   TWEAK     every number of the game's rules
//   TRIP      the places, one for each round
//   THINGS    what can be asked for: add a line, and it's in the game
//   JEEP...   the drawing: what's on the TV, and where
//   then the rules themselves, and the screens

// ---- all the numbers to play with
const TWEAK = {
  secs: 52, // a round. How many there are: TRIP
  ready: 5, // seconds before each round, to have a look at your buttons

  // How many orders there are at once, so that people can still hear each other. Whoever waited longest is next.
  atOnce: { few: 3, many: 4, from: 7 }, // few, or many from so many people on
  // Seconds you get for one order: from the first one of the game to the last. It goes down evenly.
  order: { first: 10, last: 5.5 },
  crowd: { from: 4, extra: 0.25, most: 1 }, // more than 4 people: this many seconds longer for each of them, up to 1
  grace: 0.5, // seconds after that in which a press still counts: it may have been on its way
  own: 1 / 8, // how often the button is on your own phone. Never in the first few orders:
  ownAfter: 4,
  pause: 1, // seconds between an order and your next one, at least

  buttons: [3, 4, 4], // on each phone, in round 1, 2 and 3. Fewer when there are so many people that the things run out
  fewest: 2, // but no fewer than this, up to 24 people
  spare: 4, // things that nobody has, so that there's something new to swap in
  swap: [15, 11, 8], // every so many seconds one button of everybody becomes another one, in round 1, 2 and 3

  out: 3, // seconds without buttons after pressing what nobody asked for
  calm: 1.2, // seconds that a wrong press is forgiven: that order was only just over, or the button is only just there
  cheer: 1.1, // seconds that the right button says so
  // Somebody seems to have put their phone down: they had a part in so many orders in a row that came too late, and haven't touched it for so
  // many seconds. Then what they miss costs nothing, and they only get a part in one now and then, until they press something.
  sleepy: { late: 2, secs: 10 },
  nudge: 7, // seconds between those

  // A phone with the child lock on: never out, and what's late there breaks nothing. But no points for a right press when there was a wrong
  // one since that order came, or in the last so many seconds
  // longer: times as much time when they ask or press. turns: how much one of their turns counts, so they get a few more
  little: { buttons: 2, longer: 1.6, mash: 2, turns: 0.8 },

  // What the host can choose: seconds more or less for each order, and how much more it takes until a bit falls off
  traffic: { easy: { secs: 3, tough: 1.5 }, normal: { secs: 0, tough: 1 }, rush: { secs: -1.5, tough: 0.8 } },

  // What happens to everybody at once, so many seconds into the orders of a round. Orders wait meanwhile, and then get all their time again.
  // If it doesn't work out, a bit falls off. If it goes really well, one is back.
  events: [11, 25],
  hush: { secs: [6, 8], notice: 1.7, noisy: 0.2 }, // from 6 to 8. notice: seconds until a press counts. noisy: how many of all may press
  // taps: how many each has to give, on average. back: how many of those it rolls back each second. most: what one person can give in a
  // second. great: when it's that quick
  push: { secs: 9, taps: 13, back: 1, most: 5, great: 5.5 },
  // each: seconds more for each who has to have it. slip: after so long it goes on by itself. people: one lechon for so many. great: with
  // this part of the time left
  lechon: { secs: 2.5, each: 1.2, slip: 3, people: 6, great: 0.25 },
  bump: { secs: 2.8, miss: 0.2, hang: 4 }, // miss: how many of all may let go. hang: seconds behind the jeepney for who did

  press: 30, // points for pressing what somebody asked for
  yell: 20, // points for getting your order done
  helped: 10, // points for having helped in one of those events
  bonus: 10, // points for everybody, for each bit that's still on the jeepney at each stop
  // Stars at the end: the lower one of what's left of the jeepney, and of how many orders were in time. From which part of them on there
  // are 5, 4, 3 and 2
  stars: [0.95, 0.85, 0.7, 0.5],
  awards: 5, // people who get one, at most
  toughness: 0.55, // misses until a bit falls off, for each order that there can be at once. Higher is easier
};

// ---- drawings: what goes in a 100 x 100 svg, looking to the right
const LINE = 'stroke="#2b1b3d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"',
  eye = (x, y) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#2b1b3d"/>`,
  tire = `<circle cx="50" cy="50" r="42" fill="#2b2b35"/><circle cx="50" cy="50" r="24" fill="#c9d3da"/><circle cx="50" cy="50" r="8" fill="#e6194b"/>
    <path d="M50 28v10M50 62v10M28 50h10M62 50h10" stroke="#6b7680" stroke-width="5"/>`;
// The one who drives has a cap and a steering wheel, so nobody takes it for an order. The hen of public/pictures.js, otherwise.
const HEN = `<path d="M44 76v18h8M58 76v18h8" fill="none" stroke="#f0932b" stroke-width="5"/><path d="M24 58L2 32l30 10z" fill="#e6e0d4"/><ellipse cx="48" cy="58" rx="30" ry="23" fill="#fff"/><circle cx="58" cy="18" r="6" fill="#e8454f"/>
    <ellipse cx="70" cy="34" rx="15" ry="16" fill="#fff"/><ellipse cx="80" cy="46" rx="4" ry="6" fill="#e8454f"/><path d="M83 29l15 6-15 5z" fill="#f0932b"/><circle cx="75" cy="32" r="3.500" fill="#26232e"/>`,
  zzz = '<path d="M70 26h12L70 40h12M86 8h10L86 20h10" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>',
  // What the TV says in large letters. A picture, as a field has no other words.
  shout = (word, color) =>
    `<path d="M8 30h84c5 0 6 3 6 6v24c0 4-2 6-6 6H56l-6 9-6-9H8c-4 0-6-2-6-6V36c0-3 1-6 6-6z" fill="#fff" stroke="${color}" stroke-width="3"/><text x="50" y="55" font-family="sans-serif" font-weight="bold" font-size="20" text-anchor="middle" textLength="${Math.min(84, word.length * 13)}" fill="${color}">${word}</text>`;
const balloon = color =>
    `<path d="M50 76c-6 8 6 12 0 22" fill="none" stroke="#8a8794" stroke-width="3"/><path d="M50 72l-7 9h14z" fill="${color}" ${LINE}/><ellipse cx="50" cy="40" rx="29" ry="34" fill="${color}" ${LINE}/><ellipse cx="40" cy="27" rx="6" ry="10" fill="#fff" opacity=".7"/>`,
  slipper = color =>
    `<path d="M22 30C22 12 50 4 62 20c10 14 4 26 10 40 8 18 4 34-12 34-18 0-20-16-26-30-6-12-12-20-12-34z" fill="${color}" ${LINE}/><path d="M44 18L30 48M44 18l24 24" fill="none" stroke="#2b1b3d" stroke-width="8" stroke-linecap="round"/>`,
  oneEgg = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="26" fill="#fff3d6" ${LINE}/><ellipse cx="${x - 7}" cy="${y - 9}" rx="4" ry="7" fill="#fff"/>`,
  duck = (color, face) =>
    `<path d="M10 50c10 6 16 4 24 0h34c12 24-4 38-26 38S8 74 10 50z" fill="${color}" ${LINE}/><circle cx="64" cy="34" r="24" fill="${color}" ${LINE}/>${face}`,
  person = (hair, face, more = '') =>
    `<path d="M14 98c2-26 18-30 36-30s34 4 36 30z" fill="#5a8fd0" ${LINE}/><circle cx="50" cy="42" r="27" fill="#e9b98a" ${LINE}/>${hair}${face}${more}`,
  glasses = '<path d="M30 42h12M58 42h12M46 42h8" stroke="#2b1b3d" stroke-width="3"/><circle cx="39" cy="42" r="8" fill="#fff" fill-opacity=".5" stroke="#2b1b3d" stroke-width="3"/><circle cx="61" cy="42" r="8" fill="#fff" fill-opacity=".5" stroke="#2b1b3d" stroke-width="3"/>';
const ART = {
  redBalloon: balloon('#e6194b'),
  blueBalloon: balloon('#2f7fff'),
  slipper: slipper('#ffb52e'),
  greenSlipper: slipper('#3fae52'),
  pinkSlipper: slipper('#ff7fae'),
  oneEgg: oneEgg(50, 52),
  twoEggs: oneEgg(28, 54) + oneEgg(72, 54),
  happyDuck: duck('#ffd93b', `${eye(62, 28)}${eye(76, 28)}<path d="M66 38c10-4 22-2 26 2-6 10-20 12-26 6z" fill="#ff8c2b" ${LINE}/><path d="M54 18c4-6 8-6 12-2" fill="none" ${LINE}/>`),
  angryDuck: duck('#ffd93b', `${eye(62, 31)}${eye(78, 31)}<path d="M66 46c8-8 20-8 26-2l-2 6-22 2z" fill="#ff8c2b" ${LINE}/><path d="M52 17l16 8M88 17l-14 8" ${LINE} stroke-width="6"/><path d="M34 12l-6-8M28 22l-10-4" stroke="#e6194b" stroke-width="5" stroke-linecap="round"/>`),
  lola: person(`<path d="M22 42C18 14 38 8 50 8s32 6 28 34c-6-12-14-16-28-16s-22 4-28 16z" fill="#e4e4ee" ${LINE}/><circle cx="50" cy="9" r="9" fill="#e4e4ee" ${LINE}/>`, glasses, `<path d="M40 56c6 6 14 6 20 0" fill="none" ${LINE}/>`),
  lolo: person(`<path d="M22 40c2-8 6-12 10-12M78 40c-2-8-6-12-10-12" fill="none" stroke="#e4e4ee" stroke-width="9" stroke-linecap="round"/>`, `<path d="M32 42c4 4 10 4 14 0M54 42c4 4 10 4 14 0" fill="none" ${LINE}/><path d="M34 54c6-6 26-6 32 0-6 5-26 5-32 0z" fill="#e4e4ee" ${LINE}/>`, `<path d="M76 14h12L76 28h12" fill="none" stroke="#5a4fcf" stroke-width="4" stroke-linejoin="round"/>`),
  baby: `<circle cx="50" cy="52" r="36" fill="#ffd9b0" ${LINE}/><path d="M44 16c0-12 14-12 12-2-2 6-8 4-8 0" fill="none" ${LINE}/><path d="M28 46l10-4M72 46l-10-4" ${LINE}/><path d="M34 62c0-12 32-12 32 0 0 16-32 16-32 0z" fill="#8b1e2d" ${LINE}/><path d="M28 54c-4 6-6 10-2 12 4 0 4-6 2-12zM74 54c4 6 6 10 2 12-4 0-4-6-2-12z" fill="#2f9bff"/>`,
  durian: `<path d="M50 6l8 10 12-6 2 13 13-1-2 13 12 5-7 11 8 10-12 6 1 13-13 1-4 12-12-5-6 10-6-10-12 5-4-12-13-1 1-13-12-6 8-10-7-11 12-5-2-13 13 1 2-13 12 6z" fill="#a3b84a" ${LINE}/><path d="M34 34l5 7 5-7M56 34l5 7 5-7M30 54l5 7 5-7M46 52l5 7 5-7M62 54l5 7 5-7M40 70l5 7 5-7" fill="none" stroke="#5f7022" stroke-width="4" stroke-linejoin="round"/>`,
  whistle: `<path d="M8 34h50v14c14 0 26 10 26 24S72 94 58 94 32 84 32 72V56H8z" fill="#ffd23f" ${LINE}/><circle cx="58" cy="72" r="9" fill="#2b1b3d"/><path d="M66 26l6-14M80 34l12-10M86 48h12" ${LINE}/>`,
  rooster: `<path d="M44 78v16h8M58 78v16h8" fill="none" stroke="#f0932b" stroke-width="5"/><path d="M30 66C4 62 4 30 16 16c2 14 8 18 14 22M30 60C14 48 20 24 32 18c-2 14 4 20 8 28" fill="#2a6f5b" ${LINE}/><path d="M24 58c6 0 26-4 32-26l24-4c4 26-6 52-30 52-16 0-24-10-26-22z" fill="#c8481f" ${LINE}/><path d="M56 22c-4-14 6-14 8-8 2-10 12-8 10 0 8-4 12 4 6 12z" fill="#e6194b" ${LINE}/><path d="M80 28l16 6-14 6z" fill="#ffc52e" ${LINE}/><ellipse cx="80" cy="50" rx="5" ry="8" fill="#e6194b"/>${eye(71, 32)}`,
  plant: `<path d="M50 62V34" stroke="#2f9e4f" stroke-width="6"/><path d="M50 44C28 46 16 32 16 16c20 0 34 10 34 28zM50 38C52 20 66 8 86 10c0 18-14 30-36 28z" fill="#5cc46f" ${LINE}/><path d="M24 60h52l-8 34H32z" fill="#c8601f" ${LINE}/><path d="M20 58h60v10H20z" fill="#e07a34" ${LINE}/>`,
  mosquito: `<path d="M44 40C28 14 8 14 6 26s20 18 38 18zM56 40c16-26 36-26 38-14s-20 18-38 18z" fill="#d9f3ff" ${LINE}/><path d="M40 56L20 76v14M60 56l20 20v14M44 62L36 92M56 62l8 30" fill="none" ${LINE}/><ellipse cx="50" cy="54" rx="11" ry="18" fill="#6d7480" ${LINE}/><circle cx="50" cy="32" r="11" fill="#6d7480" ${LINE}/><path d="M50 40v26" stroke="#e6194b" stroke-width="4" stroke-linecap="round"/><circle cx="46" cy="30" r="3" fill="#fff"/><circle cx="54" cy="30" r="3" fill="#fff"/>`,
  driver: `${HEN}<path d="M53 25c-1-20 33-21 33-2z" fill="#2450b8" ${LINE}/><path d="M80 20h16c2 4 0 6-4 6H80z" fill="#15275e"/><circle cx="70" cy="15" r="4" fill="#ffd23f"/><path d="M62 60l22 8" stroke="#e6e0d4" stroke-width="7" stroke-linecap="round"/><ellipse cx="90" cy="68" rx="7" ry="17" fill="none" stroke="#2b1b3d" stroke-width="5"/>`,
  chicks: `<circle cx="32" cy="42" r="19" fill="#ffe680" ${LINE}/><circle cx="68" cy="42" r="19" fill="#ffe680" ${LINE}/><path d="M24 28l8-18 8 18zM60 28l8-18 8 18z" fill="#ff8c2b" ${LINE}/>${eye(24, 40)}${eye(40, 40)}${eye(60, 40)}${eye(76, 40)}
    <path d="M6 56h88c0 22-16 34-44 34S6 78 6 56z" fill="#a9713a" ${LINE}/><path d="M16 66l20 8M34 62l24 14M56 64l24 6M24 80l22-6M58 82l20-8" stroke="#7a4a24" stroke-width="4" stroke-linecap="round"/>`,
  ear: `<path d="M34 92c-10-8-8-20-12-32C14 30 30 8 54 8s36 20 30 40c-4 14-16 16-18 28-2 14-20 26-32 16z" fill="#ffd9b0" ${LINE}/><path d="M36 48c-4-18 6-26 18-26s18 10 14 20c-4 8-14 8-14 18 0 6-6 8-10 4" fill="none" ${LINE}/>`,
  lechon: `<path d="M2 52h96" stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"/><path d="M28 66l-8 14M40 70l-4 14M62 70l6 14M70 66l10 12" stroke="#8f3d14" stroke-width="7" stroke-linecap="round"/><ellipse cx="46" cy="52" rx="32" ry="21" fill="#c8601f" ${LINE}/>
    <path d="M66 36l2-16 14 12z" fill="#a84a14" ${LINE}/><circle cx="76" cy="48" r="16" fill="#c8601f" ${LINE}/><ellipse cx="88" cy="50" rx="6" ry="8" fill="#a84a14" ${LINE}/><circle cx="92" cy="60" r="6" fill="#e6194b" ${LINE}/><path d="M70 43l7 3" ${LINE}/><path d="M24 44c8-8 22-8 30-4M26 56c10 6 22 6 30 2" fill="none" stroke="#ffb066" stroke-width="4" stroke-linecap="round"/>`,
  asleep: `<path d="M8 80c-4-28 22-38 44-36 24 2 34 18 36 36z" fill="#6d7480" ${LINE}/><path d="M60 58C42 50 42 36 54 32c-2 10 8 14 16 16z" fill="#f1e6cf" ${LINE}/><path d="M58 60c10-12 32-8 36 6 2 10-2 16-12 16H62c-10-4-10-14-4-22z" fill="#7d8591" ${LINE}/><ellipse cx="90" cy="72" rx="7" ry="8" fill="#b9a7a0" ${LINE}/><path d="M70 66c3 3 6 3 9 0" fill="none" ${LINE}/>${zzz}`,
  hush: shout('SHHH!', '#5a4fcf'),
  push: shout('PUSH!', '#b4501e'),
  pass: shout('PASS IT!', '#c2263f'),
  hold: shout('HOLD ON!', '#14808a'),
  feet: `<path d="M36 0L24 46l-14 30M64 0l8 44 20 24" fill="none" stroke="#2b1b3d" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 0L24 46l-14 30M64 0l8 44 20 24" fill="none" stroke="#ffd9b0" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 82l20 6M84 76l14-12" stroke="#e6194b" stroke-width="13" stroke-linecap="round"/>`,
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
  mud: `<ellipse cx="50" cy="52" rx="48" ry="15" fill="#6b4423"/><ellipse cx="44" cy="49" rx="34" ry="8" fill="#855a33"/><circle cx="16" cy="38" r="5" fill="#6b4423"/><circle cx="86" cy="36" r="6" fill="#6b4423"/>`,
  // What it drives past
  rain: `<path d="M12 4L6 26M40 0l-6 22M70 8l-6 22M94 2l-6 22M24 38l-6 22M54 34l-6 22M84 40l-6 22M12 72L6 94M40 70l-6 22M68 74l-6 22M96 70l-6 22" stroke="#cfe6f5" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>`,
  pine: `<path d="M44 78h12v20H44z" fill="#6b4a2c"/><path d="M50 2l22 32H60l18 24H64l22 24H14l22-24H22l18-24H28z" fill="#2c5f4a"/>`,
  house: `<path d="M14 44h72v54H14z" fill="#8d5a86"/><path d="M6 46L50 14l44 32z" fill="#5b3560"/><path d="M24 56h16v16H24zM60 56h16v16H60zM43 74h14v24H43z" fill="#ffd978"/><path d="M32 56v16M68 56v16" stroke="#8d5a86" stroke-width="2"/>`,
  church: `<path d="M10 58h80v40H10z" fill="#c9b08f"/><path d="M34 28h32v70H34z" fill="#dcc6a4"/><path d="M30 30L50 8l20 22z" fill="#8b5a4a"/><path d="M50 0v12M45 4h10" stroke="#fff3c4" stroke-width="3"/><circle cx="50" cy="44" r="7" fill="#ffd978"/><path d="M42 98V76c0-10 16-10 16 0v22z" fill="#7a4a24"/><path d="M18 70h8v14h-8zM74 70h8v14h-8z" fill="#ffd978"/>`,
  bunting: `<path d="M0 40c20 14 80 14 100 0" fill="none" stroke="#fff" stroke-width="1.500"/><path d="M4 42l12 5-8 12z" fill="#e6194b"/><path d="M22 48l13 2-7 13z" fill="#ffd23f"/><path d="M42 51h14l-7 13z" fill="#2f9bff"/><path d="M63 50l13-2-5 13z" fill="#5fe08a"/><path d="M82 47l12-5-3 13z" fill="#ff7fae"/>`,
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
// What falls off, in this order. When all of it has, the crew has to run.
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
  driver: { svg: ART.driver, r: 47, x: 1155, y: 474 }, // nobody else wanted to
  pigAboard: { svg: ART.pig, r: 46, x: 72, y: 478, of: 'pig' },
  goatAboard: { svg: ART.goat, r: 44, x: 1075, y: 326, of: 'goat' },
};
const JEEP = { ...BODY, ...BITS, ...ANIMALS },
  ALL = Object.keys(BITS).length,
  FEET = [300, 520, 740, 960]; // where they are, once there's no wheel left at the back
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
  FLY = { pull: 1300, secs: 1.3 }, // things that jump up when they're done
  BACK = { secs: 0.6, high: 600 }, // ...and that drop back into place
  STUCK = 46, // how deep it sits in the mud
  BAR = { boxes: 12, wide: 46, y: 208 }, // how far everybody is, in boxes
  WISH = 130, // how far above somebody's middle the TV shows what they need: over their name
  HURRY = 0.35, // an order with less than this part of its time left makes a face red, and shake
  BEHIND = { x: 40, y: 700 }, // where people hang who didn't hold on
  DRIVE = { slow: 260, more: 130, onFoot: 0.6 }, // units a second, and more in each round. onFoot: times as fast without wheels
  RED = '#ff4d4d',
  YELLOW = '#ffd23f',
  GREEN = '#5fe08a';
// The jeepney with what it has left, as a picture of 100 x 100, with up to 5 stars above it
const STARS = 5,
  starsFor = ({ lost, done, late }) => {
    const inTime = done / Math.max(1, done + late),
      missed = TWEAK.stars.findIndex(least => inTime >= least);
    return Math.min(1 + Math.floor(((STARS - 1) * (ALL - lost)) / ALL), missed < 0 ? 1 : STARS - missed);
  };
function portrait(lost, stars) {
  const off = Object.keys(BITS).slice(0, lost),
    place = ({ svg, r, x, y }) => {
      const wide = across(r) / 16;
      return `<g transform="translate(${((x - 800) / 16 + 50 - wide / 2).toFixed(1)} ${((y - 500) / 16 + 66 - wide / 2).toFixed(1)}) scale(${(wide / 100).toFixed(3)})">${svg}</g>`;
    },
    star = (_, i) =>
      `<path transform="translate(${14 + i * 18} ${40 - (i % 4 ? 5 : 0)}) scale(.9)" d="M0-9l2.600 5.900 6.400.6-4.800 4.300 1.400 6.300L0 3.800l-5.600 3.300 1.400-6.300L-9-2.500l6.400-.6z" fill="${i < stars ? '#ffd23f' : 'none'}" stroke="#ffd23f" stroke-width="1.200" stroke-linejoin="round"/>`;
  return (
    Array.from({ length: STARS }, star).join('') +
    '<path d="M0 78h100v9H0z" fill="#55525f"/>' +
    (lost >= ALL ? FEET.map(x => place({ svg: ART.feet, r: 50, x, y: 730 })).join('') : '') +
    Object.keys(JEEP)
      .filter(kind => !off.includes(kind))
      .map(kind => place(JEEP[kind]))
      .join('')
  );
}
// For the rules: one yells, and the button is on somebody else's phone. 160 x 90
const FROG = `<ellipse cx="50" cy="60" rx="34" ry="26" fill="#4caf50"/><circle cx="32" cy="32" r="14" fill="#4caf50"/><circle cx="68" cy="32" r="14" fill="#4caf50"/><circle cx="32" cy="31" r="8" fill="#fff"/><circle cx="68" cy="31" r="8" fill="#fff"/><circle cx="34" cy="32" r="4" fill="#111"/><circle cx="70" cy="32" r="4" fill="#111"/><path d="M32 64c10 12 26 12 36 0" fill="none" stroke="#1d5e27" stroke-width="5" stroke-linecap="round"/>`,
  at = (x, y, wide, svg) => `<g transform="translate(${x} ${y}) scale(${wide / 100})">${svg}</g>`,
  phone = x => `<rect x="${x}" y="38" width="30" height="48" rx="4" fill="#120c2b" stroke="#fff" stroke-width="2"/>`,
  POSTER = `<path d="M0 0h160v90H0z" fill="#2b6fb3"/><path d="M80 0h80v90H80z" fill="#c2263f"/>
    ${phone(6)}<rect x="9" y="48" width="24" height="22" rx="4" fill="#fff"/>${at(11, 49, 20, FROG)}
    <circle cx="56" cy="66" r="16" fill="#ffd9b0"/><circle cx="55" cy="61" r="2" fill="#26232e"/><circle cx="64" cy="61" r="2" fill="#26232e"/><ellipse cx="62" cy="71" rx="5" ry="6" fill="#8b1e2d"/><path d="M41 60c2-14 28-16 30-2-10-4-20-4-30 2z" fill="#26232e"/>
    <path d="M52 4h40c4 0 6 2 6 6v22c0 4-2 6-6 6H78l-10 12 1-12H52c-4 0-6-2-6-6V10c0-4 2-6 6-6z" fill="#fff"/>${at(57, 5, 31, FROG)}
    <circle cx="103" cy="66" r="16" fill="#e9b98a"/><circle cx="103" cy="62" r="2" fill="#26232e"/><circle cx="112" cy="62" r="2" fill="#26232e"/><path d="M103 72c3 4 8 4 10 0" fill="none" stroke="#26232e" stroke-width="2" stroke-linecap="round"/><path d="M87 66c-2-20 32-20 32-4-10-6-22-6-32 4z" fill="#5a3a20"/>
    ${phone(124)}<rect x="127" y="42" width="24" height="18" rx="3" fill="#ffd23f"/>${at(131, 43, 16, FROG)}<rect x="127" y="63" width="24" height="18" rx="3" fill="#fff"/>${at(131, 64, 16, '<ellipse cx="50" cy="54" rx="26" ry="34" fill="#f3dfbf"/>')}
    <path d="M144 54c-3-4 2-7 5-4l9 9v18h-8c-5-6-6-10-6-14z" fill="#ffd9b0" stroke="#26232e" stroke-width="1.500"/>`;

module.exports = ({ rounds, played, arena, say, choices, picked, award, shuffle, any, who, setup }) => {
  // The places. side: what goes by, over: what's above, events: what happens there, look: see "The rules screen, and how the game looks"
  const TRIP = [
    {
      place: say('the rice fields'),
      side: ['palm', 'palm', 'hut'],
      over: 'cloud',
      events: ['hush', 'bump'],
      look: { page: ['#8fd3f5', '#5fae4a'], pattern: 'hills', text: 'dark' },
    },
    {
      place: say('the rainy mountain'),
      side: ['pine', 'pine', 'rockSide'],
      over: 'cloud',
      rain: true,
      events: ['push', 'bump'],
      look: { page: ['#4b5d6b', '#93aab5'], pattern: 'dusk', text: 'light' },
    },
    {
      place: say('fiesta night'),
      side: ['house', 'church', 'house', 'palm'],
      over: 'bunting',
      fireworks: true,
      events: ['lechon', 'hush'],
      look: { page: ['#34327e', '#8a5fb5'], pattern: 'stars', text: 'light' },
    },
  ];
  // What can be asked for: [name, its picture, on the button, the order, the sound when it's done]. The picture is a name from
  // public/pictures*.js, or one of ART. They have to look and sound different from each other.
  const THINGS = [
    ['horn', ART.horn, say('Horn'), say('Honk the horn!'), 'honk'],
    ['chicks', ART.chicks, say('Chicks'), say('Feed the chicks!'), 'cluck'],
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
    ['lola', ART.lola, say('Lola'), say('Wave at Lola!'), 'giggle'],
    ['lolo', ART.lolo, say('Lolo'), say('Wake up Lolo!'), 'whistle'],
    ['baby', ART.baby, say('Baby'), say('Calm the baby!'), 'laugh'],
    ['durian', ART.durian, say('Durian'), say('Hold the durian!'), 'raspberry'],
    ['whistle', ART.whistle, say('Whistle'), say('Blow the whistle!'), 'whistle'],
    ['slipper', ART.slipper, say('Slipper'), say('Catch the slipper!'), 'thud'],
    ['rooster', ART.rooster, say('Rooster'), say('Salute the rooster!'), 'cluck'],
    ['plant', ART.plant, say('Plant'), say('Water the plant!'), 'splash'],
    ['mosquito', ART.mosquito, say('Mosquito'), say('Swat the mosquito!'), 'zap'],
    ['mouse', 'mouse', say('Mouse'), say('Catch the mouse!'), 'slideUp'],
    ['shark', 'shark', say('Shark'), say('Feed the shark!'), 'crunch'],
    ['cheese', 'cheese', say('Cheese'), say('Grate the cheese!'), 'crunch'],
    ['cookie', 'cookie', say('Cookie'), say('Dunk the cookie!'), 'splash'],
    ['hat', 'hat', say('Hat'), say('Hold on to the hat!'), 'slideDown'],
    ['monster', 'monster', say('Monster'), say('Hug the monster!'), 'giggle'],
    ['crown', 'crown', say('Crown'), say('Polish the crown!'), 'ding'],
    ['rocket', 'rocket', say('Rocket'), say('Launch the rocket!'), 'whistleFall'],
    ['cactus', 'cactus', say('Cactus'), say('Kiss the cactus!'), 'boing'],
    // On the last bit only: two that look alike, on different phones. The same number: these two. instead: what isn't there then, as nobody
    // could tell which one is meant
    ['redBalloon', ART.redBalloon, say('Red balloon'), say('Pop the RED balloon!'), 'boom', 1, 'balloon'],
    ['blueBalloon', ART.blueBalloon, say('Blue balloon'), say('Pop the BLUE balloon!'), 'boom', 1],
    ['oneEgg', ART.oneEgg, say('One egg'), say('Crack ONE egg!'), 'splat', 2, 'egg'],
    ['twoEggs', ART.twoEggs, say('Two eggs'), say('Crack TWO eggs!'), 'splat', 2],
    ['happyDuck', ART.happyDuck, say('Happy duck'), say('Hug the HAPPY duck!'), 'quack', 3, 'duck'],
    ['angryDuck', ART.angryDuck, say('Angry duck'), say('Calm the ANGRY duck!'), 'quack', 3],
    ['greenSlipper', ART.greenSlipper, say('Green slipper'), say('Catch the GREEN slipper!'), 'thud', 4, 'slipper'],
    ['pinkSlipper', ART.pinkSlipper, say('Pink slipper'), say('Catch the PINK slipper!'), 'thud', 4],
  ].map(([id, art, label, order, sound, pair, instead]) => ({
    id,
    pair,
    instead,
    label,
    order,
    sound,
    look: art.startsWith('<') ? { svg: art } : { picture: art },
  }));
  const EVERY = THINGS.map((_, i) => i), // in the state a thing is its number
    PAIRS = [...new Set(THINGS.map(x => x.pair).filter(Boolean))].map(k => EVERY.filter(n => THINGS[n].pair === k)),
    INSTEAD = THINGS.map(x => x.instead).filter(Boolean),
    ALONE = EVERY.filter(n => !THINGS[n].pair),
    AT_LAST = EVERY.filter(n => !INSTEAD.includes(THINGS[n].id)),
    PASS = THINGS.length, // the one button of who has the lechon
    LABELS = [...THINGS.map(x => x.label), say('Pass it on!')];

  // ---- who has which buttons, and who asks for what. All of it by player id, in c.g:
  //   has     the things on their buttons
  //   asks    their order: { n: the thing, by: who has that button, from, due }
  //   next    when they can get their next order       out     until when they have no buttons
  //   busyAt  when they last had something to do       calls   how often their buttons were asked for
  //   missed  how many in a row came too late with them
  //   touched when they last pressed anything         mashed  when that was something wrong (child lock)
  //   news    how their last order went                buzzes  counts up for each buzz
  //   flash   what came of their last press: { n: counts up, thing, good, until }
  // and by thing: calm, until when a wrong press on it is forgiven. For the whole trip: lost, how many bits are off, and hurt, how far the
  // next one is. event: what's going on for everybody, see EVENTS. Times are seconds of the round without those (time()).
  const connected = c => c.here.filter(p => c.connected(p)), // a phone that died is still in c.here
    time = c => (c.g.event ? c.g.event.at : played(c) - c.g.away),
    traffic = c => TWEAK.traffic[(c.g.opt && c.g.opt.traffic) || 'normal'],
    isOut = (c, p) => c.g.out[p.id] > time(c),
    wanted = c => Object.values(c.g.asks).map(a => a.n),
    buzz = (c, id) => (c.g.buzzes[id] = (c.g.buzzes[id] || 0) + 1),
    calm = (c, n) => (c.g.calm[n] = time(c) + TWEAK.calm),
    here = c => TRIP[Math.min(c.g.n, TRIP.length) - 1],
    inRound = (c, list) => list[Math.min(c.g.n, list.length) - 1],
    sleeps = (c, { id }) =>
      c.g.missed[id] >= TWEAK.sleepy.late && time(c) - (c.g.touched[id] || 0) > TWEAK.sleepy.secs,
    touch = (c, p) => {
      c.g.missed[p.id] = 0;
      c.g.touched[p.id] = time(c);
    },
    atOnce = (c, n) => Math.min(n, n >= TWEAK.atOnce.from ? TWEAK.atOnce.many : TWEAK.atOnce.few),
    helped = p => p.little || p.bot; // can't be counted on to yell, so the TV shows what they need
  // On the button itself, for as long as it's there
  const flash = (c, id, thing, good, secs) => {
    const { n = 0 } = c.g.flash[id] || {};
    c.g.flash[id] = { n: n + 1, thing, good, until: played(c) + secs };
  };

  // What counts for the awards, for the whole trip: a number for each of these, by player id
  const count = (c, id, what, n = 1) => {
      const all = (c.g.stats[id] = c.g.stats[id] || {});
      all[what] = (all[what] || 0) + n;
    },
    most = (c, id, what, n) => {
      const all = (c.g.stats[id] = c.g.stats[id] || {});
      all[what] = Math.max(all[what] || 0, n);
    };
  const isLast = c => c.g.n >= c.g.total,
    inPlay = c => (isLast(c) ? AT_LAST : ALONE),
    // Two that look alike are never on the same phone
    goes = (n, mine) => !THINGS[n].pair || !mine.some(x => THINGS[x].pair === THINGS[n].pair);

  // Things on nobody's phone, those that people have had least first. If there are none, those of phones that aren't there.
  function free(c) {
    const { has } = c.g,
      left = inPlay(c).filter(n => !Object.values(has).some(list => list.includes(n)));
    if (left.length) return best(left, n => c.g.dealt[n] || 0);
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
      things = inPlay(c).length,
      fits = Math.floor((things - TWEAK.spare) / n),
      fewest = Math.max(1, Math.min(TWEAK.fewest, Math.floor(things / n))), // 1 when it's really crowded
      many = Math.max(fewest, Math.min(inRound(c, TWEAK.buttons), fits));
    for (const p of people) {
      const mine = (c.g.has[p.id] = c.g.has[p.id] || []),
        most = p.little ? Math.min(TWEAK.little.buttons, many) : many;
      if (mine.length >= most) continue;
      for (const n of free(c)) {
        if (mine.length >= most) break;
        if (goes(n, mine)) give(c, mine, n);
      }
    }
  }
  function give(c, mine, n, at = mine.length) {
    mine[at] = n;
    c.g.dealt[n] = (c.g.dealt[n] || 0) + 1;
    calm(c, n);
  }
  // The ones that look alike go first, one after the other to different people, and to nobody more than two. Not to small children, unless
  // there's hardly anybody else.
  function dealPairs(c) {
    const big = c.here.filter(p => !p.little),
      people = shuffle(big.length > 1 ? big : c.here).map(p => (c.g.has[p.id] = c.g.has[p.id] || []));
    if (people.length < 2) return;
    shuffle(PAIRS)
      .slice(0, people.length)
      .forEach(([a, b], i) => {
        give(c, people[(2 * i) % people.length], a);
        give(c, people[(2 * i + 1) % people.length], b);
      });
  }
  // One button of everybody becomes another one, unless somebody is yelling for it.
  function swap(c, people) {
    for (const p of people) {
      const mine = c.g.has[p.id],
        old = any(mine.filter(n => !wanted(c).includes(n) && !THINGS[n].pair)),
        fresh = free(c).find(n => goes(n, mine));
      if (old === undefined || fresh === undefined) continue;
      give(c, mine, fresh, mine.indexOf(old));
      buzz(c, p.id);
    }
    field.sound(c, 'spring');
  }
  // The list with the best first. Each of by gives a number for one of them, and the lowest counts; the next one is for when they're equal.
  const best = (list, ...by) =>
    shuffle(list).sort((a, b) => by.reduce((found, f) => found || f(a) - f(b), 0));
  // A new order, for whoever has had nothing to do for longest. The button is on the phone of who's next in that, so with a few orders at
  // once nearly everybody has a part in one.
  function order(c, people) {
    const { g } = c,
      now = time(c),
      taken = wanted(c),
      pressing = p => Object.values(g.asks).filter(a => a.by === p.id).length,
      since = p => Math.round(g.busyAt[p.id] || 0),
      asleep = p => (sleeps(c, p) && now - since(p) < TWEAK.nudge ? 1 : 0),
      [p] = best(
        people.filter(x => !g.asks[x.id] && now >= (g.next[x.id] || 0)),
        asleep,
        pressing,
        since
      );
    if (!p) return false;
    const others = people.filter(q => q !== p),
      awake = others.filter(q => !asleep(q)),
      able = q => pressing(q) < 2 && g.has[q.id].some(n => !taken.includes(n)),
      mine = g.orders >= TWEAK.ownAfter && Math.random() < TWEAK.own && able(p),
      // With nobody else there, for a moment, it's one of your own too
      [by] = best(
        (mine ? [[p]] : [awake, others, [p]]).map(list => list.filter(able)).find(list => list.length) || [],
        q => (isOut(c, q) ? 1 : 0),
        q => 2 * pressing(q) + (g.asks[q.id] ? 1 : 0),
        q => g.calls[q.id] || 0,
        since
      );
    if (!by) return false;
    const { first, last } = TWEAK.order,
      { from, extra, most } = TWEAK.crowd,
      far = Math.min(1, (g.n - 1 + played(c) / TWEAK.secs) / g.total), // through the game, from 0 to 1
      secs = first + (last - first) * far + Math.min(most, extra * Math.max(0, people.length - from)) + traffic(c).secs,
      all = secs * (p.little || by.little ? TWEAK.little.longer : 1);
    g.orders++;
    g.calls[by.id] = (g.calls[by.id] || 0) + (by.little ? TWEAK.little.turns : 1);
    g.asks[p.id] = {
      n: best(g.has[by.id].filter(n => !taken.includes(n)), n => g.used[n] || 0)[0],
      by: by.id,
      from: now,
      due: now + all,
      secs: all,
    };
    g.used[g.asks[p.id].n] = (g.used[g.asks[p.id].n] || 0) + 1;
    buzz(c, p.id);
    return true;
  }
  // This order is over. news: 'done', 'late', or nothing when it's nobody's fault
  function over(c, id, news) {
    const { g } = c,
      { n, by } = g.asks[id];
    calm(c, n);
    delete g.asks[id];
    g.news[id] = news;
    g.next[id] = time(c) + (news ? TWEAK.pause : 0);
    g.busyAt[id] = g.busyAt[by] = time(c);
  }
  function late(c, id) {
    const { g } = c,
      { n, by } = g.asks[id],
      b = g.b[id];
    const absent = [id, by].some(x => sleeps(c, { id: x }));
    over(c, id, 'late');
    for (const x of new Set([id, by])) g.missed[x] = (g.missed[x] || 0) + 1;
    if (b) {
      fly(c, b, n, { faint: true });
      field.float(c, b, '!', RED);
    }
    field.sound(c, 'sad');
    if (absent || [id, by].some(x => c.byId(x).little)) return;
    g.late++;
    g.hurt += 1 / (TWEAK.toughness * traffic(c).tough * Math.max(1, atOnce(c, connected(c).length)));
    if (g.hurt < 1) return;
    g.hurt--;
    loseBit(c);
  }
  function loseBit(c) {
    if (c.g.lost >= ALL) return;
    const bit = field.things(c, Object.keys(BITS)[c.g.lost++])[0];
    field.sound(c, c.g.lost === ALL ? 'boom' : 'silly');
    if (!bit) return;
    Object.assign(bit, { loose: true, vy: -420 });
    field.burst(c, bit, YELLOW, 24);
  }
  // Somebody found it on the road.
  function bitBack(c) {
    if (!c.g.lost) return;
    const kind = Object.keys(BITS)[--c.g.lost];
    field.things(c, kind).forEach(o => (o.gone = true)); // still falling
    field.add(c, kind, { x: BITS[kind].x, y: -BACK.high, lands: c.g.t + BACK.secs });
  }
  // The thing itself jumps up from somebody.
  const fly = (c, b, n, more) =>
    field.add(c, THINGS[n].id, { x: b.x, y: b.y - 70, vx: (Math.random() - 0.5) * 300, vy: -520, flies: c.g.t, ...more });

  // ---- what happens to everybody at once. c.g.event is { kind, at: the time() it began, from: the same as played(), until, did: { id: how
  // much } } and whatever begin adds. Each has:
  //   begin(c, e, people)   returns how many seconds it takes at most
  //   during(c, e, people)  5 times a second. True: it worked out, false: it didn't, nothing: it goes on
  //   ended(c, e, people)   the same, when time is up. 'great' instead of true: a bit is back
  //   press(c, p, n, e)     somebody pressed one of their buttons
  //   phone(c, p, e, view)  their page. view: what it would be, with their own buttons
  const locked = view => ({ ...view, options: view.options.map(o => ({ ...o, mine: true })) });
  const EVENTS = {
    // A carabao sleeps on the road. Hands off, and not a sound.
    hush: {
      begin(c, e) {
        const [least, longest] = TWEAK.hush.secs;
        field.add(c, 'asleep', { x: 1360, y: 745, event: true });
        const secs = least + Math.random() * (longest - least);
        e.tease = e.from + secs * 0.6;
        return secs;
      },
      // A buzz in the middle, when it isn't over yet at all
      during(c, e, people) {
        if (e.teased || played(c) < e.tease) return;
        e.teased = true;
        people.forEach(p => buzz(c, p.id));
      },
      ended(c, e, people) {
        const loud = people.filter(p => e.did[p.id] === 0).length;
        return loud ? loud <= people.length * TWEAK.hush.noisy : 'great';
      },
      press(c, p, n, e) {
        if (played(c) < e.from + TWEAK.hush.notice) return;
        flash(c, p.id, n, false, 1);
        noise(c, p.little ? 'silly' : 'raspberry');
        count(c, p.id, 'noise');
        if (e.did[p.id] === undefined && c.g.b[p.id]) field.float(c, c.g.b[p.id], '!!', RED);
        if (!p.little) e.did[p.id] = 0;
        else e.kid = { ...e.kid, [p.id]: 1 }; // no harm done, but no points either
      },
      did: (e, p) => e.did[p.id] !== 0 && !(e.kid && e.kid[p.id]),
      phone: (c, p, e, view) => ({
        ...view,
        options: view.options.map(o => ({ ...o, mine: false, dim: true })), // they only look off
        title: e.teased ? say('Not yet… shhh!') : say('Shhh! Hands off!'),
        show: { svg: ART.asleep },
      }),
    },
    // Stuck in the mud: everybody pushes, as often as they can.
    push: {
      begin(c, e) {
        for (const x of [330, 1365]) field.add(c, 'mud', { x, y: 790, event: true });
        Object.assign(e, { force: 0, far: 0, last: e.from, fresh: {} });
        return TWEAK.push.secs;
      },
      during(c, e, people) {
        const { taps, back, most, great } = TWEAK.push,
          now = played(c),
          secs = now - e.last,
          real = people.filter(p => !p.bot),
          all = real.length ? real : people,
          // Whoever put their phone down doesn't count, up to half of them
          n = Math.max(1, Math.ceil(all.length / 2), all.filter(p => e.did[p.id]).length);
        for (const p of people) {
          // What's too quick for one person waits a little, and the rest is lost
          const had = Math.min(e.fresh[p.id] || 0, most),
            now = Math.min(had, most * secs);
          e.force += now;
          e.fresh[p.id] = had - now;
        }
        e.last = now;
        e.force = Math.max(0, e.force - back * n * secs);
        e.far = Math.min(1, e.force / (taps * n));
        if (e.far >= 1) return now - e.from < great ? 'great' : true;
      },
      ended: () => false,
      tap(c, p, e) {
        e.did[p.id] = (e.did[p.id] || 0) + 1;
        e.fresh[p.id] = (e.fresh[p.id] || 0) + 1;
        count(c, p.id, 'taps');
      },
      did: (e, p) => e.did[p.id] > 0,
      phone: (c, p) => ({ title: say('Stuck! Push, push, push!'), tap: { ...who(p), picture: 'hand' } }),
    },
    // A hole in the road. Whoever doesn't hold on flies out of the window, and hangs on behind for a moment.
    bump: {
      begin: () => TWEAK.bump.secs,
      during: (c, e, people) => people.every(p => e.did[p.id]) || undefined,
      ended(c, e, people) {
        const away = people.filter(p => !e.did[p.id]);
        for (const p of away) {
          c.g.hang[p.id] = c.g.t + TWEAK.bump.hang;
          count(c, p.id, 'fell');
        }
        if (away.length) field.sound(c, 'whistleFall');
        return away.filter(p => !p.little && !sleeps(c, p)).length <= people.length * TWEAK.bump.miss;
      },
      tap: (c, p, e) => (e.did[p.id] = 1),
      did: (e, p) => e.did[p.id] > 0,
      phone: (c, p, e, view) =>
        e.did[p.id]
          ? { ...locked(view), title: say('Hold on tight!'), show: { picture: 'hand' } }
          : { title: say('BUMP! Hold on!'), tap: { ...who(p), picture: 'hand' } },
    },
    // The lechon has to get to everybody, once. Whoever has it passes it on.
    lechon: {
      begin(c, e, people) {
        const list = shuffle(people.map(p => p.id)),
          many = Math.max(1, Math.ceil(list.length / TWEAK.lechon.people));
        Object.assign(e, { far: 0, many, left: list, hold: [], since: {}, had: {} });
        for (let i = 0; i < many; i++) hand(c, e);
        return TWEAK.lechon.secs + (TWEAK.lechon.each * people.length) / many;
      },
      during(c, e, people) {
        // Also for who has only just come
        for (const { id } of people)
          if (!e.had[id] && !e.left.includes(id)) {
            e.left.push(id);
            e.until += TWEAK.lechon.slip;
          }
        for (const id of e.hold.slice()) {
          const p = people.find(x => x.id === id),
            secs = played(c) - e.since[id];
          if (p && !p.bot && secs < TWEAK.lechon.slip) continue;
          // Their phone died, or it's lying somewhere: it slips on by itself, and that costs no time. (A bot can't see what it has.)
          if (p && p.bot && secs < 1) continue;
          if (p && p.bot) e.did[id] = 1;
          else e.until += Math.max(0, secs - TWEAK.lechon.each);
          pass(c, e, id);
        }
        while (e.hold.length < e.many && e.left.length) if (!hand(c, e)) break;
        e.far = (Object.keys(e.had).length - e.hold.length) / Math.max(1, Object.keys(e.had).length + e.left.length);
        if (e.hold.length || e.left.length) return;
        return e.until - played(c) > (e.until - e.from) * TWEAK.lechon.great ? 'great' : true;
      },
      ended: () => false,
      press(c, p, n, e) {
        if (n !== PASS || !e.hold.includes(p.id)) return;
        e.did[p.id] = 1;
        pass(c, e, p.id);
      },
      did: (e, p) => e.did[p.id] > 0,
      phone(c, p, e, view) {
        const lechon = { svg: ART.lechon };
        if (e.hold.includes(p.id))
          return {
            title: say('You have the lechon!'),
            options: [{ ...choices(c, LABELS)[PASS], ...lechon }],
            buzz: view.buzz,
          };
        return {
          ...locked(view),
          title: e.had[p.id] ? say('Yum! Hurry them up!') : say('The lechon is coming!'),
          show: lechon,
        };
      },
    },
  };
  // To the next one who hasn't had it. False if there's nobody
  function hand(c, e) {
    const there = connected(c).map(p => p.id);
    e.left = e.left.filter(id => there.includes(id));
    const to = e.left.shift();
    if (!to) return false;
    e.hold.push(to);
    e.had[to] = 1;
    e.since[to] = played(c);
    buzz(c, to);
    return true;
  }
  function pass(c, e, id) {
    e.hold = e.hold.filter(x => x !== id);
    most(c, id, 'hog', played(c) - e.since[id]);
    field.sound(c, 'hop');
    hand(c, e);
  }
  function startEvent(c, people) {
    const { g } = c,
      { events } = here(c),
      kind = events[(g.events - 1) % events.length],
      e = { kind, at: time(c), from: played(c), did: {} };
    g.event = e;
    e.until = e.from + EVENTS[kind].begin(c, e, people);
    field.add(c, 'say' + kind, { x: 800, y: 112, event: true });
    if (e.far !== undefined) for (let nr = 0; nr < BAR.boxes; nr++) field.add(c, 'todo', { x: 800 + (nr - (BAR.boxes - 1) / 2) * BAR.wide, y: BAR.y, event: true, nr }); // prettier-ignore
    people.forEach(p => buzz(c, p.id));
    field.sound(c, kind === 'hush' ? 'slideDown' : kind === 'bump' ? 'spring' : 'toot');
  }
  function endEvent(c, good, people) {
    const { g } = c,
      e = g.event,
      { did } = EVENTS[e.kind];
    g.event = null;
    g.away += played(c) - e.from;
    EVERY.forEach(n => calm(c, n)); // they were pressing something else until now
    // Nobody remembers what they were yelling, so there's time to do it again.
    for (const ask of Object.values(g.asks)) Object.assign(ask, { from: e.at, due: e.at + ask.secs });
    field.things(c).forEach(o => o.event && (o.gone = true));
    for (const p of people) if (did(e, p) && g.b[p.id]) field.score(c, g.b[p.id], TWEAK.helped);
    if (good) {
      field.sound(c, 'hooray');
      field.burst(c, { x: 800, y: 300 }, YELLOW, 40);
      if (good === 'great') bitBack(c);
    } else loseBit(c);
  }
  // A sound that somebody could make many times a second
  function noise(c, name) {
    if (played(c) < (c.g.noiseAt || 0)) return;
    c.g.noiseAt = played(c) + 0.7;
    field.sound(c, name);
  }

  // What the TV shows above somebody: the lechon, or what they need, if they can't be counted on to yell that themselves
  function wishOf(c, b) {
    const { event: e, asks } = c.g;
    if (e) return e.hold && e.hold.includes(b.id) ? 'lechon' : null;
    return asks[b.id] && helped(c.byId(b.id)) ? THINGS[asks[b.id].n].id : null;
  }

  // ---- what moves on the TV
  const field = arena({
    back: 'page',
    r: 44,
    kinds: {
      road: { svg: ART.road, r: half(400), under: true, walls: 'wrap' }, // or it would be gone outside
      cloud: { picture: 'cloud', r: 70, under: true },
      bunting: { svg: ART.bunting, r: half(500), under: true },
      palm: { svg: ART.palm, r: 165, under: true },
      hut: { svg: ART.hut, r: 165, under: true },
      pine: { svg: ART.pine, r: 165, under: true },
      rockSide: { picture: 'rock', r: 120, under: true },
      house: { svg: ART.house, r: 165, under: true },
      church: { svg: ART.church, r: 185, under: true },
      feet: { svg: ART.feet, r: 50 },
      ...JEEP,
      rain: { svg: ART.rain, r: half(420), secs: 1.5 },
      mud: { svg: ART.mud, r: 120 },
      asleep: { svg: ART.asleep, r: 150 },
      sayhush: { svg: ART.hush, r: 170 },
      saypush: { svg: ART.push, r: 170 },
      saylechon: { svg: ART.pass, r: 170 },
      saybump: { svg: ART.hold, r: 170 },
      todo: { shape: 'box', color: '#4b4660', r: 22 },
      ready: { shape: 'box', color: GREEN, r: 22 },
      bubble: { shape: 'ball', color: '#ffffff', r: 46 },
      lechon: { svg: ART.lechon, r: 58 },
      ...Object.fromEntries(THINGS.map(x => [x.id, { ...x.look, r: 42 }])),
    },
    place(c) {
      const taken = field.people(c).map(b => b.seat),
        seat = Math.max(0, [...SEATS, null].findIndex((_, i) => !taken.includes(i))) % SEATS.length;
      return { ...SEATS[seat], seat };
    },
    step(c, dt) {
      const { g } = c,
        now = time(c),
        e = g.event,
        { side, over: above, rain, fireworks } = here(c),
        onFoot = g.lost >= ALL,
        stopped = e && (e.kind === 'hush' || e.kind === 'push'),
        fast = stopped ? 0 : (DRIVE.slow + DRIVE.more * g.n) * (onFoot ? DRIVE.onFoot : 1),
        sunk = e && e.kind === 'push' ? STUCK * (1 - (e.far || 0)) : 0,
        rattle = i => (stopped ? 0 : Math.sin(g.t * SHAKE.fast + i) * SHAKE.far * (1 + g.lost / ALL) * (e && e.kind === 'bump' ? 4 : 1)) + sunk;
      g.driven += fast * dt;
      if (!stopped && field.every(c, 'side', 1.6)) field.add(c, any(side), { x: 1755, y: 505, drift: 1 });
      if (!stopped && field.every(c, 'above', 4))
        field.add(c, above, { x: 1755, y: 60 + Math.random() * 90, drift: above === 'cloud' ? 0.3 : 0.8 });
      if (rain && field.every(c, 'rain', 0.22))
        field.add(c, 'rain', { x: Math.random() * 1600, y: -100, vx: 0, vy: 900 });
      if (fireworks && field.every(c, 'fire', 1.3))
        field.burst(c, { x: Math.random() * 1600, y: 60 + Math.random() * 150 }, any([RED, YELLOW, GREEN, '#6fc3ff']), 26);
      const things = field.things(c),
        feet = things.filter(o => o.kind === 'feet');
      if (onFoot && !feet.length) FEET.forEach((x, nr) => field.add(c, 'feet', { x, y: 730, nr }));
      if (!onFoot) feet.forEach(o => (o.gone = true));
      for (const o of things) {
        const home = JEEP[o.kind];
        if (o.flies !== undefined) {
          o.vy += FLY.pull * dt;
          if (g.t - o.flies > FLY.secs) o.gone = true;
        } else if (o.wish) {
          const b = g.b[o.wish];
          if (!b || wishOf(c, b) !== o.what) o.gone = true;
          else Object.assign(o, { x: b.x, y: b.y - WISH });
        } else if (e && o.event && o.nr !== undefined) o.kind = e.far * BAR.boxes >= o.nr + 1 ? 'ready' : 'todo';
        else if (o.kind === 'road') {
          const all = ROAD.wide * ROAD.tiles; // each one that's left behind comes back in front
          o.x = ((((o.nr * ROAD.wide - g.driven) % all) + all) % all) - ROAD.wide / 2;
        } else if (o.drift) o.vx = -fast * o.drift;
        else if (o.kind === 'feet') o.y = 730 + (stopped ? 0 : Math.abs(Math.sin(g.t * 9 + o.nr)) * -30);
        else if (o.loose) {
          o.vy += FALL.pull * dt;
          o.x -= FALL.back * dt; // by hand: what has a vx to the left is drawn mirrored, and a sign has letters
        } else if (home) {
          const up = (g.hops[o.kind] || 0) - g.t, // seconds left of its jump
            above = Math.max(0, (o.lands || 0) - g.t) / BACK.secs;
          o.y = home.y + rattle(0) - above * BACK.high - (up > 0 ? Math.sin((up / HOP.secs) * Math.PI) * HOP.high : 0);
        }
      }
      for (const b of field.people(c)) {
        const ask = !e && g.asks[b.id],
          hurry = ask && (ask.due - now) / (ask.due - ask.from) < HURRY,
          behind = g.hang[b.id] > g.t,
          seat = behind ? BEHIND : SEATS[b.seat],
          wish = wishOf(c, b);
        b.x = seat.x + (hurry ? Math.sin(g.t * 45 + b.seat) * 7 : 0);
        b.y = seat.y + (behind ? Math.sin(g.t * 14) * 14 : rattle(b.seat));
        b.ring = hurry ? RED : null;
        b.faint = g.out[b.id] > now;
        if (wish && !things.some(o => o.wish === b.id && o.what === wish))
          for (const kind of wish === 'lechon' ? ['lechon'] : ['bubble', wish])
            field.add(c, kind, { x: b.x, y: b.y - WISH, wish: b.id, what: wish, size: kind === 'bubble' ? 1 : 0.8 });
      }
    },
  });

  // ---- the game
  const ENDS = [
      // for 1 star, 2...
      say('It’s a miracle that we got here!'),
      say('Don’t ask what happened on the way!'),
      say('Held together with tape!'),
      say('A bit rattly, but we’re here!'),
      say('What a crew! What a trip!'),
    ],
    ON_FOOT = say('We ran the last bit!');
  // Silly ones, the best first: { name, of: (what they did, see count()) => how much of it, or nothing, why: how that's said }
  const AWARDS = [
    { name: say('Goat Bother'), of: x => x.wrong > 1 && x.wrong, why: n => say('{n} wrong presses', { n }) },
    { name: say('Loudest Crew Member'), of: x => x.yelled > 1 && x.yelled, why: n => say('{n} orders yelled', { n }) },
    { name: say('Carabao Alarm'), of: x => x.noise, why: n => (n > 1 ? say('{n} times', { n }) : say('Shhh!')) },
    {
      name: say('Quickest Thumb'),
      of: x => x.pressed > 2 && -x.secs / x.pressed,
      why: n => say('{n} seconds a button', { n: (-n).toFixed(1) }),
    },
    {
      name: say('Had It All Along'),
      of: x => x.own > 3 && x.own,
      why: n => say('{n} seconds to look down', { n: Math.round(n) }),
    },
    { name: say('Window Hanger'), of: x => x.fell, why: () => say('Hold on next time!') },
    { name: say('Lechon Hog'), of: x => x.hog > 2 && x.hog, why: n => say('kept it for {n} seconds', { n: n.toFixed(1) }) },
    { name: say('Carabao Power'), of: x => x.taps > 9 && x.taps, why: n => say('{n} pushes', { n }) },
    { name: say('Best Button Presser'), of: x => x.pressed, why: n => say('{n} right ones', { n }) },
  ];
  // Who gets which: [{ id, i: which one, n }]. Nobody gets two.
  function awards(c) {
    const out = [];
    AWARDS.forEach(({ of }, i) => {
      const [first] = best(
        c.here
          .filter(p => !out.some(x => x.id === p.id))
          .map(p => ({ id: p.id, i, n: of(c.g.stats[p.id] || {}) }))
          .filter(x => x.n),
        x => -x.n
      );
      if (first && out.length < TWEAK.awards) out.push(first);
    });
    return out;
  }
  const TRAFFIC = {
      easy: { label: say('Easy') },
      normal: { label: say('Normal') },
      rush: { label: say('Rush hour') },
    },
    before = setup('draft-jeepney', {
      traffic: { type: 'choice', label: say('Traffic'), values: TRAFFIC, default: 'normal' },
    });
  const game = rounds({
    total: TRIP.length,
    secs: TWEAK.secs,
    ready: TWEAK.ready,
    show: 7,
    screens: c => (isLast(c) && c.g.awards.length ? 2 : 1), // how we got there, and then the awards
    begin(c) {
      const { g } = c;
      field.begin(c);
      Object.assign(g, { has: {}, asks: {}, next: {}, out: {}, busyAt: {}, calls: {}, mashed: {} });
      Object.assign(g, { hang: {}, orders: 0 });
      Object.assign(g, { news: {}, flash: {}, calm: {}, hops: {}, event: null, events: 0, away: 0, noiseAt: 0, driven: 0 });
      g.swapAt = inRound(c, TWEAK.swap);
      g.buzzes = g.buzzes || {};
      g.lost = g.lost || 0; // one trip: what's off stays off
      g.hurt = g.hurt || 0;
      g.done = g.done || 0;
      g.late = g.late || 0;
      // How often something was on a phone and asked for, so that others come next
      g.dealt = g.dealt || {};
      g.used = g.used || {};
      g.stats = g.stats || {};
      // Whoever has put their phone down has still put it down
      g.touched = Object.fromEntries(c.here.map(p => [p.id, (g.missed || {})[p.id] >= TWEAK.sleepy.late ? -TWEAK.secs : 0]));
      g.missed = g.missed || {};
      for (let i = 0; i < ROAD.tiles; i++) field.add(c, 'road', { x: i * ROAD.wide - ROAD.wide / 2, y: ROAD.y, nr: i });
      const off = Object.keys(BITS).slice(0, g.lost);
      for (const kind in JEEP) if (!off.includes(kind)) field.add(c, kind, { x: JEEP[kind].x, y: JEEP[kind].y });
      if (isLast(c)) dealPairs(c);
      deal(c, shuffle(c.here));
    },
    during(c) {
      const { g } = c,
        people = connected(c),
        there = id => people.some(p => p.id === id);
      deal(c, people);
      if (g.event) {
        const e = g.event,
          { during, ended } = EVENTS[e.kind],
          good = during && during(c, e, people);
        if (good !== undefined) endEvent(c, good, people);
        else if (played(c) >= e.until) endEvent(c, ended(c, e, people), people);
        return;
      }
      const now = time(c);
      for (const id in g.asks) {
        const ask = g.asks[id];
        // Somebody has gone, or their phone died: that's nobody's fault.
        if (!there(id) || !there(ask.by) || !g.has[ask.by].includes(ask.n)) over(c, id);
        else if (now >= ask.due + TWEAK.grace) late(c, id);
      }
      if (now >= TWEAK.events[g.events] && people.length) {
        g.events++;
        return startEvent(c, people);
      }
      if (now >= g.swapAt) {
        g.swapAt = now + inRound(c, TWEAK.swap);
        swap(c, people);
      }
      while (Object.keys(g.asks).length < atOnce(c, people.length) && order(c, people));
    },
    end(c) {
      const left = ALL - c.g.lost;
      if (left) for (const p of c.here) award(c, c.g.gain, p.id, left * TWEAK.bonus);
      if (isLast(c)) c.g.awards = awards(c);
    },
    title: c =>
      !isLast(c)
        ? say('Next stop: {place}!', { place: TRIP[c.g.n].place })
        : c.g.page
          ? say('And the awards go to…')
          : say('We made it to the fiesta!'),
    // The crew first: at the end the whole TV is for how the jeepney got there. Then the awards, and who won comes after that.
    after(c) {
      const { lost, done, late, page } = c.g,
        look = here(c).look,
        said = lost
          ? say('{done} orders in time, {late} too late, {lost} of {all} bits gone', { done, late, lost, all: ALL })
          : say('{done} orders in time, {late} too late, and nothing fell off', { done, late });
      if (!isLast(c)) return { note: said, look };
      if (page)
        return {
          rows: c.g.awards.map(({ id, i, n }) => ({ ...who(c.byId(id)), tag: AWARDS[i].why(n), score: AWARDS[i].name })),
          look,
        };
      const stars = starsFor(c.g);
      return {
        rows: null,
        big: { svg: portrait(lost, stars), wide: true },
        lines: [lost >= ALL ? ON_FOOT : ENDS[stars - 1]],
        note: said,
        look,
      };
    },
    told(c, p) {
      const mine = isLast(c) && c.g.page && c.g.awards.find(x => x.id === p.id);
      if (mine) return { title: AWARDS[mine.i].name, note: AWARDS[mine.i].why(mine.n), show: { picture: 'crown' } };
    },
    tv: c => ({
      ...field.tv(c),
      kicker: say('Round {n} of {total}: {place}', { n: c.g.n, total: c.g.total, place: here(c).place }),
      look: here(c).look,
    }),
    phone(c, p) {
      const { g } = c,
        ask = g.asks[p.id],
        e = g.event,
        out = isOut(c, p),
        f = g.flash[p.id],
        all = choices(c, LABELS, () => out),
        // A bot can't hear anybody, so it only gets the buttons that are asked for.
        mine = (g.has[p.id] || []).filter(
          n => !p.bot || (!e && Object.values(g.asks).some(a => a.n === n && a.by === p.id))
        ),
        says = n =>
          f && f.thing === n && f.until > played(c)
            ? { flash: { n: g.n + '.' + f.n, good: f.good, text: f.good ? say('YES!') : p.little ? say('Boing!') : say('Oops!') } }
            : {},
        view = { options: mine.map(n => ({ ...all[n], ...THINGS[n].look, ...says(n) })), buzz: g.buzzes[p.id] || 0 };
      if (g.phase === 'ready') return { ...view, title: say('These are your buttons'), show: { picture: 'hand' } };
      if (e) return EVENTS[e.kind].phone(c, p, e, view);
      if (ask) return { ...view, title: THINGS[ask.n].order, show: THINGS[ask.n].look };
      if (g.news[p.id] && time(c) < g.next[p.id])
        return g.news[p.id] === 'own'
          ? { ...view, title: say('You had it all along!'), show: { picture: 'star' } }
          : g.news[p.id] === 'done'
          ? { ...view, title: say('Yes! Well yelled!'), show: { picture: 'star' } }
          : { ...view, title: say('Too late!'), show: { picture: 'rock' } };
      return { ...view, title: say('Listen!'), show: { svg: ART.ear } };
    },
  });

  return {
    ...game,
    ...field.parts,
    options: before.options,
    start(c) {
      game.start(c);
      before.open(c);
    },
    tick: c => (c.g.phase === 'setup' ? before.tick(c) : game.tick(c)),
    tv: c =>
      c.g.phase === 'setup'
        ? {
            kicker: 'Jeepney Crew',
            title: say('Traffic: {how}', { how: TRAFFIC[c.g.opt.traffic].label }),
            note: setup.choosing(c),
          }
        : game.tv(c),
    phone(c, p) {
      if (c.g.phase !== 'setup') return game.phone(c, p);
      if (c.lead !== p) return { title: 'Jeepney Crew', note: say('The host is choosing the traffic') };
      return { title: say('How bad is the traffic?'), picks: before.picks(c), buttons: [setup.go()] };
    },
    input(c, p, m) {
      const e = c.g.event;
      if (!m.tap || c.g.phase !== 'play' || !e || !EVENTS[e.kind].tap) return;
      touch(c, p);
      EVENTS[e.kind].tap(c, p, e);
    },
    join(c, p) {
      field.parts.join(c, p);
      if (!c.g.has) return;
      deal(c, [p]);
      c.g.busyAt[p.id] = time(c);
    },
    leave(c, p) {
      field.parts.leave(c, p);
      if (!c.g.has) return;
      delete c.g.has[p.id];
      delete c.g.asks[p.id];
    },
    action(c, p, a) {
      if (c.g.phase === 'setup') return before.action(c, p, a);
      const { g } = c,
        n = picked(c, a, LABELS),
        e = g.event,
        b = g.b && g.b[p.id];
      if (n < 0) return;
      if (e) touch(c, p);
      if (e) return void (EVENTS[e.kind].press && EVENTS[e.kind].press(c, p, n, e));
      if (isOut(c, p) || !(g.has[p.id] || []).includes(n)) return;
      const now = time(c),
        id = Object.keys(g.asks).find(x => g.asks[x].n === n && g.asks[x].by === p.id),
        slept = sleeps(c, p);
      touch(c, p);
      if (id === undefined) {
        if (g.calm[n] > now || slept) return;
        flash(c, p.id, n, false, p.little ? 0.6 : TWEAK.out);
        count(c, p.id, 'wrong');
        if (p.little) {
          g.mashed[p.id] = now;
          return noise(c, 'silly');
        }
        g.out[p.id] = now + TWEAK.out;
        field.sound(c, 'raspberry');
        if (b) field.float(c, b, '?!', RED);
        return;
      }
      const mashed = p.little && g.mashed[p.id] >= Math.min(g.asks[id].from, now - TWEAK.little.mash);
      const own = id === p.id,
        secs = now - g.asks[id].from;
      over(c, id, own ? 'own' : 'done');
      g.done++;
      if (own) most(c, p.id, 'own', secs);
      else {
        count(c, id, 'yelled');
        count(c, p.id, 'pressed');
        count(c, p.id, 'secs', secs);
      }
      flash(c, p.id, n, true, TWEAK.cheer);
      if (b) {
        if (!mashed) field.score(c, b, TWEAK.press);
        fly(c, b, n);
      }
      if (g.b[id] && !own) field.score(c, g.b[id], TWEAK.yell);
      for (const kind in ANIMALS) if (ANIMALS[kind].of === THINGS[n].id) g.hops[kind] = g.t + HOP.secs;
      field.sound(c, own ? 'laugh' : THINGS[n].sound);
    },
    name: 'Jeepney Crew',
    min: 2,
    color: '#c2263f',
    icon: ART.icon,
    blurb: say('Yell what the jeepney needs!'),
    poster: { svg: POSTER },
    rules: [
      { text: say('Your phone says what the jeepney needs. Yell it!'), pic: 'frog' },
      { text: say('The button is on somebody else’s phone (mostly…). Listen!'), pic: 'hand' },
      { text: say('Too slow, and bits fall off. A red, shaking face is almost too late!'), pic: 'crash' },
      { text: say('Press what nobody asked for, and you’re out for {n} seconds.', { n: TWEAK.out }), pic: 'stop' },
    ],
    scoring: [
      { n: '+' + TWEAK.press, what: say('press what’s needed') },
      { n: '+' + TWEAK.yell, what: say('get your order done') },
      { n: '+' + TWEAK.bonus, what: say('all of you, for each bit still on') },
    ],
    look: { ...TRIP[0].look, field: 'cover', round: 'label', clock: 'label', phone: '#2b1b3d' },
  };
};
