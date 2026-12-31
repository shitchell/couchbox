// A diary of connections, for "why did everything drop out?". Which screens lost theirs, how, and when they were back, and whether this
// device slept, was busy, changed its networks or started again just then. The latest MOST lines are in diary.json in the rooms folder.
// To read it: bash termux.sh diary, or node diary.js ROOMS. There are names in it, but no addresses, room codes or tokens.
const fs = require('fs'),
  os = require('os'),
  path = require('path');
const { writeSafely, isObject } = require('./files'),
  net = require('./net');
const MOST = 250, // lines
  MOST_SCREENS = 40, // in one of them
  TOGETHER = 6000, // ms. Those that went silent within this time did so at once: we only hear from each every 4 seconds
  SETTLED = 20000, // by then we know of all that dropped: a silent one is let go after 16 seconds at most
  EVERY = 500, // how often we look whether time has passed as it should
  LATE = 1000, // later than this isn't normal
  SAME = 15000, // sleeping again so soon is one line
  ALIVE = 5000, // how often the file is touched, to know later when we stopped
  WORKED = 0.5; // busy: it computed for this much of the time. Otherwise it wasn't let
const fileIn = dir => path.join(dir, 'diary.json'), // {lines, ended: {at, code} if it ended by itself}
  stoppedIn = dir => path.join(dir, 'stopped'); // termux.sh leaves this behind when somebody stopped it
exports.EVERY = EVERY; // call look() this often
const KINDS = ['start', 'asleep', 'frozen', 'busy', 'net', 'drop', 'left'];

function read(dir) {
  try {
    const all = JSON.parse(fs.readFileSync(fileIn(dir), 'utf8'));
    return {
      lines: all.lines.filter(e => isObject(e) && KINDS.includes(e.kind) && Number.isFinite(e.at)),
      ended: isObject(all.ended) ? all.ended : null,
    };
  } catch {
    return { lines: [], ended: null }; // none yet, or damaged. Nothing depends on it
  }
}
const modified = file => {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return null;
  }
};
// What a page says about itself in the address of its socket: public/common.js. Anybody can write anything there.
function fromPage(url) {
  const q = new URLSearchParams(String(url).split('?')[1] || ''),
    away = +q.get('away');
  return {
    page: /^[a-z0-9]{1,8}$/.test(q.get('p') || '') ? q.get('p') : null,
    n: Math.floor(+q.get('n')) || 0, // how often it was connected before
    why: ['silent', 'closed'].includes(q.get('why')) ? q.get('why') : 'closed',
    away: away >= 0 && away < 864e5 ? Math.round(away) : 0,
  };
}

