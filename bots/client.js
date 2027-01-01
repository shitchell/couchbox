// One socket into a room, as a phone or as a TV screen, that comes back by itself after a restart or a lost connection.
// c.up says whether it's in the room right now. ready(): when it may go in, asked each time it connects.
// Used by the bots and by test/sim.js.
// options: {url, tv} or {url, code, name, bot} or, for a player that exists, {url, code, me: {token}, bot}, or {url, visit} to only look at what somebody without a room sees
// on: {message(m), which is everything, or: visitor(v), view(m), frame(f), error(text), joined(me), gone(reason)}; m is the server's whole message: v, uid, paused, deadline, now
const WebSocket = require('ws');
const SILENT = 15000, // the server says something at least every 4 seconds
  RETRY = 100, // and twice as long after each failure
  RETRY_MAX = 5000;

const sockets = new Set(); // that aren't closed yet

module.exports = function connect({ url, code, name, me = null, tv, visit, bot, ready = () => true, on = {} }) {
  const c = { name, code, v: null, m: null, f: null, me, up: false, closed: false };
  let ws,
    joined = false,
    quiet,
    failures = 0;
  const hello = () => {
    if (tv) return { t: 'tv', code: c.code, bot };
    // No name when coming back: if the host removed us meanwhile, we stay removed.
    return c.me ? { t: 'join', auto: true, code, token: c.me.token, bot } : { t: 'join', code, name: c.name, bot };
  };
  const call = (what, x) => on[what] && !c.closed && on[what](x);
  function enter() {
    if (visit || c.closed || ws.readyState !== 1) return;
    if (ready()) c.send(hello());
    else setTimeout(enter, 200);
  }
  function open() {
    if (c.closed) return;
    ws = new WebSocket(url.replace(/^http/, 'ws'));
    const mine = ws;
    sockets.add(mine);
    mine.on('close', () => sockets.delete(mine));
    const heard = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => ws.terminate(), SILENT);
    };
    heard();
    ws.on('error', () => {}); // 'close' follows
    ws.on('open', enter);
    ws.on('close', () => {
      clearTimeout(quiet);
      c.up = false;
      if (!c.closed) setTimeout(open, Math.min(RETRY_MAX, RETRY * 2 ** failures++));
    });
    ws.on('message', data => {
      heard();
      const m = JSON.parse(data);
      call('message', m);
      if (m.t === 'f') {
        c.f = m.f;
        call('frame', m.f);
      }
      if (m.t === 'room') c.code = m.code;
      if (m.t === 'err') call('error', m.m);
      if (m.t === 'gone') call('gone', m.m || 'The room doesn’t know us any more');
      if (m.t === 'me') {
        const first = !joined;
        joined = true;
        c.me = m.me;
        if (first) call('joined', m.me);
      }
      if (m.t === 'view' && m.v.join) {
        c.up = !!visit;
        c.v = visit ? m.v : c.v;
        call('visitor', m.v);
      }
      if (m.t === 'view' && !m.v.join) {
        failures = 0;
        c.up = true;
        c.v = m.v;
        c.m = m;
        call('view', m);
      }
    });
  }
  c.send = m => ws.readyState === 1 && ws.send(JSON.stringify(m));
  c.join = as => {
    c.name = as;
    c.send(hello());
  };
  c.close = () => {
    c.closed = true;
    clearTimeout(quiet);
    ws.close();
  };
  open();
  return c;
};
// Calls back once the server has closed them all, so it has read everything we sent, or after so many ms. Whoever ends before that takes what
// was still under way along, such as a goodbye.
module.exports.whenClosed = (fn, most = 5000) => {
  const from = Date.now(),
    t = setInterval(() => {
      if (sockets.size && Date.now() - from < most) return;
      clearInterval(t);
      fn();
    }, 20);
};
