// Pin Drop's maps. Free sources, no keys: OpenStreetMap and Wikimedia Commons.
// Areas are cached on disk for a day and shared by every room playing there; open() gives one room its own current area.
// In memory we keep a few lines about each, and the long lists only of those used lately.
// Locations are rounded to about 1 km before anything leaves this machine.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');
const { get, plain, problem, queue } = require('./web'),
  say = require('../games/say'),
  { isObject, readJson, writeSafely } = require('../files'),
  limiter = require('../limits'),
  { area: areaOf, whose } = require('../net'),
  { usesMiles } = require('../games/units'),
  lookUp = require('./ip'),
  countries = require('./country'),
  buildMap = require('./map'),
  findPhotos = require('./photos');
const DIR = process.env.GEO_DIR || path.join(__dirname, '..', 'geo-cache'),
  DAY = 864e5,
  VERSION = 4, // bump when the cached shape changes
  RADII = [2, 4, 8],
  LISTS = ['streets', 'pois', 'photos'], // the long ones
  MOST_LISTS = 15e6, // bytes of those in memory, as in their files: about 80 towns, or 5 of the very biggest cities
  NOMINATIM_GAP = 1100, // they allow one request a second
  MOST_WAITING = 20, // for Nominatim. More than that, and it's "busy"
  WINDOW = 10 * 60000, // in which one network of strangers can do this many:
  SEARCHES = 10,
  MAPS = 5; // new ones, that nobody has asked for lately
fs.mkdirSync(DIR, { recursive: true });

const areas = {}, // "lat lon miles" -> what we know about it, with its lists as getters
  lists = new Map(), // area id -> {size, streets, pois, photos}, the one used last at the end
  building = {}, // same key -> promise, so two rooms asking at once share the work
  mapQueue = queue(),
  photoQueue = queue(),
  nominatimQueue = queue(NOMINATIM_GAP),
  searches = limiter(SEARCHES, WINDOW),
  newMaps = limiter(MAPS, WINDOW);
// Everything we ask Nominatim goes through here. secs: how long an answer may take.
async function nominatim(what, params, secs) {
  if (nominatimQueue.size >= MOST_WAITING) throw Error('too many are waiting for Nominatim');
  const url = 'https://nominatim.openstreetmap.org/' + what + '?' + new URLSearchParams({ format: 'json', ...params });
  return nominatimQueue(async () => (await get(url, {}, secs)).json());
}
// Counts one more for this network, or refuses. Nobody at home is counted.
function allow(limit, net) {
  if (net === 'lan') return;
  if (limit.full(whose(net))) throw problem(say('That’s a lot of places! Wait a few minutes and try again.'));
  limit.hit(whose(net));
}
const isFresh = data => !!data && Date.now() - data.at < DAY;
const file = name => path.join(DIR, name);
const areaFile = id => file('area-' + id + '.json');
function remember(id, some, size) {
  lists.delete(id);
  lists.set(id, { size, ...some });
  let total = 0;
  for (const l of lists.values()) total += l.size;
  for (const [old, l] of lists) {
    if (total <= MOST_LISTS || old === id) break;
    lists.delete(old);
    total -= l.size;
  }
}
function listsOf(id) {
  let found = lists.get(id);
  if (!found) {
    const data = readJson(areaFile(id), isObject);
    if (!data) return { streets: [], pois: [], photos: [] }; // cleaned up by now: a game ends early
    found = Object.fromEntries(LISTS.map(k => [k, data[k]]));
    found.size = fs.statSync(areaFile(id)).size;
  }
  remember(id, found, found.size);
  return found;
}
// What stays in memory about an area. Its lists are read from its file when somebody needs them.
function know(data) {
  const about = { ...data };
  for (const k of LISTS) Object.defineProperty(about, k, { enumerable: false, get: () => listsOf(about.id)[k] });
  return (areas[about.key] = about);
}
function save(about, { streets, pois, photos }) {
  const json = JSON.stringify({ ...about, streets, pois, photos });
  writeSafely(areaFile(about.id), json);
  remember(about.id, { streets, pois, photos }, json.length);
}
function loadAreas() {
  const keep = [];
  for (const name of fs.readdirSync(DIR).filter(f => /^area-\w+\.json$/.test(f))) {
    const data = readJson(file(name), isObject);
    if (!data || data.version !== VERSION || !isFresh(data)) continue;
    const about = know(data);
    keep.push(about.id);
    if (!about.photosDone) addPhotos(about);
  }
  // Clear out our own old files. A damaged one can wait a day, for somebody to look at.
  for (const f of fs.readdirSync(DIR)) {
    if (!/^(map|p|area)-|^data\.json$/.test(f) || keep.some(id => f.includes(id))) continue;
    const stat = fs.statSync(file(f), { throwIfNoEntry: false }); // another server may share this folder
    if (!stat || (/\.damaged\d*$/.test(f) && Date.now() - stat.mtimeMs < DAY)) continue;
    fs.rmSync(file(f), { force: true });
  }
}

