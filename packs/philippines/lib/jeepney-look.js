// Where everything is on the TV, on a field of 1600 x 900, and two pictures made of the same pieces: how the jeepney got there, and what the
// game is about, for its rules.
const { ART } = require('./jeepney-art');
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
    ...[
      inside(1),
      roof(4),
      inside(4),
      roof(1),
      inside(2),
      roof(3),
      inside(5),
      roof(0),
      inside(3),
      roof(5),
      inside(0),
      roof(2),
    ],
    ...[0, 2, 4, 1, 3, 5].map(i => ({ x: inside(i).x, y: 640 })),
  ];
// Where the one with the rooster sits: the first of these that's free, far from the large words in the middle
const RIDES = [7, 3, 11, 5, 1, 9, 10, 0, 6, 2, 4, 8, 12, 13, 14, 15, 16, 17].map(i => SEATS[i]);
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
const STARS = 5;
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
module.exports = {
  BODY,
  BITS,
  ANIMALS,
  JEEP,
  ALL,
  FEET,
  SEAT,
  SEATS,
  RIDES,
  ROAD,
  SHAKE,
  HOP,
  FALL,
  FLY,
  BACK,
  STUCK,
  DRIVE,
  BAR,
  WISH,
  HURRY,
  BEHIND,
  RED,
  YELLOW,
  GREEN,
  STARS,
  half,
  portrait,
  POSTER,
};