// who(ws): {is: 'tv' or 'phone', name}, or null for what isn't somebody's screen. stuck: a game that never returned stopped us last time.
// The clocks: now() goes on while the device sleeps, awake() doesn't, and up() is like now() but nobody can set it, in whole seconds.
exports.open = ({
  dir,
  who,
  stuck = false,
  env = process.env,
  now = Date.now,
  awake = () => performance.now(),
  up = () => os.uptime() * 1000,
  worked = () => (process.cpuUsage().user + process.cpuUsage().system) / 1000,
  networks = os.networkInterfaces,
}) => {
  const { lines, ended } = read(dir),
    here = new Map(), // socket -> {page, on, since, heard, told}
    lost = new Map(), // page -> {one: its entry in a line, n: which time that was, or 0 until it's back}
    began = now();
  let dirty = true,
    touched = 0;
  const add = line => {
    lines.push(line);
    if (lines.length > MOST) lines.splice(0, lines.length - MOST);
    dirty = true;
    return line;
  };

  // ---- why we're here
  function start() {
    for (const e of lines) if (e.kind === 'drop') e.settled = true; // what comes now is another matter
    const before = modified(fileIn(dir)),
      byHand = modified(stoppedIn(dir)) !== null,
      code = ended ? ended.code : +env.ENDED || 0;
    let why = 'unknown';
    if (before === null) why = 'first';
    else if (stuck) why = 'stuck';
    else if (code === 75) why = 'update';
    else if (env.ENDED) why = code > 128 ? 'killed' : 'failed';
    else if (byHand) why = 'hand';
    else if (env.TERMUX) why = 'gone';
    add({ kind: 'start', at: now(), why, off: before === null ? 0 : Math.max(0, now() - (ended ? ended.at : before)) });
    if (env.WAKE_LOCK) lines.at(-1).lock = env.WAKE_LOCK;
    if (byHand)
      try {
        fs.rmSync(stoppedIn(dir));
      } catch {
        // then the next one is taken for stopped by hand too
      }
  }

  // ---- screens
  function on(req, network) {
    const { localAddress: ours, remoteAddress: theirs } = req.socket;
    if (network !== 'lan') return 'the internet';
    if (ours === theirs) return 'this device itself';
    const all = interfaces() || {},
      name = Object.keys(all).find(k => all[k].some(x => x.address === String(ours).replace(/^::ffff:/i, '')));
    return (name && net.kind(name)) || 'the home network';
  }
  // since: when we last heard from it
  function drop(x, one, since, n = 0) {
    let line = lines.findLast(e => e.kind === 'drop' && !e.settled && Math.abs(e.at - since) < TOGETHER);
    if (!line) line = add({ kind: 'drop', at: since, noticed: now(), screens: [] });
    if (line.screens.length < MOST_SCREENS) line.screens.push(one);
    if (x.page) lost.set(x.page, { one, n });
    if (lost.size > 500) lost.delete(lost.keys().next().value);
    dirty = true;
    return one;
  }
  const about = (ws, x, how) => {
    const w = who(ws);
    return w && { ...w, on: x.on, how };
  };
  function came(ws, req) {
    const x = { ...fromPage(req.url), on: on(req, ws.net), since: now(), heard: now() };
    here.set(ws, x);
    if (!x.page || !(x.n > 0)) return;
    const known = lost.get(x.page),
      old = [...here].find(([other, y]) => other !== ws && y.page === x.page && !y.told);
    if (known && (!known.n || known.n === x.n)) {
      // The same number once more: the one before did reach us, but the page never knew
      known.n = x.n;
      known.one.back = x.away;
      dirty = true;
    } else if (old) {
      // It noticed before we did
      const one = about(...old, x.why === 'silent' ? 'deaf' : 'broke');
      old[1].told = true;
      if (one) drop(x, { ...one, back: x.away }, now() - x.away, x.n);
    } else x.owes = now() - x.away; // from before we started. Who it is we hear in a moment
  }
  function heard(ws) {
    const x = here.get(ws);
    if (x) x.heard = now();
  }
  // Call it while who() still knows them. ws.why: why we let it go, if it was us: 'silent', 'limit' or 'slow'.
  function gone(ws, code) {
    const x = here.get(ws);
    here.delete(ws);
    if (!x || x.told) return;
    payUp(ws, x);
    const how = ws.why || (code === 4001 ? 'deaf' : code === 1006 ? 'broke' : 'left'),
      one = about(ws, x, how);
    if (!one) return;
    if (how !== 'left') return void drop(x, one, how === 'broke' ? now() : x.heard);
    add({ kind: 'left', at: now(), ...one });
    if (x.page) lost.set(x.page, { one: lines.at(-1), n: 0 });
  }
  // One that was connected before we started
  function payUp(ws, x) {
    if (!x.owes) return;
    const one = about(ws, x, x.owes < began ? 'restart' : 'broke');
    if (one) drop(x, { ...one, back: x.away }, x.owes, x.n);
    x.owes = 0;
  }

  // ---- this device
  const interfaces = () => {
    try {
      return networks();
    } catch {
      return null; // some phones don't say
    }
  };
  function ours() {
    const all = interfaces();
    if (!all) return null;
    const out = {};
    for (const [name, list] of Object.entries(all)) {
      const ip = (list || []).find(a => a.family === 'IPv4' || a.family === 4);
      if (ip && net.kind(name)) out[net.kind(name)] = ip.address;
    }
    return out;
  }
  const clocks = () => ({ now: now(), awake: awake(), up: up(), worked: worked() });
  let last = clocks(),
    nets = ours(),
    looks = 0;
  function late(kind, from, ms) {
    const before = lines.at(-1);
    if (before && before.kind === kind && from - before.until < SAME) {
      before.ms += ms;
      before.times++;
      before.until = now();
      dirty = true;
    } else add({ kind, at: from, until: now(), ms, times: 1 });
  }
  function look() {
    const c = clocks(),
      passed = c.now - last.now,
      ran = c.awake - last.awake,
      slept = passed - ran;
    // Setting the clock looks like sleep, but not to up(), which can be a second off
    if (slept > LATE && c.up - last.up - ran > Math.max(0, slept - 1500)) late('asleep', last.now, slept);
    if (ran - EVERY > LATE) late(c.worked - last.worked > ran * WORKED ? 'busy' : 'frozen', c.now - ran, ran - EVERY);
    last = c;
    if (++looks % 4 === 0) {
      const is = ours();
      if (is && nets)
        for (const k of new Set([...Object.keys(is), ...Object.keys(nets)]))
          if (is[k] !== nets[k])
            add({ kind: 'net', at: c.now, what: k, how: !is[k] ? 'off' : !nets[k] ? 'on' : 'new' });
      nets = is || nets;
      save();
    }
    for (const [ws, x] of here) if (x.owes && c.now - x.since > 3000) payUp(ws, x);
    for (const e of lines)
      if (e.kind === 'drop' && !e.settled && c.now - e.noticed > SETTLED) {
        e.settled = true;
        e.all = ![...here].some(([ws, x]) => x.since < e.at && who(ws)); // was anybody spared?
        dirty = true;
      }
  }
  function save() {
    if (dirty) {
      if (writeSafely(fileIn(dir), JSON.stringify({ lines }))) dirty = false;
      touched = now();
    } else if (now() - touched > ALIVE) {
      touched = now();
      fs.utimes(fileIn(dir), new Date(), new Date(), () => {});
    }
  }
  start();
  save();
  return {
    came,
    heard,
    gone,
    look,
    lines,
    // It ends by itself
    end: code => writeSafely(fileIn(dir), JSON.stringify({ lines, ended: { at: now(), code } })),
  };
};

