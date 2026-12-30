// All the games, for tests that can also be run on a draft: DRAFT is its file then (see draft.js, which sets it).
const { games } = require('../games'),
  drafts = require('../drafts');
if (process.env.DRAFT) {
  const id = drafts.idOf(process.env.DRAFT);
  games[id] = drafts.read(id, process.env.DRAFT, require('../games').kit);
}
exports.games = games;
