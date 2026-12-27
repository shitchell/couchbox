// Finds photos of places around a map, from Wikimedia Commons.
const { HEAD, nap, plain } = require('./web');
const PEOPLE =
  /people|politic|speech|speakers|rally|births|players|(^|\W)(men|women|girls|boys)\W|portraits|visits|flickr images missing|campaign|aerial|satellite|astronaut|iss expedition|remote sensing|nasa|from space|inaturalist|automobiles|vehicles|flora|fauna|insects|plants|animals|birds|vance|turning point|exchangers|gage skidmore/i; // we want places
const NOT_TITLE =
  /map|logo|portrait|headshot|^ISS\d|^STS-?\d|earth|from space|landsat|sentinel|drone|meeting|party|interview|pageant|certificate|quercus|goose|geese|\bbird|\bbmw\b|\d{8}|^[A-Z][a-z]+[ -][a-z]{3,}(ae|us|a|is|um|i)\b|diagram|chart|scan|document|newspaper|insect|moth|fungi|nude|cropped|background|concert|fest\b|\bvs\b|satellite|aerial/i;
// A photo must look like a place to be used at all; the tags also drive the themes.
const TAGS = {
  landmark:
    /histor|national register|museum|court ?house|city hall|town hall|monument|memorial|statue|landmark|church|cathedral|chapel|temple|synagogue|mosque|cemetery|library|depot|university|college|school|capitol|mansion|lighthouse|\btower\b|plantation/i,
  food: /restaurant|diner|cafe|coffee|bakery|brewery|pizz|burger|waffle|grill|\bbars? (in|and)|\bpubs?\b|food|ice cream|supermarket|market\b/i,
  fun: /\bparks?\b|trail|garden|\blakes?\b|river|creek|falls|mountain|beach|greenway|forest|stadium|arena|coliseum|ballpark|sports venue|theat(er|re)|zoo|aquarium|golf|playground|amusement|performing arts|fountain/i,
  town: /building|street|avenue|\broad\b|bridge|hotel|\bmall\b|shopping|\bstores?\b|station|hospital|airport|plaza|skyline|downtown|\bhouse\b|fire (station|department)|post office|bank\b/i,
};
// save(name, bytes) stores one file, and returns whether that worked. wanted() turns false when nobody needs these any more.
module.exports = async function findPhotos({ id, lat, lon, miles }, save, wanted) {
  const R = miles * 1609.34,
    kx = 111320 * Math.cos((lat * Math.PI) / 180),
    U = 10000 / R,
    XY = p => [Math.round((p.lon - lon) * kx * U), Math.round((lat - p.lat) * 110540 * U)],
    inside = p => Math.abs(p[0]) < 9800 && Math.abs(p[1]) < 9800;
  const api = async q => {
    // Unhurried, and waits as long as Commons asks: this runs in the background while people play.
    let why;
    for (let i = 0; i < 8; i++) {
      if (!wanted()) throw Error('area changed');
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
  for (let i = 0; i < good.length && wanted(); i++)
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
      if (!save(f, b)) continue;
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
};