// What to call this spot, and whether people there use miles.
async function describe(lat, lon) {
  try {
    const { address: a = {} } = await nominatim('reverse', { zoom: 10, lat, lon, 'accept-language': 'en' }, 15),
      parts = [
        a.city || a.town || a.municipality || a.village || a.county,
        a.state || a.province || a.region,
        a.country,
      ];
    return {
      name: plain(parts.filter(Boolean).slice(0, 2).join(', '), 60),
      metric: !usesMiles((a.country_code || '').toUpperCase()),
    };
  } catch (e) {
    console.log('geo name:', e.message);
    return { name: '', metric: !(lat > 24 && lat < 49.5 && lon > -125 && lon < -66) };
  }
}
async function createArea(key, lat, lon, miles, tell) {
  const id = crypto.randomBytes(6).toString('hex'),
    [where, { map, data }] = [await describe(lat, lon), await mapQueue(() => buildMap(id, lat, lon, miles, tell))],
    middle = map.labels.slice().sort((a, b) => Math.hypot(...a.p) - Math.hypot(...b.p))[0];
  if (!writeSafely(file('map-' + id + '.json'), JSON.stringify(map))) throw Error('no place for the map');
  for (const old of Object.keys(areas)) if (Date.now() - areas[old].at > 7 * DAY) delete areas[old];
  const area = know({
    ...data,
    version: VERSION,
    id,
    key,
    lat,
    lon,
    at: Date.now(),
    name: where.name || (middle ? middle.t : ''),
    metric: where.metric,
    photosDone: false,
  });
  save(area, { ...data, photos: [] });
  console.log('geo ready:', data.streets.length, 'streets', data.pois.length, 'places (photos follow)');
  addPhotos(area);
  return area;
}
// Photos arrive after the map is already playable.
function addPhotos(area) {
  const wanted = () => areas[area.key] === area && isFresh(area);
  photoQueue(async () => {
    if (!wanted()) return;
    const photos = await findPhotos(area, (name, bytes) => writeSafely(file(name), bytes), wanted);
    area.photosDone = true;
    save(area, { ...listsOf(area.id), photos });
    console.log('geo:', photos.length, 'photos added');
  }).catch(e => {
    console.log('geo photos: giving up for now,', e.message);
    setTimeout(() => addPhotos(area), 10 * 60000).unref();
  });
}
async function getArea(lat, lon, miles, tell, net) {
  if (!(Math.abs(lat) <= 85 && Math.abs(lon) <= 180)) throw problem(say('That location made no sense'));
  const near = v => Math.round(v * 100) / 100,
    key = [near(lat), near(lon), miles].join(' ');
  if (isFresh(areas[key])) return areas[key];
  if (!building[key]) {
    allow(newMaps, net);
    building[key] = createArea(key, near(lat), near(lon), miles, tell)
      .catch(e => {
        if (!e.text && net !== 'lan') newMaps.undo(whose(net)); // the service failed, rather than the place being no good
        throw e;
      })
      .finally(() => delete building[key]);
  }
  return building[key];
}

// A town-level guess from an internet address: free, no key, remembered for a day. Like the country, it goes by the larger block
// around a network, so nobody hears who's asking (see area() in net.js). Our own network: this machine's own address.
const guesses = {};
async function guessFrom(network) {
  const block = areaOf(network);
  if (!block) return null;
  const { net, ip } = block;
  if (Object.keys(guesses).length > 5000) for (const old of Object.keys(guesses)) delete guesses[old];
  const known = (guesses[net] = guesses[net] || { at: 0, place: null });
  if (Date.now() - known.at < (known.place ? DAY : 60000)) return known.place;
  known.at = Date.now();
  const place = await lookUp(ip, j => {
    const lat = parseFloat(j.latitude),
      lon = parseFloat(j.longitude);
    if (!j.city || isNaN(lat) || isNaN(lon)) return null;
    return { lat, lon, name: plain([j.city, j.region].filter(Boolean).join(', '), 50) };
  }).catch(() => null); // already in the log
  if (place) known.place = place;
  return place;
}
exports.country = countries(file('countries.json')); // a phone's network -> its country, or null

// One room's view of all this. saved: {key}, kept in the room's state. chooser(): the network of whoever is choosing (ws.net).
// net, below: the network of whoever asks, for the limits.
exports.open = (saved, chooser = () => 'lan') => {
  const g = {
    state: areas[saved.key] ? 'ready' : 'none', // none, loading, ready, error
    msg: '',
    picks: 0, // how many times a location was chosen
    guess: null,
    get data() {
      return areas[saved.key] || null;
    },
    // A failed lookup leaves the last good map usable.
    fresh: () => g.state !== 'loading' && isFresh(g.data),
    // find: async () => [lat, lon]
    async set(find, miles, net = 'lan') {
      if (g.state === 'loading') return;
      g.state = 'loading';
      const tell = text => (g.msg = text);
      tell(say('Finding you…'));
      try {
        const [lat, lon] = await find();
        saved.key = (await getArea(lat, lon, RADII.includes(+miles) ? +miles : 4, tell, net)).key;
        g.picks++;
        g.state = 'ready';
      } catch (e) {
        console.log('geo failed:', e.message);
        g.state = 'error';
        tell(e.text || say('The map service is busy right now. Try again in a minute.'));
      }
    },
    search: (q, miles, net = 'lan') =>
      g.set(
        async () => {
          allow(searches, net);
          const [hit] = await nominatim('search', { limit: 1, q }, 20);
          if (!hit) throw problem(say('Couldn’t find that place. Try adding the province, state or country.'));
          return [+hit.lat, +hit.lon];
        },
        miles,
        net
      ),
    async guessNow() {
      g.guess = await guessFrom(chooser());
    },
  };
  return g;
};
exports.dir = DIR;
exports.isPublic = name => /^(map|p)-[\w-]+\.(json|jpg)$/.test(name); // files browsers may fetch
exports.latest = () => Object.keys(areas).sort((a, b) => areas[b].at - areas[a].at)[0]; // for tests
loadAreas();
