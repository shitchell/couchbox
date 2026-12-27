// The bots in the room, for the host's settings. Adding and removing them is in room.js, and how they play in bots/.
const { who } = require('./lib'),
  { ROOM } = require('./settings'),
  say = require('./say');
const SKILLS = ROOM.find(x => x.id === 'botSkill').options;
// What one is up to.
function doing(c, p) {
  if (!c.connected(p)) return say('On its way…');
  if (c.S.screen === 'game' && !c.g.ids.includes(p.id) && !c.practice) return say('Waiting for the next game');
  return p.run ? SKILLS[p.run] : say('Started on a computer');
}
exports.show = c => ({
  list: c.all.filter(p => p.bot && !p.out).map(p => ({ id: p.id, ...who(p), note: doing(c, p) })),
  news: c.S.botNews || null, // why some have left
});
