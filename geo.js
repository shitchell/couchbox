// Local map + photos for Pin Drop. Free sources, no keys: OpenStreetMap (Overpass, Nominatim) and Wikimedia Commons.
// Cached on disk for 24h. The location is rounded to ~1 km before anything leaves this machine.
const fs = require('fs'),
  path = require('path');
const DIR = process.env.GEO_DIR || path.join(__dirname, 'geo-cache'),
  DAY = 864e5,
  V = 3 /* bump when the cached shape changes */,
  HEAD = { 'User-Agent': 'local-party-game/1.0' };
fs.mkdirSync(DIR, { recursive: true });
const G = (module.exports = { dir: DIR, state: 'none', msg: '', data: null });
try {
  G.data = JSON.parse(fs.readFileSync(path.join(DIR, 'data.json'), 'utf8'));
  G.state = 'ready';
} catch (e) {
  if (e.code !== 'ENOENT') console.log('geo cache unreadable', e.message);
}
G.isPublic = name => /^(map|p)-[\w-]+\.(json|jpg)$/.test(name); // files browsers may fetch
// A failed lookup leaves the last good map usable.
G.fresh = () => G.state !== 'loading' && !!G.data && G.data.v === V && Date.now() - G.data.at < DAY;
G.upgrade = () => {
  const d = G.data;
  if (d && d.v !== V && d.lat != null && Date.now() - d.at < DAY) {
    console.log('geo: refreshing the current area for the new version');
    return G.set(async () => [d.lat, d.lon], d.miles);
  }
  if (G.fresh()) G.photos();
};
const get = async (url, opt = {}, secs = 60) => {
  const r = await fetch(url, { headers: HEAD, signal: AbortSignal.timeout(secs * 1000), ...opt });
  if (!r.ok) throw Error(new URL(url).host + ' said ' + r.status);
  return r;
};
const plain = (s, n) =>
  String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&\w+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
