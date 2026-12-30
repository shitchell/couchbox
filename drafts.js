// Draft games: made in a few minutes, often while people are playing. One file each, in games/drafts/ or in the folder that DRAFTS names
// (for a hosted server: one that only root can write to, as these are programs). They're on the menu a second or two after the file is there,
// and gone as soon after it isn't. How to make one: docs/NEW-GAME.md. How they're loaded, and what a bad one can't do: loader.js
// Its id always starts with "draft-", so it can never take the place of a real game.
const path = require('path'),
  { busy, gamesIn, open, within } = require('./loader');
const folders = () =>
  [!process.env.NO_DRAFTS && path.join(__dirname, 'games/drafts'), process.env.DRAFTS].filter(Boolean);
const idOf = file => 'draft-' + path.basename(file, '.js').toLowerCase();
// {id: file} of all there are now. Of two with the same name the first counts.
function files() {
  const out = {};
  for (const file of folders().flatMap(gamesIn)) out[idOf(file)] = out[idOf(file)] || file;
  return out;
}
// read(id, file, kit), for test/draft.js: the same as when the server loads it, or an error that says what's wrong.
module.exports = { ...open({ files, kept: 'drafts-left-out.json', draft: true }), files, idOf, within, busy };
