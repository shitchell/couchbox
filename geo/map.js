// Turns OpenStreetMap data into an unlabeled map plus lists of streets and places to ask about.
const { get, problem } = require('./web'),
  say = require('../games/say');
const TOO_LITTLE = say('Not enough mapped around there. Try a bigger area.');
async function overpass(q, emptyOk) {
  let err;
  for (const h of ['overpass-api.de', 'overpass.kumi.systems', 'overpass.private.coffee'])
    try {
      const j = await (
        await get('https://' + h + '/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) }, 80)
      ).json();
      if (j.elements && (j.elements.length || (emptyOk && !j.remark))) return j.elements;
      err = j.remark ? Error(j.remark) : problem(TOO_LITTLE);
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
const BARANGAY_HALL = 'barangay hall';
const BIG =
  /university|college|high school|mall|airport|stadium|hospital|museum|library|zoo|courthouse|(city|municipal) hall|cathedral|train station/i;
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
// tell(text) reports progress. Returns {data, map}: what the game needs, and what screens draw.
module.exports = async function buildMap(id, lat, lon, miles, tell) {
  const R = miles * 1609.34,
    kx = 111320 * Math.cos((lat * Math.PI) / 180),
    ky = 110540,
    U = 10000 / R; // map units: +-10000 from the center
  const XY = p => [Math.round((p.lon - lon) * kx * U), Math.round((lat - p.lat) * ky * U)];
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
  tell(say('Downloading the map…'));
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
    tell(say('Tracing the roads end to end…'));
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
      if (t.name && t.name.length > 2) {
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
        (t.amenity === 'townhall' && /\b(barangay|brgy)\b/i.test(t.name) && BARANGAY_HALL) ||
        KIND[t.amenity] ||
        KIND[t.leisure] ||
        KIND[t.tourism] ||
        KIND[t.shop] ||
        KIND[t.aeroway] ||
        KIND[t.railway],
      w = e.center || e;
    if (!k || !t.name || t.name.length < 3 || t.name.length > 45 || !w.lat) continue;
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
  if (streets.length + pois.length < 20) throw problem(TOO_LITTLE);
  return { map, data: { miles, unit: 1 / U, streets, pois } };
};
module.exports.KINDS = [...new Set([...Object.values(KIND), BARANGAY_HALL])]; // packs/town/games/pin.js has a text for each
