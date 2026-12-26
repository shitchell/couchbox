// Fills GEO_DIR with real data for a neutral test town, so the other tests run offline.
process.env.GEO_DIR = process.env.GEO_DIR || require('./helpers').MAP_DIR;
const maps = require('../geo'),
  g = maps.open({ key: maps.latest() });
(async () => {
  const t = Date.now();
  if (!g.fresh()) await g.search(process.argv[2] || 'Athens, GA', +process.argv[3] || 4);
  console.log(g.state, g.msg, (Date.now() - t) / 1000 + 's');
  if (g.state !== 'ready') process.exit(1);
  for (let i = 0; i < 240 && !g.data.photosDone; i++) await new Promise(r => setTimeout(r, 1000));
  const d = g.data,
    f = require('fs').readdirSync(maps.dir);
  console.log(
    d.name + (d.metric ? ' (km)' : ' (miles)'),
    d.streets.length,
    'streets;',
    d.pois.length,
    'places,',
    d.pois.filter(x => x.big).length,
    'big;',
    d.photos.length,
    'photos; map',
    Math.round(require('fs').statSync(maps.dir + '/map-' + d.id + '.json').size / 1024) + 'KB'
  );
  console.log(
    'photos:',
    d.photos.map(x => x.title.slice(0, 55) + ' <' + x.tags + (x.inside ? ', inside' : '') + '>').join('\n  ')
  );
  console.log(
    'places:',
    d.pois
      .filter(x => x.big)
      .slice(0, 25)
      .map(x => x.name)
      .join(', ')
  );
  process.exit(0);
})();
