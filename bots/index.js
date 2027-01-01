// Play against bots: node bots CODE [server address]
const { parseArgs } = require('util'),
  startBots = require('./bots'),
  connect = require('./client'),
  Claude = require('./claude');
const HELP = `Usage: node bots CODE [server address] [options]

Joins a room as a few extra phones. You stay the host. Ctrl-C makes them leave.
CODE is on the TV. Without it nothing is joined, only listed.

  --n 3             how many bots, up to ${require('./names').NAMES.length}
  --skill normal    ${Object.keys(startBots.SKILLS).join(', ')}, or random
  --claude haiku    let Claude (haiku, sonnet...) write, draw and vote in the word games, using your own claude login
  --max-calls 200   stop asking Claude after this many
  --jump-in         join a game that's already going, even with several people in it (it may then not count for them)
  --idle 10         leave after this many minutes with nobody else there
Without an address it looks on this machine, on port 8080 and 80 (or PORT). Another one: http://192.168.1.5:8080`;

function quit(text) {
  console.error(text);
  process.exit(1);
}
function read() {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        n: { type: 'string', default: '3' },
        skill: { type: 'string', default: 'normal' },
        claude: { type: 'string' },
        'max-calls': { type: 'string', default: '200' },
        idle: { type: 'string', default: '10' },
        'jump-in': { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h' },
      },
    });
    if (values.help) {
      console.log(HELP);
      process.exit(0);
    }
    const isCode = x => /^[a-z]{4}$/i.test(x),
      code = positionals.find(isCode),
      address = positionals.find(x => !isCode(x)),
      here = (process.env.PORT ? [process.env.PORT] : [8080, 80]).map(port => 'http://127.0.0.1:' + port),
      count = (key, min) => (+values[key] >= min ? +values[key] : quit(`--${key} should be a number from ${min}`));
    if (values.skill !== 'random' && !Object.hasOwn(startBots.SKILLS, values.skill)) quit('No such skill\n\n' + HELP);
    return {
      code: code && code.toUpperCase(),
      urls: address ? [/^(http|ws)s?:/.test(address) ? address : 'http://' + address] : here,
      n: Math.floor(count('n', 1)),
      skill: values.skill,
      model: values.claude,
      max: count('max-calls', 1),
      idle: count('idle', 0.1),
      jumpIn: values['jump-in'],
      speed: +process.env.SPEED || 1, // only for a test server running with the same SPEED
    };
  } catch (e) {
    return quit(e.message + '\n\n' + HELP);
  }
}
// Rooms with a TV on, as the server offers them to phones on the same network, or null if there's no answer.
const nearby = url =>
  new Promise(resolve => {
    const c = connect({ url, visit: true, on: { visitor: v => end(v.near) } }),
      timer = setTimeout(() => end(null), 3000);
    const end = near => {
      clearTimeout(timer);
      c.close();
      resolve(near);
    };
  });
// The first one in a room is its host, and that should be a person.
const somebody = ({ url, code }) =>
  new Promise(resolve => {
    const look = v => {
      const room = v.near.find(r => r.code === code);
      if (room && room.players) {
        c.close();
        resolve();
      } else if (!told) {
        told = true;
        console.log(`Waiting for somebody to join ${code} first`);
      }
    };
    let told = false;
    const c = connect({ url, visit: true, on: { visitor: look } });
  });
// Never joins a room it wasn't given the code of: the only one around may well be a real game.
async function findRoom({ code, urls }) {
  const found = (await Promise.all(urls.map(async url => ({ url, near: await nearby(url) })))).filter(s => s.near),
    rooms = found.flatMap(({ url, near }) => near.map(r => ({ url, code: r.code })));
  if (!code) quit([HELP, '', 'Rooms with a TV on:', ...rooms.map(r => `  ${r.code} at ${r.url}`)].join('\n'));
  if (!found.length) quit('No Couchbox answered at ' + urls.join(' or '));
  const shown = rooms.find(r => r.code === code);
  if (shown) await somebody(shown);
  // If no TV shows that room, the first server says whether the code is right.
  return shown || { url: found[0].url, code };
}

async function main() {
  const o = read();
  Object.assign(o, await findRoom(o));
  const claude = o.model && Claude.open({ model: o.model, max: o.max, log: console.log });
  if (claude) process.on('exit', claude.close); // whatever happens, leave nothing behind
  const bots = startBots({
    ...o,
    claude,
    log: console.log,
    done(why) {
      if (why) console.log('Stopped: ' + why);
      if (claude) {
        console.log(claude.summary());
        claude.close();
      }
      connect.whenClosed(() => process.exit(0)); // or everybody waits for bots that are gone
    },
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => bots.stop());
  console.log(`Joining ${o.code} at ${o.url}. Ctrl-C to stop.`);
}
main();
