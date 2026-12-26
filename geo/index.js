// Pin Drop's maps. Free sources, no keys: OpenStreetMap and Wikimedia Commons.
// Areas are cached on disk for a day and shared by every room playing there; open() gives one room its own current area.
// Locations are rounded to about 1 km before anything leaves this machine.
const fs = require('fs'),
  path = require('path'),
  crypto = require('crypto');
const { get, plain, problem, queue } = require('./web'),
  say = require('../games/say'),
  { usesMiles } = require('../games/units'),
  lookUp = require('./ip'),
  countries = require('./country'),
  buildMap = require('./map'),
  findPhotos = require('./photos');
const DIR = process.env.GEO_DIR || path.join(__dirname, '..', 'geo-cache'),
  DAY = 864e5,
  VERSION = 4, // bump when the cached shape changes
  RADII = [2, 4, 8];
fs.mkdirSync(DIR, { recursive: true });

const areas = {}, // "lat lon miles" -> data
  building = {}, // same key -> promise, so two rooms asking at once share the work
  mapQueue = queue(),
  photoQueue = queue();
const isFresh = data => !!data && Date.now() - data.at < DAY;
const file = name => path.join(DIR, name);
function save(data) {
  fs.writeFileSync(file('area.tmp'), JSON.stringify(data));
  fs.renameSync(file('area.tmp'), file('area-' + data.id + '.json'));
}
function loadAreas() {
  const keep = [];
  for (const name of fs.readdirSync(DIR).filter(f => /^area-\w+\.json$/.test(f)))
    try {
      const data = JSON.parse(fs.readFileSync(file(name), 'utf8'));
      if (data.version !== VERSION || !isFresh(data)) continue;
      areas[data.key] = data;
      keep.push(data.id);
      if (!data.photosDone) addPhotos(data);
    } catch {
      // half-written: treat it as missing
    }
  // Clear out our own old files.
  for (const f of fs.readdirSync(DIR))
    if (/^(map|p|area)-|^data\.json$/.test(f) && !keep.some(id => f.includes(id))) fs.unlinkSync(file(f));
}

// What to call this spot, and whether people there use miles.
async function describe(lat, lon) {
  try {
    const q = new URLSearchParams({ format: 'json', zoom: 10, lat, lon, 'accept-language': 'en' }),
      { address: a = {} } = await (await get('https://nominatim.openstreetmap.org/reverse?' + q, {}, 15)).json(),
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
  const area = {
    ...data,
    version: VERSION,
    id,
    key,
    lat,
    lon,
    at: Date.now(),
    name: where.name || (middle ? middle.t : ''),
    metric: where.metric,
    photos: [],
    photosDone: false,
  };
  fs.writeFileSync(file('map-' + id + '.json'), JSON.stringify(map));
  areas[key] = area;
  save(area);
  console.log('geo ready:', area.streets.length, 'streets', area.pois.length, 'places (photos follow)');
  addPhotos(area);
  return area;
}
// Photos arrive after the map is already playable.
function addPhotos(area) {
  const wanted = () => areas[area.key] === area && isFresh(area);
  photoQueue(async () => {
    if (!wanted()) return;
    area.photos = await findPhotos(area, (name, bytes) => fs.writeFileSync(file(name), bytes), wanted);
    area.photosDone = true;
    save(area);
    console.log('geo:', area.photos.length, 'photos added');
  }).catch(e => {
    console.log('geo photos: giving up for now,', e.message);
    setTimeout(() => addPhotos(area), 10 * 60000).unref();
  });
}
async function getArea(lat, lon, miles, tell) {
  if (!(Math.abs(lat) <= 85 && Math.abs(lon) <= 180)) throw problem(say('That location made no sense'));
  const near = v => Math.round(v * 100) / 100,
    key = [near(lat), near(lon), miles].join(' ');
  if (isFresh(areas[key])) return areas[key];
  building[key] =
    building[key] || createArea(key, near(lat), near(lon), miles, tell).finally(() => delete building[key]);
  return building[key];
}

// A town-level guess from an internet address: free, no key, remembered for a day. ip null means this machine's own.
const guesses = {};
async function guessFrom(ip) {
  const known = (guesses[ip] = guesses[ip] || { at: 0, place: null });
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

// One room's view of all this. saved: {key}, kept in the room's state. address(): the internet address of whoever is
// choosing, or null when they're on this machine's own network.
exports.open = (saved, address = () => null) => {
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
    async set(find, miles) {
      if (g.state === 'loading') return;
      g.state = 'loading';
      const tell = text => (g.msg = text);
      tell(say('Finding you…'));
      try {
        const [lat, lon] = await find();
        saved.key = (await getArea(lat, lon, RADII.includes(+miles) ? +miles : 4, tell)).key;
        g.picks++;
        g.state = 'ready';
      } catch (e) {
        console.log('geo failed:', e.message);
        g.state = 'error';
        tell(e.text || say('The map service is busy right now. Try again in a minute.'));
      }
    },
    search: (q, miles) =>
      g.set(async () => {
        const params = new URLSearchParams({ format: 'json', limit: 1, q }),
          [hit] = await (await get('https://nominatim.openstreetmap.org/search?' + params, {}, 20)).json();
        if (!hit) throw problem(say('Couldn’t find that place. Try adding the province, state or country.'));
        return [+hit.lat, +hit.lon];
      }, miles),
    async guessNow() {
      g.guess = await guessFrom(address());
    },
  };
  return g;
};
exports.dir = DIR;
exports.isPublic = name => /^(map|p)-[\w-]+\.(json|jpg)$/.test(name); // files browsers may fetch
exports.latest = () => Object.keys(areas).sort((a, b) => areas[b].at - areas[a].at)[0]; // for tests
loadAreas();