// ---- in plain words
const HOW = {
  silent: 'no answer any more',
  deaf: 'heard nothing from us any more',
  broke: 'the connection broke off',
  restart: 'as Couchbox stopped',
  limit: 'sent too much, so we let it go',
  slow: 'too slow to take what we sent',
};
const secs = ms => {
  const s = ms / 1000;
  if (s < 9.95) return s.toFixed(1) + ' s';
  if (s < 120) return Math.round(s) + ' s';
  return s < 7200 ? Math.round(s / 60) + ' min' : Math.round(s / 3600) + ' h';
};
const times = n => n + (n === 1 ? ' time' : ' times');
const safe = text => String(text).replace(/\p{C}/gu, '');
const two = n => String(n).padStart(2, '0');
const time = at => {
  const d = new Date(at);
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':');
};
const day = at => new Date(at).toDateString().slice(0, 10);
const name = s => (s.is === 'tv' ? 'TV' : s.name ? safe(s.name) + '’s phone' : 'a phone') + ' on ' + safe(s.on);

// us: 'this phone' or 'this computer'
exports.tell = (lines, { us = 'this phone', hours = 24, now = Date.now(), most = 60 } = {}) => {
  const all = lines.filter(e => now - e.at < hours * 36e5).sort((a, b) => a.at - b.at),
    of = kind => all.filter(e => e.kind === kind),
    Us = us[0].toUpperCase() + us.slice(1);
  const SLEPT = { asleep: 'slept', frozen: 'didn’t let Couchbox run', busy: 'was too busy to answer' },
    STARTED = {
      first: 'for the first time',
      update: 'by itself, for an update',
      stuck: 'after a game had got stuck',
      killed: `after ${us} had stopped it, or it had crashed`,
      failed: 'after a mistake in it',
      hand: 'after somebody had stopped it',
      gone: 'without anybody having stopped it: Android may have closed Termux',
      unknown: '',
    };
  const net = e =>
    `${Us}’s ${e.what === 'cable' ? 'network cable' : e.what} ` +
    { off: 'went off', on: 'came on', new: 'got another address' }[e.how];
  // What happened here just before those dropped, or while they did
  const because = d => {
    const near = (from, to = from) => from < Math.max(d.at, d.noticed || 0) + 1000 && to > d.at - 10000;
    if (d.screens.some(s => s.how === 'restart')) return 'as Couchbox started again';
    for (const kind of ['asleep', 'frozen', 'busy']) {
      const e = of(kind).find(e => near(e.at, e.until));
      if (e) return `while ${us} ${SLEPT[kind]}`;
    }
    const e = of('net').find(e => near(e.at));
    return e ? `when ${us}’s networks changed` : '';
  };
  const drops = of('drop').filter(d => Array.isArray(d.screens) && d.screens.length),
    many = drops.filter(d => d.screens.length > 1),
    single = drops.filter(d => d.screens.length === 1),
    out = [];
  const tally = list => {
    const n = new Map();
    for (const x of list) n.set(x, (n.get(x) || 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  out.push(`Couchbox’s diary of connections, ${day(now)} ${time(now)}, the last ${hours} hours`, '', 'IN SHORT');
  if (!drops.length) out.push('- No screen lost its connection.');
  if (many.length)
    out.push(
      `- Several screens dropped at once: ${times(many.length)}, ${many.filter(d => d.all).length} of them every screen. Why: ` +
        tally(many.map(because))
          .map(([why, n]) => `${times(n)} ${why || `for nothing that ${us} noticed`}`)
          .join(', ') +
        '.'
    );
  if (many.some(d => !because(d) && new Set(d.screens.map(s => s.on)).size > 1))
    out.push(`  Some were on different networks. That speaks for the radio of ${us}, which those share.`);
  if (single.length)
    out.push(
      `- Just one screen dropped: ${times(single.length)}. Which: ` +
        tally(single.map(d => name(d.screens[0])))
          .map(([who, n]) => `${who} ${times(n)}`)
          .join(', ') +
        '.'
    );
  const back = drops
    .flatMap(d => d.screens.map(s => s.back))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (back.length)
    out.push(`- Until they were back: ${secs(back[back.length >> 1])} usually, ${secs(back.at(-1))} at the longest.`);
  for (const kind of ['asleep', 'frozen', 'busy']) {
    const e = of(kind);
    if (e.length)
      out.push(
        `- ${Us} ${SLEPT[kind]} ${times(e.reduce((n, x) => n + x.times, 0))}, ${secs(e.reduce((n, x) => n + x.ms, 0))} in all.`
      );
  }
  if (!['asleep', 'frozen', 'busy'].some(k => of(k).length)) out.push(`- ${Us} never slept, and was never too busy.`);
  if (of('net').length) out.push(`- Its networks changed ${times(of('net').length)}.`);
  const starts = of('start').filter(e => e.why !== 'first');
  if (starts.length)
    out.push(
      `- Couchbox started again ${times(starts.length)}: ` +
        tally(starts.map(e => STARTED[e.why] || 'for a reason it doesn’t know'))
          .map(([why, n]) => `${times(n)} ${why}`)
          .join(', ') +
        '.'
    );
  const { lock } = lines.findLast(e => e.kind === 'start') || {};
  if (lock)
    out.push(
      lock === 'yes'
        ? '- It asked Android to keep the processor and the wifi awake (the wake lock).'
        : '- Android was NOT asked to keep it awake: the wake lock didn’t work.'
    );
  if (lock === 'yes' && (of('asleep').length || of('frozen').length))
    out.push('  It stopped Couchbox all the same. In Android’s settings, set Termux’s battery use to Unrestricted.');
  out.push('', 'ONE BY ONE');
  if (all.length > most) out.push(`(the latest ${most} of ${all.length})`);
  let today = '';
  for (const e of all.slice(-most)) {
    if (day(e.at) !== today) out.push((today = day(e.at)));
    const say = text => out.push(time(e.at) + '  ' + text);
    if (e.kind === 'start')
      say(`Couchbox started ${STARTED[e.why] || ''}`.trim() + (e.off ? `. It was off for ${secs(e.off)}` : ''));
    else if (e.kind === 'net') say(net(e));
    else if (e.kind === 'left')
      say(`${name(e)}: page closed or loaded again` + (Number.isFinite(e.back) ? `, back after ${secs(e.back)}` : ''));
    else if (e.kind === 'drop') {
      const why = because(e),
        one = s =>
          `${name(s)} (${HOW[s.how] || 'gone'}, ${Number.isFinite(s.back) ? 'back after ' + secs(s.back) : 'not back since'})`;
      if (e.screens)
        say(
          (e.screens.length > 1 ? (e.all ? 'ALL SCREENS' : e.screens.length + ' SCREENS') + ' AT ONCE' : 'Dropped') +
            (why ? ', ' + why : '') +
            ': ' +
            e.screens.map(one).join('; ')
        );
    } else say(`${Us} ${SLEPT[e.kind]} for ${secs(e.ms)}` + (e.times > 1 ? `, in ${e.times} parts` : ''));
  }
  return out.join('\n');
};

if (require.main === module) {
  const dir = process.argv[2] || path.join(__dirname, 'rooms');
  if (modified(fileIn(dir)) === null)
    console.log('There’s no diary yet. It begins when this version of Couchbox is started.');
  else console.log(exports.tell(read(dir).lines, { us: process.env.TERMUX ? 'this phone' : 'this computer' }));
}
