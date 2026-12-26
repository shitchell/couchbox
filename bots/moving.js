// Shared by the brains for the moving games.
// The game's own clock in seconds: tests run it faster.
exports.clock = b => (Date.now() * b.speed) / 1000;
exports.gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.random() * 6.283);
// From easy's value at skill 0.25 to hard's at 0.95.
exports.between = (b, easy, hard) => easy + ((b.skill - 0.25) / 0.7) * (hard - easy);

// Somebody may have flipped our controls. Phones only hear that in a passing message, so we find out like a person who
// missed it: by going the wrong way for a while. wrong: seconds of moving opposite to what we meant (negative: as we meant).
exports.feel = (b, wrong) => {
  const m = b.mem;
  m.doubt = Math.max(0, (m.doubt || 0) + wrong);
  if (m.doubt < exports.between(b, 2, 0.5)) return;
  m.doubt = 0;
  m.flipped = !m.flipped;
};
exports.sign = b => (b.mem.flipped ? -1 : 1);

// A stand-in for the c that room.js gives a game, so a brain can imagine what happens next with the game's own rules.
exports.imagine = (ids, g) => {
  const players = ids.map(id => ({ id, score: 0 })),
    byId = id => players.find(p => p.id === id);
  return { g: { ids, gain: {}, ...g }, players, here: players, byId, now: 0, speed: 1, isOn: () => true };
};
