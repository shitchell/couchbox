// A field on the TV that everybody moves on with their joystick, and things that move by themselves. public/tv-field.js draws it, so a
// game that uses this needs no drawing of its own. Together with rounds.js: { ...rounds({ ..., tv: field.tv, phone: field.phone }), ...field.parts }
// with field.begin(c) in begin. The field is 1600 wide and 900 high, and x, y is the middle of somebody or something.
//
// const field = arena({
//   speed      how fast people go, a second (550). Not much faster: people see it a quarter of a second late when the server is far away
//   r          how big they are: from the middle to the edge (50)
//   ways       'x': only left and right, 'y': only up and down
//   slip       seconds until they go where they push (0). 0.5 is like ice
//   solid      true: people can't walk through each other
//   walls      at the edge people 'stop', or 'wrap': they come out on the other side
//   back       what's under it: grass, water, night, sand, snow, ice, floor, road, sky, lava, or a color
//   body       a picture to be, such as 'basket', instead of a ball
//   names      how wide a name may be, where people are always close together: a longer one gets smaller, and then it's cut
//   hint       the words on the joystick
//   feel       of the joystick, if it should be another: { travel: 44, follow: true }. See stickForm in public/play-controls.js
//   button     beside the joystick, for the other thumb: { label: say('Throw'), wait: 1, press(c, b) {} }. wait: seconds until it works
//              again (1). press: what it does. b.look is which way they pushed last, { x, y } and 1 long
//   kinds      what else there is: { apple: { r: 30, picture: 'apple', good: true } }
//                r (30), and how it looks: picture (a name from public/pictures*.js, or a player's icon such as 'pizza'), svg (your own:
//                what goes in a 100 x 100 svg), word (a letter, a number), or shape: 'ball', 'box', 'star', 'ring', 'cloud'; color
//                good, bad: for bots, which go for the one and avoid the other
//                walls: at the edge it's 'gone' (once out of sight), or it can 'bounce', 'stop' or 'wrap'
//                falls: how hard it's pulled down, a second. secs: gone after so long. solid: people can't walk through it
//                under: true draws it below everything else, such as a place to stand on
//   place(c, p, i, n)   where somebody starts, number i of n: { x, y }. They're spread out by themselves
//   step(c, dt)         the game: 60 times a second, after everything has moved. dt: seconds since the last time
// });
//
// People are field.people(c): { id, x, y, vx, vy } and what a game may set: speed (theirs), size (1 is normal), ring (true, or a color,
// around them), faint, holds (a kind they carry), tag (a number under their name). Things are field.things(c, kind): { kind, x, y, vx,
// vy } and size, faint, word (its own letter or number), or anything a game wants to remember. g.t is the seconds since the round began.
// The rest is at the bottom: what can be done with them. The state is all in c.g, and plain.
const { award, looks, press, pressed, stick, who } = require('./lib'),
  say = require('./say');
const W = 1600,
  H = 900,
  STEP = 1 / 60,
  MOST = 70, // things at once: what an old TV can draw. The oldest makes room
  LONGEST = 3, // seconds that anybody has to sit out
  SAFE = 2, // and this long after that nothing bad touches them
  OUT = 160; // this far outside something is out of sight
const NEAR = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  clamp = (v, min, max) => Math.max(min, Math.min(max, v)),
  round = v => Math.round(v);

