// Pin Drop. Neither screen says where the target is, just as for a person. What a local knows by heart, a bot has to look up:
// in the map data the server keeps on disk, if that's this machine. Skill decides whether it "knows" the spot and how far
// off the pin lands. Without that file (bots on another computer) it can only guess around the middle.
const fs = require('fs'),
  path = require('path');
// As in geo/index.js. Requiring that would clear out old map files under a running server.
const DIR = process.env.GEO_DIR || path.join(__dirname, '../../geo-cache'),
  EDGE = 9800, // map units from the center; 10000 is the edge
  MILES = 4, // a radius the location form offers
  GIVE_UP = 3;
const clamp = x => Math.round(Math.max(-EDGE, Math.min(EDGE, x))),
  inside = p => Math.abs(p[0]) < EDGE && Math.abs(p[1]) < EDGE;
// Roughly a bell curve around 0, mostly within -1 to 1.
const wobble = random => (random() + random() + random() - 1.5) / 0.75;

function loadArea(id) {
  if (!/^\w+$/.test(id)) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, 'area-' + id + '.json'), 'utf8'));
  } catch {
    return null; // the server is elsewhere, or keeps its maps in another folder
  }
}
// title: the phone's question; tv: the TV's screen. Returns {spots: [[x, y]...], famous}, or null.
function find(area, title, tv) {
  // The TV has the photo, and says what kind of thing it is.
  if (!area) return null;
  if (tv.photo) {
    const photo = area.photos.find(x => '/geo/' + x.f === tv.photo);
    return photo ? { spots: [photo.p], famous: photo.tags.includes('landmark') } : null;
  }
  const name = title.replace(/^Find any /, '').replace(/^Where is (.*)\?$/, '$1');
  if (tv.note !== '(street)') {
    const place = area.pois.find(x => x.name === name);
    return place ? { spots: place.pts, famous: place.big || place.pts.length > 1 } : null;
  }
  const street = area.streets.find(x => x.name === name),
    spots = street ? street.lines.flatMap(l => l.flatMap((x, i) => (i % 2 ? [] : [[x, l[i + 1]]]))).filter(inside) : [];
  return spots.length ? { spots, famous: street.cls < 2 } : null;
}
// Where the pin goes.
function drop(target, skill, random = Math.random) {
  const near = ([x, y], off) => [clamp(x + wobble(random) * off), clamp(y + wobble(random) * off)];
  if (!target) return near([0, 0], 4000);
  const spot = target.spots[Math.floor(random() * target.spots.length)],
    knows = 0.12 + 0.75 * skill + (target.famous ? 0.1 : -0.05);
  if (random() < knows) return near(spot, 300 + 1500 * (1 - skill));
  // Heard of it: the right side of town, or not even that.
  return random() < 0.5 ? near(spot, 3500) : near([0, 0], 4000);
}

const start = v =>
  v.picks && v.picks[0].key === 'theme' && (v.buttons || []).find(x => x.send && x.send.a && x.send.a.go);
module.exports = {
  games: ['pin'],
  asks({ v, mem }) {
    if (start(v)) return 'pin setup';
    if (v.locate) return (mem.located || 0) < GIVE_UP ? 'pin locate ' + v.locate.guess : undefined;
    if (v.map) return 'pin ' + v.map.n;
  },
  delay: ({ v }) => (v.map ? [5, 16] : [8, 12]),
  answer(b) {
    const { v, mem, skill, board } = b;
    if (start(v)) return start(v).send;
    if (v.locate) {
      // Only asked when the host sits out. The server's own guess is the one location a bot can honestly give. If there is
      // none, or its map won't load, it stops trying: the host can jump in and answer, and the game quits after 10 minutes.
      if (!v.locate.guess) return;
      mem.located = (mem.located || 0) + 1;
      return { t: 'geo', guess: 1, r: MILES };
    }
    return { t: 'act', a: { n: v.map.n, pin: drop(find(loadArea(v.map.id), v.title, board.v || {}), skill) } };
  },
  _: { drop, find, loadArea },
};
