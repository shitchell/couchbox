// The bots that hosts add on their phones, for all rooms together: a separate program, started by keeper.js when there are any.
// It's told which bots should be there, and makes that so. They play over sockets, like phones and like the command line's bots.
// Usage, by keeper.js only: crew.js <server address>
const fs = require('fs'),
  os = require('os'),
  startBots = require('./bots');
const url = process.argv[2],
  rooms = new Map(); // code -> {group, bots: Map of player id -> bot}

// The game goes first when the processor is busy or memory runs out.
try {
  os.setPriority(10);
  fs.writeFileSync('/proc/self/oom_score_adj', '900');
} catch {
  // not on this system
}

// list: [{code, bots: [{id, token, name, skill}]}]
function arrange(list) {
  for (const [code, { group }] of rooms) if (!list.some(r => r.code === code)) group.stop('', true);
  for (const { code, bots } of list) {
    if (!rooms.has(code)) {
      const group = startBots({
        url,
        code,
        n: 0,
        speed: +process.env.SPEED || 1,
        jumpIn: true, // the server only lets them into games that are practice already
        idle: 0, // the server sends them home
        problem: e => process.send({ problem: e.stack }),
        done: () => rooms.delete(code),
      });
      rooms.set(code, { group, bots: new Map() });
    }
    const room = rooms.get(code);
    for (const [id, p] of room.bots)
      if (!bots.some(b => b.id === id)) {
        p.stop();
        room.group.players.delete(p);
        room.bots.delete(id);
      }
    for (const { id, token, name, skill } of bots)
      if (!room.bots.has(id)) room.bots.set(id, room.group.add({ name, me: { id, token, name }, skill }));
  }
}
process.on('message', arrange);
process.on('disconnect', () => process.exit()); // the server is gone
setInterval(() => process.send({ alive: true }), 1000); // or keeper.js thinks we're stuck
