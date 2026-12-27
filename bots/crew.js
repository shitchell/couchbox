// The bots that hosts add on their phones, for all rooms together: a separate program, started by keeper.js when there are any.
// It's told which bots should be there, and makes that so. They play over sockets, like phones and like the command line's bots.
// Usage, by keeper.js only: crew.js <server address>
const fs = require('fs'),
  os = require('os'),
  startBots = require('./bots');
const url = process.argv[2],
  rooms = new Map(), // code -> {group, bots: Map of player id -> {bot, again}}
  AGAIN = 1000, // how often to look for bots that left while they should be there
  WAIT = 1500; // and how long after that they come back: the server may have sent one away, and be about to tell us
let wanted = []; // the latest list
const left = new Map(); // player id -> {why, at}: their bot isn't there any more

// The game goes first when the processor is busy or memory runs out.
try {
  os.setPriority(10);
  fs.writeFileSync('/proc/self/oom_score_adj', '900');
} catch {
  // not on this system
}

// list: [{code, bots: [{id, token, name, skill, again}]}]. again: goes up when the server has waited too long for one, and wants a fresh one.
function arrange(list) {
  wanted = list;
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
        lost: (p, why) => left.set(p.id, { why, at: Date.now() }),
        done: () => rooms.get(code)?.group === group && rooms.delete(code),
      });
      rooms.set(code, { group, bots: new Map() });
    }
    const room = rooms.get(code);
    for (const [id, { bot, again }] of room.bots)
      if (!bots.some(b => b.id === id && b.again === again) || !room.group.players.has(bot)) {
        bot.stop();
        room.group.players.delete(bot);
        room.bots.delete(id);
      }
    for (const { id, token, name, skill, again } of bots) {
      const gone = left.get(id);
      if (room.bots.has(id) || (gone && Date.now() - gone.at < WAIT)) continue;
      const bot = room.group.add({ name, me: { id, token, name }, skill });
      bot.id = id;
      room.bots.set(id, { bot, again });
      if (gone) process.send({ left: { code, why: gone.why } });
      left.delete(id);
    }
  }
  for (const id of left.keys()) if (!list.some(r => r.bots.some(b => b.id === id))) left.delete(id); // on purpose
}
process.on('message', arrange);
// A bot that still has a seat belongs in it, whatever made it leave. The list only comes when it changes, so we have to look ourselves.
setInterval(() => arrange(wanted), AGAIN);
process.on('disconnect', () => process.exit()); // the server is gone
setInterval(() => process.send({ alive: true }), 1000); // or keeper.js thinks we're stuck
