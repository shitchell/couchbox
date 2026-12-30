// How a game looks on the TV: exports.look = { page: ['#7ec850', '#3c8d2f'], pattern: 'hills', field: 'full' }. All keys are optional, and a game
// without any looks as games always did. What isn't in here is ignored, with a line in the log. public/tv-look.js and tv-look.css do the rest.
const color = v => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v),
  colors = v => color(v) || (Array.isArray(v) && v.length === 2 && v.every(color));
// Dark enough for white letters, and for small print that isn't quite white
const dark = v =>
  color(v) &&
  [1, 3, 5].reduce((sum, i) => sum + parseInt(v.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][(i - 1) / 2], 0) < 75;
const KEYS = {
  page: colors, // behind everything: a color, or two from top to bottom
  pattern: [
    'none',
    'dots',
    'lines',
    'wood',
    'felt',
    'stars',
    'rays',
    'hills',
    'doodles',
    'floes',
    'meadow',
    'lawn',
    'dusk',
  ], // over that, drawn once
  accent: color, // what stands out: the round, the pot
  text: ['light', 'dark'], // for a dark or a light page
  font: ['normal', 'hand', 'book', 'typed', 'poster'],
  round: ['bar', 'chip', 'label', 'hidden'], // how it looks. bar: only the words, as always. label: a strip of paper
  roundAt: ['left', 'center'],
  clock: ['chip', 'round', 'label', 'bare'],
  // full: the picture fills the screen, and round and clock lie on its corners. cover: the same up to all edges, but a bit of its top and
  // bottom is cut off (3% each, on most TVs). wide: nearly, with those on a strip above it, for when
  // something important may be in a corner
  field: ['normal', 'full', 'wide', 'cover'],
  players: ['bottom', 'sides', 'hidden'], // sides: icons and points left and right of the picture
  answers: ['round', 'square', 'notes', 'clouds'],
  phone: dark, // the phone's page during this game: a dark color
};
exports.KEYS = KEYS;
const complained = new Set();
exports.clean = (id, look, log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)) => {
  if (!look || typeof look !== 'object') return undefined;
  const good = {};
  for (const [key, v] of Object.entries(look)) {
    const may = Object.hasOwn(KEYS, key) && KEYS[key];
    if (may && (Array.isArray(may) ? may.includes(v) : may(v))) {
      good[key] = v;
      continue;
    }
    const what = `${id}: look.${key} ${may ? 'can’t be ' + JSON.stringify(v) : 'doesn’t exist'}, so it’s ignored`;
    if (complained.has(what)) continue;
    complained.add(what);
    log(what + (may ? (Array.isArray(may) ? '. ' + may.join(', ') : '. A color is #rrggbb, and the phone’s a dark one') : '. ' + Object.keys(KEYS).join(', '))); // prettier-ignore
  }
  return good;
};