async function overpass(q, emptyOk) {
  let err;
  for (const h of ['overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee'])
    try {
      const j = await (
        await get('https://' + h + '/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) }, 80)
      ).json();
      if (j.elements && (j.elements.length || (emptyOk && !j.remark))) return j.elements;
      err = Error(j.remark || 'nothing mapped there');
    } catch (e) {
      err = e;
      console.log('geo:', h, e.message);
    }
  throw err;
}
// Join the pieces of a lake's shoreline end to end.
function stitch(ways) {
  const left = ways.filter(w => w && w.length > 1).map(w => w.slice()),
    rings = [],
    same = (a, b) => a.lat === b.lat && a.lon === b.lon;
  while (left.length) {
    const r = left.pop();
    let i;
    while (
      !same(r[0], r[r.length - 1]) &&
      (i = left.findIndex(w => same(w[0], r[r.length - 1]) || same(w[w.length - 1], r[r.length - 1]))) >= 0
    ) {
      const w = left.splice(i, 1)[0];
      if (!same(w[0], r[r.length - 1])) w.reverse();
      r.push(...w.slice(1));
    }
    rings.push(r);
  }
  return rings;
}
// City-level guess from this network's public address. Free, no key, asked at most once a day.
G.guess = null;
let asking = 0;
G.guessNow = async () => {
  const f = path.join(DIR, 'guess.json');
  if ((G.guess && Date.now() - G.guess.at < DAY) || Date.now() - asking < 60000) return;
  asking = Date.now();
  G.guess = null;
  try {
    const g = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (Date.now() - g.at < DAY) {
      G.guess = g;
      return;
    }
  } catch {}
  for (const u of ['https://get.geojs.io/v1/ip/geo.json', 'https://ipwho.is/'])
    try {
      const j = await (await get(u, {}, 10)).json(),
        lat = parseFloat(j.latitude),
        lon = parseFloat(j.longitude);
      if (!j.city || isNaN(lat) || isNaN(lon)) continue;
      G.guess = { at: Date.now(), lat, lon, name: plain(j.city + (j.region ? ', ' + j.region : ''), 50) };
      fs.writeFileSync(f, JSON.stringify(G.guess));
      return;
    } catch (e) {
      console.log('geo guess:', e.message);
    }
};
const CLASS = { motorway: 0, trunk: 0, primary: 1, secondary: 1, tertiary: 2 };
const KIND = {
  university: 'university',
  college: 'college',
  school: 'school',
  library: 'library',
  hospital: 'hospital',
  townhall: 'city hall',
  cinema: 'movie theater',
  theatre: 'theater',
  police: 'police station',
  fire_station: 'fire station',
  post_office: 'post office',
  restaurant: 'restaurant',
  fast_food: 'restaurant',
  cafe: 'cafe',
  ice_cream: 'ice cream shop',
  courthouse: 'courthouse',
  park: 'park',
  stadium: 'stadium',
  golf_course: 'golf course',
  nature_reserve: 'nature reserve',
  water_park: 'water park',
  sports_centre: 'sports center',
  museum: 'museum',
  attraction: 'attraction',
  zoo: 'zoo',
  gallery: 'gallery',
  mall: 'mall',
  supermarket: 'supermarket',
  department_store: 'store',
  aerodrome: 'airport',
  station: 'train station',
};
const BIG =
  /university|college|high school|mall|airport|stadium|hospital|museum|library|zoo|courthouse|city hall|train station/i;
// "North Main Street", "Main Street NW" and "Main Street" are one road to a player.
const DIR_WORD = '(?:North|South|East|West|Northeast|Northwest|Southeast|Southwest)';
const base = n =>
  n.replace(new RegExp('^' + DIR_WORD + ' (?=\\S+ \\S)'), '').replace(new RegExp(' ' + DIR_WORD + '$'), '');
function mergeRoads(st) {
  const by = {};
  for (const s of Object.values(st)) (by[base(s.name)] = by[base(s.name)] || []).push(s);
  return Object.entries(by).map(([n, a]) =>
    a.length === 1
      ? a[0]
      : {
          name: n,
          cls: Math.min(...a.map(s => s.cls)),
          len: a.reduce((t, s) => t + s.len, 0),
          lines: [].concat(...a.map(s => s.lines)),
        }
  );
}
const saveData = d => {
  fs.writeFileSync(path.join(DIR, 'data.tmp'), JSON.stringify(d));
  fs.renameSync(path.join(DIR, 'data.tmp'), path.join(DIR, 'data.json'));
};
// Chains: every location counts, however each one was typed in ("Moe's" and "Moe's Southwest Grill").
const bare = n =>
  n
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
function foldChains(poi) {
  for (const k of Object.keys(poi)) {
    const o = poi[k];
    if (o.chain || k.length < 4) continue;
    const big = Object.keys(poi).find(
      b =>
        poi[b].chain &&
        poi[b].kind === o.kind &&
        (b.startsWith(k + ' ') ||
          (k.startsWith(b + ' ') && /^(restaurant|express|cafe|grill|pizza|bakery|\d+)\b/.test(k.slice(b.length + 1))))
    );
    if (big) {
      poi[big].pts.push(...o.pts);
      delete poi[k];
    }
  }
  return poi;
}
async function build(lat, lon, miles) {
  lat = Math.round(lat * 100) / 100;
  lon = Math.round(lon * 100) / 100;
  const R = miles * 1609.34,
    kx = 111320 * Math.cos((lat * Math.PI) / 180),
    ky = 110540,
    U = 10000 / R; // map units: +-10000 from the center
  const XY = p => [Math.round((p.lon - lon) * kx * U), Math.round((lat - p.lat) * ky * U)],
    at = Date.now(),
    id = at.toString(36);
  const box = [lat - R / ky, lon - R / kx, lat + R / ky, lon + R / kx].map(v => v.toFixed(4)).join(','),
    inside = p => Math.abs(p[0]) < 9800 && Math.abs(p[1]) < 9800;
  const line = (g, min) => {
    const o = [];
    let l;
    g.forEach((p, i) => {
      if (!p) return;
      const q = XY(p);
      if (!l || i === g.length - 1 || Math.hypot(q[0] - l[0], q[1] - l[1]) > min) {
        o.push(q[0], q[1]);
        l = q;
      }
    });
    return o;
  };
  G.msg = 'Downloading the map…';
  const hw =
    'motorway|trunk|primary|secondary|tertiary' + (miles <= 5 ? '|residential|unclassified|living_street' : '');
  const el = await overpass(
    `[out:json][timeout:70][bbox:${box}];way["highway"~"^(${hw})$"];out geom;(way["natural"="water"];relation["natural"="water"];way["waterway"~"^(river|riverbank)$"];way["leisure"~"^(park|golf_course|nature_reserve)$"];);out geom;node["place"~"^(city|town|village|suburb|neighbourhood|hamlet)$"]["name"];out;(nwr["amenity"~"^(university|college|school|library|hospital|townhall|cinema|theatre|police|post_office|restaurant|fast_food|cafe|ice_cream|courthouse)$"]["name"];nwr["leisure"~"^(park|stadium|golf_course|nature_reserve|water_park|sports_centre)$"]["name"];nwr["tourism"~"^(museum|attraction|zoo|gallery)$"]["name"];nwr["shop"~"^(mall|supermarket|department_store)$"]["name"];nwr["aeroway"="aerodrome"]["name"];nwr["railway"="station"]["name"];);out center tags;`
  );
  const map = { id, miles, roads: [[], [], [], []], water: [], rivers: [], parks: [], labels: [] },
    st = {},
    poi = {};
  if (miles > 5) {
    // small roads were skipped above, but bigger roads often have residential stretches: fetch those by name
    const names = [...new Set(el.filter(e => e.tags && e.tags.highway && e.tags.name).map(e => base(e.tags.name)))].map(
      n => n.replace(/[\\^$.*+?()[\]{}|"]/g, '.')
    );
    G.msg = 'Tracing the roads end to end…';
    for (let i = 0; i < names.length; i += 150)
      el.push(
        ...(await overpass(
          `[out:json][timeout:70][bbox:${box}];way["highway"~"^(residential|unclassified|living_street)$"]["name"~"^((North|South|East|West|Northeast|Northwest|Southeast|Southwest) )?(${names.slice(i, i + 150).join('|')})( (North|South|East|West|Northeast|Northwest|Southeast|Southwest))?$"];out geom;`,
          true
        ))
      );
  }
  for (const e of el) {
    const t = e.tags || {};
    if (t.highway && e.geometry) {
      const c = t.highway in CLASS ? CLASS[t.highway] : 3,
        l = line(e.geometry, 25);
      map.roads[c].push(l);
      if (t.name) {
        const s = (st[t.name] = st[t.name] || { name: t.name, cls: 3, len: 0, lines: [] });
        s.cls = Math.min(s.cls, c);
        s.lines.push(l);
        for (let i = 2; i < l.length; i += 2)
          if (inside([l[i], l[i + 1]])) s.len += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]) / U;
      }
      continue;
    }
    if (t.place && t.name && e.lat) {
      const p = XY(e);
      if (inside(p))
        map.labels.push({
          t: t.name,
          p,
          r: ['city', 'town', 'village', 'suburb', 'hamlet', 'neighbourhood'].indexOf(t.place),
        });
      continue;
    }
    if (e.geometry || e.members) {
      // shapes to paint; the same parks come round again as points
      if (t.natural === 'water' && e.members)
        map.water.push(stitch(e.members.map(m => m.geometry && m.geometry.filter(Boolean))).map(r => line(r, 30)));
      else if (t.natural === 'water' || t.waterway === 'riverbank') map.water.push([line(e.geometry, 20)]);
      else if (t.waterway) map.rivers.push(line(e.geometry, 25));
      else if (e.geometry) map.parks.push([line(e.geometry, 25)]);
      continue;
    }
    const k =
        KIND[t.amenity] || KIND[t.leisure] || KIND[t.tourism] || KIND[t.shop] || KIND[t.aeroway] || KIND[t.railway],
      w = e.center || e;
    if (!k || !t.name || t.name.length > 45 || !w.lat) continue;
    const p = XY(w);
    if (!inside(p)) continue;
    const key = bare(t.brand && t.brand.length < 40 ? t.brand : t.name),
      o = (poi[key] = poi[key] || {
        name: t.brand && t.brand.length < 40 ? t.brand : t.name,
        kind: k,
        pts: [],
        big: false,
        chain: false,
      });
    if (t.brand) o.chain = true;
    o.pts.push(p);
    if ((t.wikidata && !t.brand) || BIG.test(t.name)) o.big = true;
  }
  map.labels.sort((a, b) => a.r - b.r);
  map.labels = map.labels
    .filter((l, i) => !map.labels.slice(0, i).some(m => Math.hypot(m.p[0] - l.p[0], m.p[1] - l.p[1]) < 2200))
    .slice(0, 12);
  const streets = mergeRoads(st).filter(s => s.len > (s.cls < 3 ? 600 : 1300)),
    pois = Object.values(foldChains(poi)).filter(o => o.pts.length <= (o.chain ? 30 : 6));
  if (streets.length + pois.length < 20) throw Error('Not enough mapped around there. Try a bigger area.');
  const near = map.labels.slice().sort((a, b) => Math.hypot(...a.p) - Math.hypot(...b.p))[0];
  fs.writeFileSync(path.join(DIR, 'map-' + id + '.json'), JSON.stringify(map));
  const data = {
    v: V,
    id,
    area: [lat, lon, miles].join(' '),
    lat,
    lon,
    at,
    miles,
    unit: 1 / U,
    name: near ? near.t : 'your area',
    streets,
    pois,
    photos: [],
    photosDone: false,
  };
  const was = G.data; // same area again, photos still fresh: keep them instead of asking Commons for the same ones
  if (
    was &&
    was.lat === lat &&
    was.lon === lon &&
    was.miles === miles &&
    was.photosDone &&
    was.photos.length &&
    was.photos[0].tags &&
    at - (was.photosAt || was.at) < DAY
  ) {
    data.photos = was.photos;
    data.photosDone = true;
    data.photosAt = was.photosAt || was.at;
  }
  saveData(data);
  for (const f of fs.readdirSync(DIR))
    if (/^(map|p)-/.test(f) && !f.includes(id) && !data.photos.some(p => p.f === f)) fs.unlinkSync(path.join(DIR, f)); // only our own older cache files
  return data;
}
const PEOPLE =
  /people|politic|speech|speakers|rally|births|players|(^|\W)(men|women|girls|boys)\W|portraits|visits|flickr images missing|campaign|aerial|satellite|astronaut|iss expedition|remote sensing|nasa|from space|inaturalist|automobiles|vehicles|flora|fauna|insects|plants|animals|birds|vance|turning point|exchangers|gage skidmore/i; // we want places
const NOT_TITLE =
  /map|logo|portrait|headshot|^ISS\d|^STS-?\d|earth|from space|landsat|sentinel|drone|meeting|performing|party|interview|pageant|certificate|quercus|goose|geese|\bbird|\bbmw\b|\d{8}|^[A-Z][a-z]+[ -][a-z]{3,}(ae|us|a|is|um|i)\b|diagram|chart|scan|document|newspaper|insect|moth|fungi|nude|cropped|background|concert|fest\b|\bvs\b|satellite|aerial/i;
// A photo must look like a place to be used at all; the tags also drive the themes.
const TAGS = {
  landmark:
    /histor|national register|museum|court ?house|city hall|town hall|monument|memorial|statue|landmark|church|cathedral|chapel|temple|synagogue|mosque|cemetery|library|depot|university|college|school|capitol|mansion|lighthouse|\btower\b|plantation/i,
  food: /restaurant|diner|cafe|coffee|bakery|brewery|pizz|burger|waffle|grill|\bbars? (in|and)|\bpubs?\b|food|ice cream|supermarket|market\b/i,
  fun: /\bparks?\b|trail|garden|\blakes?\b|river|creek|falls|mountain|beach|greenway|forest|stadium|arena|coliseum|ballpark|sports venue|theat(er|re)|zoo|aquarium|golf|playground|amusement arts|fountain/i,
  town: /building|street|avenue|\broad\b|bridge|hotel|\bmall\b|shopping|\bstores?\b|station|hospital|airport|plaza|skyline|downtown|\bhouse\b|fire (station|department)|post office|bank\b/i,
};
async function findPhotos(lat, lon, R, XY, inside, id, current) {
  const api = async q => {
    // Unhurried, and waits as long as Commons asks: this runs in the background while people play.
    let why;
    for (let i = 0; i < 8; i++) {
      if (!current()) throw Error('area changed');
      await nap(1500);
      const x = await fetch(
        'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', ...q }),
        { headers: HEAD, signal: AbortSignal.timeout(30000) }
      ).then(
        async r => ({ s: r.status, w: +r.headers.get('retry-after') || 0, j: await r.json().catch(() => ({})) }),
        e => ({ s: e.message, w: 0, j: {} })
      );
      if (x.j.query) return x.j;
      why = x.j.error ? x.j.error.code : 'status ' + x.s;
      const secs = Math.min(180, Math.max(x.w, 5 * 2 ** i));
      console.log('geo photos: ' + why + ', waiting ' + secs + 's');
      await nap(secs * 1000);
    }
    throw Error(why);
  };
  // Each search returns only its closest hits, which in a city all sit downtown, so search a 3x3 grid.
  const all = [],
    seen = new Set(),
    k = (R * 2) / 3;
  for (const [i, j] of [
    [0, 0],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ]) {
    const c = [lat + (i * k) / 110540, lon + (j * k) / (111320 * Math.cos((lat * Math.PI) / 180))]
      .map(v => v.toFixed(3))
      .join('|');
    try {
      for (const x of (
        await api({
          list: 'geosearch',
          gsnamespace: 6,
          gsradius: Math.round(Math.min(k * 0.71, 10000)),
          gslimit: 300,
          gscoord: c,
        })
      ).query.geosearch)
        if (!seen.has(x.pageid)) {
          seen.add(x.pageid);
          all.push(x);
        }
    } catch (e) {
      console.log('geo photos: skipped a square,', e.message);
    }
  }
  all.sort(() => Math.random() - 0.5);
  const some = [];
  for (const x of all) {
    x.p = XY(x);
    if (
      /\.jpe?g$/i.test(x.title) &&
      !NOT_TITLE.test(x.title) &&
      inside(x.p) &&
      !some.some(y => Math.hypot(y.p[0] - x.p[0], y.p[1] - x.p[1]) < 150) &&
      some.push(x) >= 200
    )
      break;
  }
  const cand = [];
  for (let i = 0; i < some.length; i += 50) {
    const pages = (
      await api({
        pageids: some
          .slice(i, i + 50)
          .map(x => x.pageid)
          .join('|'),
        prop: 'imageinfo',
        iiprop: 'url|size|extmetadata',
        iiurlwidth: 960,
        iiextmetadatafilter: 'Artist|LicenseShortName|Categories',
      })
    ).query.pages;
    for (const x of some.slice(i, i + 50)) {
      const f = ((pages[x.pageid] || {}).imageinfo || [])[0];
      if (!f || !f.thumburl || f.width < 700) continue;
      const m = f.extmetadata || {};
      if (
        PEOPLE.test(
          Object.values(m)
            .map(v => v.value)
            .join(' ')
        )
      )
        continue;
      const words =
        x.title +
        ' | ' +
        ((m.Categories || {}).value || '')
          .split('|')
          .filter(
            c =>
              !/^(taken with|photographs? (by|taken|of flags)|photos (by|from)|uploaded|united states photographs|panoramio|files|media|pages|self|cc-|flickr)/i.test(
                c
              )
          )
          .join(' | ');
      const tags = Object.keys(TAGS).filter(t => TAGS[t].test(words));
      if (tags.length) cand.push({ ...x, i: [f], tags, inside: /interior|inside|indoor|lobby/i.test(words) });
    }
  }
  // Take turns between tags so one busy subject doesn't crowd out the rest.
  const stem = x =>
    x.title
      .replace(/^File:|\.\w+$/g, '')
      .replace(/[\d()_,-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .slice(0, 30); // skips near-duplicates
  const good = [],
    out = [];
  for (let n = 0; n < 40 && good.length < 40; n++)
    for (const t of Object.keys(TAGS)) {
      const x = cand.find(y => y.tags.includes(t) && !good.some(z => stem(z) === stem(y)));
      if (x && good.length < 40) good.push(x);
    }
  for (let i = 0; i < good.length && current(); i++)
    try {
      const x = good[i];
      await nap(400);
      let r = await fetch(x.i[0].thumburl, { headers: HEAD, signal: AbortSignal.timeout(20000) });
      if (r.status === 429) {
        await nap(Math.min(180, +r.headers.get('retry-after') || 20) * 1000);
        r = await fetch(x.i[0].thumburl, { headers: HEAD, signal: AbortSignal.timeout(20000) });
      }
      if (!r.ok) throw Error('download ' + r.status);
      const f = 'p-' + id + '-' + i + '.jpg',
        b = Buffer.from(await r.arrayBuffer()),
        m = x.i[0].extmetadata || {};
      if (b[0] !== 0xff || b[1] !== 0xd8 || b.length > 3e6) continue;
      fs.writeFileSync(path.join(DIR, f), b);
      out.push({
        f,
        p: x.p,
        tags: x.tags,
        inside: x.inside,
        title: plain(x.title.replace(/^File:|\.\w+$/g, '').replace(/_/g, ' '), 60),
        by: plain(m.Artist && m.Artist.value, 40) || 'unknown',
        lic: plain(m.LicenseShortName && m.LicenseShortName.value, 20),
      });
    } catch (e) {
      console.log('geo photo:', e.message);
    }
  return out;
}
// Fills in photos after the map is already playable. Safe to call again: resumes after a restart.
const nap = ms => new Promise(r => setTimeout(r, ms));
let busy = null;
G.photos = async () => {
  const d = G.data;
  if (!d || d.v !== V || d.photosDone || busy === d.id) return;
  busy = d.id;
  const R = d.miles * 1609.34,
    kx = 111320 * Math.cos((d.lat * Math.PI) / 180),
    U = 10000 / R,
    current = () => G.data && G.data.id === d.id;
  try {
    const got = await findPhotos(
      d.lat,
      d.lon,
      R,
      p => [Math.round((p.lon - d.lon) * kx * U), Math.round((d.lat - p.lat) * 110540 * U)],
      p => Math.abs(p[0]) < 9800 && Math.abs(p[1]) < 9800,
      d.id,
      current
    );
    if (current()) {
      d.photos = got;
      d.photosDone = true;
      saveData(d);
      console.log('geo: ' + got.length + ' photos added');
    }
  } catch (e) {
    console.log('geo photos: giving up for now,', e.message);
    if (current()) setTimeout(() => G.photos(), 10 * 60000);
  }
  if (busy === d.id) busy = null;
};
G.set = (find, miles) => {
  // find: async () => [lat, lon]
  if (G.state === 'loading') return;
  miles = [2, 4, 8].includes(+miles) ? +miles : 4;
  const old = G.data;
  G.state = 'loading';
  G.msg = 'Finding you…';
  return (async () => {
    const [a, b] = await find();
    if (!(Math.abs(a) <= 85 && Math.abs(b) <= 180)) throw Error('That location made no sense');
    G.data = await build(a, b, miles);
    G.state = 'ready';
    console.log('geo ready:', G.data.streets.length, 'streets', G.data.pois.length, 'places', '(photos follow)');
    G.photos();
  })().catch(e => {
    console.log('geo failed:', e.message);
    G.data = old;
    G.state = 'error';
    G.msg = e.message;
  });
};
G.build = build; // for tests and rebuilds
G.search = (q, miles) =>
  G.set(async () => {
    const j = await (
      await get(
        'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ format: 'json', limit: 1, q }),
        {},
        20
      )
    ).json();
    if (!j.length) throw Error('Couldn’t find that place. Try a town or ZIP code.');
    return [+j[0].lat, +j[0].lon];
  }, miles);