module.exports = ({
  speed = 550,
  r = 50,
  ways,
  slip = 0,
  solid = false,
  walls = 'stop',
  back = 'grass',
  body,
  names: nameRoom,
  hint,
  feel = {},
  button,
  kinds = {},
  place,
  step = () => {},
}) => {
  const names = Object.keys(kinds),
    again = button && (button.wait == null ? 1 : button.wait), // seconds
    kindOf = o => {
      const k = kinds[o.kind];
      if (!k) throw Error('no such kind: ' + o.kind + '. There are: ' + names.join(', '));
      return k;
    },
    radius = a => (a.kind ? kindOf(a).r || 30 : r) * (a.size || 1),
    people = c => Object.values(c.g.b || {}),
    things = (c, kind) => (c.g.o || []).filter(o => !o.gone && (!kind || o.kind === kind)),
    // Everybody in a ring around the middle, or in a row.
    spot = (i, n) => {
      const a = (i / n) * 2 * Math.PI;
      if (ways === 'x') return { x: (W * (i + 1)) / (n + 1), y: H - r - 40 };
      if (ways === 'y') return { x: r + 60, y: (H * (i + 1)) / (n + 1) };
      return { x: W / 2 + Math.cos(a) * 520, y: H / 2 + Math.sin(a) * 300 };
    },
    person = (c, p, i, n, at) => {
      const b = { id: p.id, vx: 0, vy: 0, ix: 0, iy: 0, ...spot(i, n), ...at, ...(place && place(c, p, i, n)) },
        far = Math.hypot(W / 2 - b.x, H / 2 - b.y);
      b.look = far ? { x: (W / 2 - b.x) / far, y: (H / 2 - b.y) / far } : { x: 1, y: 0 }; // to the middle, until they push
      return (c.g.b[p.id] = b);
    },
    under = (a, b) => !!kindOf(b).under - !!kindOf(a).under,
    fx = (c, ...e) => {
      if (c.g.happened.length < 40) c.g.happened.push(e);
    };

  // ---- moving
  function edges(a, how, far) {
    const { x, y } = a;
    if (how === 'wrap') {
      a.x = x < -far ? W + far : x > W + far ? -far : x;
      a.y = y < -far ? H + far : y > H + far ? -far : y;
    } else if (how === 'gone') {
      if (x < -OUT || y < -OUT || x > W + OUT || y > H + OUT) a.gone = true;
    } else {
      a.x = clamp(x, far, W - far);
      a.y = clamp(y, far, H - far);
      if (how !== 'bounce') return;
      if (a.x !== x) a.vx = Math.abs(a.vx) * (x < far ? 1 : -1);
      if (a.y !== y) a.vy = Math.abs(a.vy) * (y < far ? 1 : -1);
    }
  }
  // Pushes b out of a, or both apart.
  function part(a, b, both) {
    const far = NEAR(a, b),
      by = radius(a) + radius(b) - far;
    if (by <= 0) return;
    const x = far ? (b.x - a.x) / far : 1,
      y = far ? (b.y - a.y) / far : 0,
      k = both ? 0.5 : 1;
    b.x += x * by * k;
    b.y += y * by * k;
    if (!both) return;
    a.x -= x * by * k;
    a.y -= y * by * k;
  }
  function move(c, dt) {
    const g = c.g,
      list = people(c);
    for (const b of list) {
      const can = b.stuck > g.t ? 0 : b.speed || speed,
        k = slip ? 1 - Math.exp(-dt / slip) : 1;
      b.vx += ((ways === 'y' ? 0 : b.ix * can) - b.vx) * k;
      b.vy += ((ways === 'x' ? 0 : b.iy * can) - b.vy) * k;
      if (b.kick) {
        const fade = Math.exp(-5 * dt);
        b.x += b.kick[0] * dt;
        b.y += b.kick[1] * dt;
        b.kick = Math.hypot(...b.kick) < 20 ? null : b.kick.map(v => v * fade);
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    if (solid) list.forEach((a, i) => list.slice(i + 1).forEach(b => part(a, b, true)));
    for (const o of g.o) {
      const kind = kindOf(o);
      o.vy += (kind.falls || 0) * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      edges(o, kind.walls || 'gone', radius(o));
      if (kind.secs && g.t - o.born > kind.secs) o.gone = true;
      if (kind.solid && !o.gone) for (const b of list) part(o, b);
    }
    for (const b of list) edges(b, walls, radius(b));
  }

  const field = {
    // Everybody in place, and nothing else there: for the start of a round.
    begin(c) {
      Object.assign(c.g, { back: null, left: null, t: 0, b: {}, o: [], happened: [], due: {}, made: 0 });
      c.here.forEach((p, i) => person(c, p, i, c.here.length));
    },
    tv: c => ({
      arena: true,
      count: c.g.phase === 'ready',
      field: { w: W, h: H, r, back, body, kinds, ...(nameRoom && { names: nameRoom }) },
      who: c.players.map(p => ({ id: p.id, ...who(p) })),
    }),
    phone: (c, p) => ({
      stick: {
        color: p.color,
        travel: 44,
        ...feel,
        tall: true, // for small hands
        ...(button && { button: { label: button.label } }),
        hint: hint || (ways === 'x' ? say('Slide left and right') : say('Push to run')),
      },
      ...(button && c.g.b && c.g.b[p.id] && { press: pressed(c.g.b[p.id], again, c.g.phase !== 'play') }),
    }),
    // What a game with a field also needs, besides what rounds() gives it.
    parts: {
      action() {},
      // Somebody new lands where nobody is.
      join(c, p) {
        if (c.g.b) person(c, p, 0, 1, ways ? {} : field.somewhere(c));
      },
      leave(c, p) {
        if (c.g.b) delete c.g.b[p.id];
      },
      input(c, p, m) {
        const b = c.g.b && c.g.b[p.id];
        if (!b || m.tap) return;
        if (m.d) {
          if (button && c.g.phase === 'play' && !(b.stuck > c.g.t) && press(b, c.g.t, again)) button.press(c, b);
          return;
        }
        const v = stick(m);
        b.ix = v.x;
        b.iy = v.y;
        looks(b, { x: ways === 'y' ? 0 : v.x, y: ways === 'x' ? 0 : v.y });
      },
      frame(c, secs) {
        const g = c.g;
        if (!g.b || (g.phase !== 'ready' && g.phase !== 'play')) return null;
        if (g.phase === 'play')
          for (let left = secs; left > 0.0005; left -= STEP) {
            const dt = Math.min(left, STEP);
            g.t += dt;
            move(c, dt);
            step(c, dt);
            g.o = g.o.filter(o => !o.gone);
          }
        const e = g.happened;
        g.happened = [];
        return {
          b: people(c).map(b => [
            b.id,
            round(b.x),
            round(b.y),
            b.ring || 0,
            b.faint || b.stuck > g.t || b.safe > g.t ? 1 : 0,
            round((b.size || 1) * 100),
            names.indexOf(b.holds),
            b.tag == null ? '' : b.tag,
          ]),
          o: g.o
            .slice()
            .sort(under)
            .map(o => [
              o.id,
              round(o.x),
              round(o.y),
              names.indexOf(o.kind),
              o.vx < 0 ? 1 : 0, // it looks the other way
              round((o.size || 1) * 100),
              o.faint ? 1 : 0,
              ...(o.word == null ? [] : [String(o.word)]),
            ]),
          ...(g.back && { back: g.back }),
          ...(g.left && { left: g.left }),
          ...(e.length && { e }),
        };
      },
    },

    people,
    things,
    // ---- more things
    // add(c, 'apple', { x: 100, y: 200, vx: 50 }). Without a place it's somewhere free. Returns it.
    add(c, kind, more) {
      const o = { id: c.g.made++, kind, vx: 0, vy: 0, born: c.g.t, ...more };
      if (!Number.isFinite(o.x) || !Number.isFinite(o.y)) Object.assign(o, field.somewhere(c), more);
      kindOf(o);
      c.g.o.push(o);
      if (c.g.o.length > MOST) c.g.o.shift();
      return o;
    },
    // From above the top, down. fall (300) is how fast.
    drop: (c, kind, fall = 300, more) =>
      field.add(c, kind, { x: 80 + Math.random() * (W - 160), y: -60, vy: fall, ...more }),
    // From one side to the other. fast (300)
    cross(c, kind, fast = 300, more) {
      const way = Math.random() < 0.5 ? 1 : -1;
      return field.add(c, kind, {
        x: way > 0 ? -80 : W + 80,
        y: 80 + Math.random() * (H - 160),
        vx: way * fast,
        ...more,
      });
    },
    // Is it time again? True every so many seconds, a bit irregular, and at once the first time. name: any word, one for each use.
    every(c, name, secs) {
      const { due, t } = c.g;
      if (t < (due[name] || 0)) return false;
      due[name] = t + secs * (0.7 + Math.random() * 0.6);
      return true;
    },
    // A place where nobody is closer than away, if there is one: { x, y }
    somewhere(c, away = 260) {
      let best = null;
      for (let i = 0; i < 12; i++) {
        const at = { x: 90 + Math.random() * (W - 180), y: 90 + Math.random() * (H - 180) };
        at.free = Math.min(away, ...people(c).map(b => NEAR(b, at)));
        if (!best || at.free > best.free) best = at;
      }
      return { x: best.x, y: best.y };
    },

    // ---- who is where
    far: NEAR,
    // The closest of a list, or undefined. Leaves out a itself.
    nearest: (list, a) => list.filter(x => x !== a).sort((x, y) => NEAR(x, a) - NEAR(y, a))[0],
    // Do these two touch? extra: from how much further away already
    touch: (a, b, extra = 0) => a !== b && NEAR(a, b) < radius(a) + radius(b) + extra,
    // Everybody who touches this person or thing, closest first. Not who's stuck, nor who just was, if it's something bad.
    touching: (c, a, extra = 0) =>
      people(c)
        .filter(b => !(b.stuck > c.g.t) && !(a.kind && kindOf(a).bad && b.safe > c.g.t) && field.touch(a, b, extra))
        .sort((x, y) => NEAR(x, a) - NEAR(y, a)),
    // Everybody whose middle is on it: for a place to stand on
    on: (c, o) => people(c).filter(b => NEAR(b, o) < radius(o)),
    // Everything of a kind that somebody touches: it's gone, and fn(person, thing) says what that does. Easy to get: from a bit further.
    collect(c, kind, fn) {
      for (const o of things(c, kind)) {
        const [b] = field.touching(c, o, 12);
        if (!b) continue;
        o.gone = true;
        fn(b, o);
      }
    },

    // ---- making things move. Call these in every step.
    chase: (o, to, fast = 200) => to && field.head(o, to.x - o.x, to.y - o.y, fast),
    flee: (o, from, fast = 200) => from && field.head(o, o.x - from.x, o.y - from.y, fast),
    head(o, x, y, fast) {
      const far = Math.hypot(x, y) || 1;
      o.vx = (x / far) * fast;
      o.vy = (y / far) * fast;
    },
    // Another way now and then
    wander(c, o, fast = 150) {
      if (c.g.t < (o.turns || 0)) return;
      o.turns = c.g.t + 0.6 + Math.random() * 1.6;
      const a = Math.random() * 6.283;
      field.head(o, Math.cos(a), Math.sin(a), fast);
    },
    // Bounces a thing off somebody or something, like a ball. faster: 1.1 makes it a bit faster each time
    bounce(o, from, faster = 1) {
      field.head(o, o.x - from.x, o.y - from.y, Math.hypot(o.vx, o.vy) * faster);
      part(from, o);
    },

    // ---- what happens to people
    // Away from something, with a bump. hard (900)
    push(b, from, hard = 900) {
      const far = NEAR(b, from) || 1;
      b.kick = [((b.x - from.x) / far) * hard, ((b.y - from.y) / far) * hard];
    },
    // Can't move or be touched for a moment. Never long, or it's no fun. After that nothing bad can touch them for SAFE seconds: whatever
    // did it may still be on top of them, and would do it again and again.
    freeze(c, b, secs = 1.5) {
      b.stuck = c.g.t + Math.min(secs, LONGEST);
      b.safe = b.stuck + SAFE;
    },
    frozen: (c, b) => b.stuck > c.g.t,
    // Points, shown where they are: score(c, b, 50). A round never takes away more than it gave.
    score(c, b, n) {
      const had = c.g.gain[b.id] || 0,
        by = Math.max(Math.round(n), -had);
      if (by) award(c, c.g.gain, b.id, by);
      field.float(c, b, (n < 0 ? '−' : '+') + Math.abs(Math.round(n)), n < 0 ? '#ff6b6b' : '#ffd23f');
      b.tag = c.g.gain[b.id] || 0;
    },

    // ---- for the TV
    // Another background, until the next one or the next round.
    backdrop(c, name) {
      c.g.back = name === back ? null : name;
    },
    // So many seconds until something happens: call it in every step. The last 3 are shown, large and with a tick.
    countdown(c, secs) {
      const n = secs > 0 && secs <= 3 ? Math.ceil(secs) : null;
      if (n && n !== c.g.left) field.sound(c, 'tick');
      c.g.left = n;
    },
    sound: (c, name) => fx(c, 's', name), // a name from public/tv-sounds.js, or 'silly' for a random slapstick one
    burst: (c, at, color = '#ffd23f', n = 14) => fx(c, 'b', round(at.x), round(at.y), color, n), // flying bits
    float: (c, at, text, color = '#fff') => fx(c, 'f', round(at.x), round(at.y), String(text), color), // numbers or names: it isn't translated
  };
  return field;
};
