// The maps that the server keeps on disk (geo/index.js), for bots on the same machine: what a local knows by heart, a bot has to look up.
const fs = require('fs'),
  path = require('path');
// As in geo/index.js. Requiring that would clear out old map files under a running server.
const DIR = process.env.GEO_DIR || path.join(__dirname, '../geo-cache');
// {streets, pois, photos}, or null: the server is elsewhere, or keeps its maps in another folder. id: as in a view's map
module.exports = id => {
  if (!/^\w+$/.test(id)) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, 'area-' + id + '.json'), 'utf8'));
  } catch {
    return null;
  }
};
