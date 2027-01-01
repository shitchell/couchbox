// Usage: node test/run.js draft NAME, or a path. Checks a draft game (docs/NEW-GAME.md) in under 40 seconds, and says everything that's
// wrong with it at once, in words that tell what to do. Three things side by side:
//   rules     here, in rooms without a server or real time: every number of players, idle ones, people who leave and jump in, a pause, a
//             restart in every phase, and what is on every screen
//   bots      a real server with bots (bots.js)
//   screens   a real TV and phones in a browser (ui.js). How it looks with 12 people: crowd.js
const { tempDir } = require('./temp');
const { spawn } = require('child_process'),
  assert = require('assert'),
  fs = require('fs'),
  path = require('path');
const drafts = require('../drafts'),
  ROOT = path.join(__dirname, '..'),
  MOST = 38, // seconds for all of it
  RULES = process.argv[2] === '--rules';

// ---- everything side by side
function main() {
  const name = process.argv[3],
    all = drafts.files(),
    file = name && (/[/\\]|\.js$/.test(name) ? path.resolve(name) : all[drafts.idOf(name)]);
  if (!file || !fs.existsSync(file)) {
    console.log('No draft called ' + name + '. There are: ' + (Object.values(all).join(', ') || 'none'));
    console.log('A draft is games/drafts/NAME.js, or in the folder DRAFTS names. See docs/NEW-GAME.md');
    process.exit(1);
  }
  const began = Date.now(),
    dir = tempDir('draft'),
    copy = path.join(dir, path.basename(file)),
    id = drafts.idOf(file);
  fs.copyFileSync(file, copy);
  const env = { ...process.env, DRAFT: copy, DRAFTS: dir, NO_DRAFTS: '1', ROOMS: dir },
    left = new Set();
  let bad = 0;
  const show = text => console.log(text.replaceAll(copy, file));
  function end() {
    for (const p of left) p.kill();
    fs.rmSync(dir, { recursive: true, force: true });
    const secs = ((Date.now() - began) / 1000).toFixed(0);
    console.log('\n' + (bad ? 'NOT YET: fix what’s above' : 'READY: ' + id + ' can be played') + ' (' + secs + 's)');
    process.exit(bad ? 1 : 0);
  }
  function part(name, args, more) {
    const p = spawn('node', [path.join(__dirname, args[0]), ...args.slice(1)], { cwd: ROOT, env: { ...env, ...more } });
    let out = '';
    left.add(p);
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => (out += d));
    p.on('exit', code => {
      left.delete(p);
      const ok = code === 0;
      if (!ok) bad++;
      show((ok ? 'ok    ' : 'FAIL  ') + name + (args[1] === '--rules' || !ok ? '\n' + tidy(out) : ''));
      if (code === 2) return end(); // it doesn't even load, so the others have nothing to say
      if (!left.size) end();
    });
  }
  part('rules', ['draft.js', '--rules', copy]);
  part('bots', ['bots.js', id], { SPEED: 16, BOTS: 2 });
  part('screens', ['ui.js', id], { SPEED: 14, BOTS: 2 });
  setTimeout(() => {
    bad++;
    show('FAIL  this took longer than ' + MOST + ' seconds. Is there a loop that never ends, or a very long game?');
    end();
  }, MOST * 1000);
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, end);
}
// Without the parts of a stack that are ours, and without the server's ordinary lines.
const tidy = text =>
  text
    .split('\n')
    .filter(l => l.trim() && !/^\s+at (?!.*couchbox-draft-)/.test(l) && !/^PASS|^\d\d:\d\d:\d\d (?!!!)/.test(l))
    .slice(0, 40)
    .map(l => '      ' + l)
    .join('\n');

// ---- the rules
function rules() {
  const file = process.argv[3],
    { dir, logs, open, parts } = require('./pretend-room'),
    { games } = parts,
    play = require('../bots/random'),
    id = drafts.idOf(file),
    text = fs.readFileSync(file, 'utf8'),
    wrong = new Map(), // what -> when it was seen first
    tips = new Set();
  let when = '';
  const complain = what => wrong.has(what) || wrong.set(what, when);
  const finish = code => {
    for (const [what, first] of wrong) console.log('- ' + what + (first ? '\n    seen ' + first : ''));
    for (const tip of tips) console.log('  (tip) ' + tip);
    process.exit(code || (wrong.size ? 1 : 0));
  };
  // Where in the draft an error comes from, as in "line 12".
  const line = stack => (new RegExp(path.basename(file).replace('.', '\\.') + ':(\\d+)').exec(stack) || [])[1];
  const explain = e => {
    const n = line(e.stack || String(e)),
      what = String((e && e.message) || e);
    return what + (n ? ' (line ' + n + ')' : '') + (/^Cannot read|^undefined/.test(what) ? hint(what) : '');
  };
  const hint = what =>
    /reading '(x|y|ring|size|speed|tag)'/.test(what)
      ? '. Somebody or something that has gone? People leave at any moment: check that it’s still there'
      : '';

  let made;
  try {
    made = drafts.read(id, file, parts.kit);
  } catch (e) {
    for (const what of e.stack && line(e.stack) ? [explain(e)] : e.message.split('\n'))
      complain('It doesn’t load: ' + what);
    finish(2);
  }

  // ---- what can be seen by reading it
  const source = text.replace(/^\s*\/\/.*$/gm, '');
  if (/\bset(Timeout|Interval)\(/.test(source))
    complain(
      'setTimeout and setInterval don’t survive a restart or a pause. Use field.every(c, name, secs), or played(c)'
    );
  if (/\brequire\(/.test(source))
    complain(
      'require() doesn’t work from every folder. Take what you need from the kit: module.exports = ({ rounds, arena, say }) =>'
    );
  if (/\bDate\.now\(|\bc\.now\b/.test(source))
    tips.add('c.now goes on while the game is paused. g.t (on a field) and played(c) don’t');
  if (/c\.here\.every\(/.test(source))
    tips.add('allDone(c, p => ...) instead of c.here.every(...) doesn’t wait for a phone with the child lock on');
  if (/^(let|var) /m.test(source))
    tips.add('A let at the top is shared by all rooms and forgotten at a restart. What changes belongs in c.g');
  // The room keeps its own things in c.g too.
  const TAKEN =
      'uid waiting ids phase deadline began banks draft breather ending noClock held asked purse side shop pairs betNews practice few fx part ownBank pausedFor'.split(
        ' '
      ),
    given = [
      ...[...source.matchAll(/\bg\.(\w+)\s*=[^=]/g)].map(m => m[1]),
      ...[...source.matchAll(/Object\.assign\((?:c\.)?g,\s*\{([^}]*)/g)].flatMap(m =>
        [...m[1].matchAll(/(\w+)\s*:/g)].map(x => x[1])
      ),
    ];
  for (const k of new Set(given))
    if (TAKEN.includes(k)) complain('c.g.' + k + ' belongs to the room. Use another name for yours');
  if (!made.rules.length) complain("There are no rules. Two or three short ones: rules: [say('...')]");
  if (made.rules.length > 5) complain(made.rules.length + ' rules is too many to read in 14 seconds. Five at most');
  const say = v => parts.say.render('en', v);
  for (const r of made.rules.map(r => r.text || r))
    if (say(r).length > 90) complain('This rule is long: “' + say(r) + '”');
  if (made.name.length > 16) complain('The name is too long for its card: 16 letters at most');
  if (say(made.blurb).length > 45) complain('The blurb is too long for its card: 45 letters at most');

  // ---- what the screens can draw
  const pub = f => fs.readFileSync(path.join(ROOT, 'public', f), 'utf8'),
    names = (f, re) => [...pub(f).matchAll(re)].map(m => m[1]),
    PICTURES = [...names('pictures.js', /^PICTURES\.(\w+)/gm), ...names('pictures-things.js', /^PICTURES\.(\w+)/gm)],
    ICONS = Object.keys(require('../public/avatars')),
    SOUNDS = [...names('tv-sounds.js', /^ {2}(\w+): \{/gm), ...names('tv-sounds.js', /^SOUNDS\.(\w+)/gm), 'silly'],
    BACKS = ['page', ...names('tv-field.js', /^ {2}(\w+): \['#/gm)];
  const CONTROLS = [...play.CONTROLS, 'picks'],
    PHONE = [
      ...CONTROLS,
      ...'title note news drawing locate chips me score kick ctl show buzz page you settings shop colors horn bet favs cards press'.split(
        ' '
      ),
    ],
    BOARD =
      'kicker title lines note rows options drawing reveal arena count who field maze war snake farm big demo poker map photo chips bets foot party legend look snap tame mark'.split(
        ' '
      );
  const like = (word, list) => {
    const near = list.filter(
      x => x.toLowerCase().startsWith(word.slice(0, 3).toLowerCase()) || x.includes(word) || word.includes(x)
    );
    return near.length ? ' Did you mean ' + near.slice(0, 3).join(' or ') + '?' : ' There are: ' + list.join(', ');
  };
  const exists = (what, word, list) =>
    word == null ||
    word === '' ||
    list.includes(word) ||
    complain('There’s no ' + what + ' called “' + word + '”.' + like(String(word), list));
  const seenPicture = p => exists('picture', p, [...PICTURES, ...ICONS]);

  for (const k of made.legend || []) seenPicture(k.picture);
  // The rules screen, and the look
  const SIGNS = names('signs.js', /^ {4}(\w+):/gm);
  for (const r of made.rules) exists('picture', r.pic, [...SIGNS, ...PICTURES, ...ICONS]);
  exists(
    'thumb',
    typeof made.thumb === 'string' ? made.thumb : null,
    names('tv-splash.js', /^ {2}(\w+): \{\n? *(?:move|art)/gm)
  );
  require('../games/look').clean(id, made.look, complain);

  let live = null, // the room's own state, as the game has it
    moves = false,
    scored = false;
  const inGame = { TV: 0, phone: 0 };
  // As the room calls it, but we look at what it gives back.
  const game = { ...made };
  for (const k of ['tick', 'start', 'action', 'join', 'leave', 'input'])
    if (made[k])
      game[k] = (c, ...more) => {
        live = c;
        return made[k](c, ...more);
      };
  game.frame =
    made.frame &&
    ((c, dt) => {
      const f = made.frame(c, dt);
      if (f) moves = true;
      for (const e of (f && Array.isArray(f.e) && f.e) || []) if (e[0] === 's') exists('sound', e[1], SOUNDS);
      return f;
    });
  games[id] = game;

  // Only plain things in the state: the rest is gone after a restart, or stops the saving.
  function plain(v, at, depth = 0) {
    if (depth > 12) return complain(at.split('.').slice(0, 3).join('.') + ' contains itself, so it can’t be saved');
    if (typeof v === 'number' && !Number.isFinite(v)) {
      if (v === Infinity) return complain(tame(at) + ' is Infinity, which can’t be saved. Use a large number');
      return complain(tame(at) + ' isn’t a number any more (NaN). Something in a sum was missing');
    }
    if (typeof v === 'function' || typeof v === 'symbol')
      return complain(tame(at) + ' is a function: only plain things can be kept in c.g');
    if (!v || typeof v !== 'object') return;
    const kind = Object.getPrototypeOf(v);
    if (!Array.isArray(v) && kind !== Object.prototype && kind !== null)
      return complain(
        tame(at) + ' is a ' + kind.constructor.name + ': only plain objects and lists survive a restart. Use {} or []'
      );
    for (const k of Object.keys(v)) plain(v[k], at + '.' + k, depth + 1);
  }
  // g.b.4f3a.x -> g.b[id].x
  const tame = at => 'c.' + at.replace(/\.[0-9a-f]{10,}/g, '[id]').replace(/\.\d+/g, '[n]');

  function board(v) {
    if (v.splash || (live && live.g && live.g.phase === 'intro')) return;
    inGame.TV++;
    for (const k of Object.keys(v))
      if (!BOARD.includes(k) && v[k] != null)
        complain('tv() gives “' + k + '”, which the TV doesn’t know.' + like(k, BOARD));
    if (!v.title && !v.arena && !v.big && !v.lines && !v.rows && !v.drawing)
      complain('The TV is empty: tv() should give a title, a big, or a field');
    if (v.arena && !made.frame) complain('There’s a field on the TV but no frame(). Add ...field.parts to the game');
    if (v.title && say(v.title).length > 110) complain('This title is too long for the TV: “' + say(v.title) + '”');
    if (v.big) {
      seenPicture(v.big.picture);
      exists('sound', v.big.sound, SOUNDS);
      if (v.big.word != null && say(v.big.word).length > 24)
        complain('big.word is for one or two words, not “' + say(v.big.word) + '”');
    }
    if (!v.field) return;
    if (!/^#/.test(v.field.back)) exists('back', v.field.back, BACKS);
    exists('body', v.field.body, PICTURES);
    for (const [name, k] of Object.entries(v.field.kinds || {})) {
      if (!k.svg) seenPicture(k.picture);
      if (!k.svg && !k.picture && !k.shape && !k.word && !k.color)
        tips.add('kind “' + name + '” has no picture, so it’s a yellow ball');
    }
  }
  function phone(v, c) {
    if (!live || !live.g || live.g.phase === 'intro' || c.out) return;
    inGame.phone++;
    for (const k of Object.keys(v))
      if (!PHONE.includes(k) && v[k] != null)
        complain('phone() gives “' + k + '”, which a phone doesn’t know.' + like(k, PHONE));
    if (!v.title && !CONTROLS.some(k => v[k]))
      complain('A phone is empty: phone() should always give a title or something to do');
    if ((v.stick || v.swipe || v.tap) && !made.input)
      complain(
        'phone() gives a ' +
          (v.stick ? 'stick' : v.swipe ? 'swipe' : 'tap') +
          ', but there’s no input(c, p, m) to use it'
      );
    if (v.tap && !v.tap.picture) complain("tap needs a picture: tap: { ...who(p), picture: 'hand' }");
    if (v.tap) seenPictureOnButton(v.tap.picture);
    if (v.title && say(v.title).length > 100) complain('This title is too long for a phone: “' + say(v.title) + '”');
    for (const o of [].concat(v.options || [], v.buttons || [])) {
      if (o.label == null) complain('A button without a label');
      else if (say(o.label).length > 60) complain('This button is too long: “' + say(o.label) + '”');
    }
    if (v.options && v.options.some(o => o.pick === undefined))
      complain('options need a pick (and q): make them with choices(c, labels)');
    else if (v.options && v.options.some(o => o.q === undefined))
      complain('options need a q, or a double tap answers the next question too: make them with choices(c, labels)');
    for (const k of ['input', 'draw'])
      if (v[k] && !v[k].key) complain(k + ' needs a key that’s different for each question: key: asking(c)');
  }
  const seenPictureOnButton = p => exists('picture (for a button, players’ icons don’t work)', p, PICTURES);

  // ---- playing it. how: {n: players, idle: that never do anything, special: makes a function for something more at step i}
  let rooms = 0;
  function game1(what, how, again = 0) {
    const { n, idle = () => false, special = () => () => {} } = how,
      extra = special();
    when = 'with ' + (n === 1 ? '1 player' : n + ' players') + (what ? ', ' + what : '');
    const code = 'DR' + 'BCDF'[rooms >> 4] + 'BCDFGHJKLMNPQRST'[rooms++ & 15],
      begin = () => {
        const r = open(code),
          tv = r.tv();
        return { r, tv };
      };
    let { r, tv } = begin();
    const crowd = Array.from({ length: n }, (_, i) => r.join('P' + (i + 1)));
    crowd[0].say({ t: 'start', game: id });
    live = null;
    let worst = 0,
      still = 0;
    const state = () => (live ? live.S : r.state()), // what it saved is the same, but has to be read each time
      world = {
        state,
        get r() {
          return r;
        },
        crowd,
        // The server stops and starts: everything comes back from the file.
        restart() {
          const saved = path.join(dir, code + '.json');
          fs.utimesSync(saved, Date.now() / 1000, Date.now() / 1000); // by the clock in here: a room looks when it was saved last
          ({ r, tv } = begin());
          crowd.forEach((c, k) => c.out || (crowd[k] = r.join('', { me: c.me })));
          r.wait(20);
        },
      };
    const step = i => {
      extra(i, world);
      crowd.forEach((c, k) => {
        if (idle(k) || c.out || !c.view || (i + k) % 3) return;
        const one = { v: c.view, name: 'P' + k, send: c.say };
        play.answers(one);
        play.thumbs(one, 600);
      });
      if (i > 9 && live && live.g && live.g.phase === 'setup') for (const c of crowd) if (!c.out) c.act({ go: 1 }); // only the host's counts
      for (let f = 0; f < 4; f++) r.frame(0.05);
      r.wait(200);
      if (live && live.g) plain(live.g, 'g');
      if (tv.view && state().screen === 'game') {
        board(tv.view);
        crowd.forEach(c => c.view && phone(c.view, c));
        const nobody = tv.view.arena && !crowd.some(c => !c.out && c.view && CONTROLS.some(k => c.view[k]));
        still = nobody ? still + 0.2 : 0;
        worst = Math.max(worst, still);
      }
      for (const p of state().players) {
        if (p.score == null || !Number.isInteger(p.score))
          complain(
            'A score isn’t a whole number but ' +
              p.score +
              '. Give points with award(c, c.g.gain, id, n) and Math.round'
          );
        if (p.score > 0) scored = true;
      }
    };
    // One time limit for many steps, as setting it takes longer than a step.
    let i = 0;
    const on = () => state().screen === 'game' && i < LONG && wrong.size < 25;
    while (on()) {
      try {
        // 40 steps take well under a second of a processor's time
        drafts.within(15, () => {
          for (let k = 0; k < 40 && on(); k++) {
            step(i++);
            for (const l of logs.splice(0)) complainOf(l);
          }
        });
      } catch (e) {
        if (!e.slow) {
          const before = wrong.size;
          if (live && live.g) plain(live.g, 'g'); // most likely that's why
          if (wrong.size === before) complain('The room stops: ' + explain(e));
          break;
        }
        // A loop without an end keeps the processor to itself. If it was used for little of that time, the others on this computer had it,
        // and the game did nothing wrong: once more from the start, as it was stopped halfway.
        if (!e.endless && again < 3) return game1(what, how, again + 1);
        complain(
          e.endless
            ? drafts.busy() + ' never returns: look for a while or for loop that has no end'
            : 'This computer is too busy to play it. Try again later'
        );
        finish(1);
      }
    }
    if (i >= LONG) complain('It never ends: after 20 minutes it’s still in phase “' + state().g.phase + '”');
    const secs = i / 5;
    if (worst > 4)
      complain('There’s a field, but for a long time no phone has anything to do. Did you forget phone: field.phone?');
    if (r.state().screen === 'final' && r.state().g && r.state().g.few && !what.includes('leave'))
      complain('It ended for lack of players');
    crowd.forEach(c => c.out || c.leave());
    return secs;
  }
  const LONG = 20 * 60 * 5; // steps of a fifth of a second
  // What the room's log says went wrong
  function complainOf(l) {
    if (!l.startsWith('!!') || / failed \d+ times?/.test(l)) return;
    const [, where, rest] = /^!! (?:\S+ draft-\S+ )?(\S+) ([^]*)/.exec(l) || [null, '', l];
    complain((PLACES[where] || where) + ' fails: ' + explain({ message: rest.split('\n')[0], stack: rest }));
  }
  const PLACES = {
    tick: 'tick()',
    view: 'tv() or phone()',
    tv: 'tv()',
    phone: 'phone()',
    frame: 'frame() or step()',
    message: 'action() or input()',
    flush: 'Saving',
  };

  const { min } = made,
    lengths = [];
  // Somebody new in every phase, who has to get something to do.
  const jumping = () => {
    const seen = new Set();
    let left = false;
    return (i, w) => {
      const { g } = w.state();
      if (!g || seen.size > 5) return;
      const key = g.phase + ' ' + g.n;
      if (!seen.has(key) && w.crowd.length < 11) {
        seen.add(key);
        const c = w.r.join('Late' + seen.size);
        c.say({ t: 'sit' });
        w.crowd.push(c);
      }
      // ...and then somebody who was there goes.
      if (seen.size > 2 && !left && g.phase === 'play' && min < w.crowd.length) {
        left = true;
        w.crowd[0].say({ t: 'sit' });
        w.crowd[0].out = true;
      }
    };
  };
  lengths.push(game1('', { n: Math.max(min, 4) }));
  game1('and one who does nothing', { n: Math.max(min, 3), idle: k => k === 1 });
  game1('while nobody does anything', { n: Math.max(min, 2), idle: () => true });
  if (min < 4) game1('', { n: min });
  game1('', { n: 12 });
  game1('while people leave and jump in', { n: Math.max(min, 2), special: jumping });
  {
    const pausing = () => {
      const phases = new Set();
      let until = 0;
      return (i, w) => {
        const { g } = w.state(),
          [host] = w.crowd;
        if (until && i >= until) {
          until = 0;
          host.say({ t: 'pause' });
          w.restart();
        } else if (g && !until && !phases.has(g.phase + g.step)) {
          phases.add(g.phase + g.step);
          host.say({ t: 'pause' });
          until = i + 20;
        }
      };
    };
    game1('with a pause and a restart in every phase', { n: Math.max(min, 3), special: pausing });
  }
  when = '';
  if (!scored)
    complain(
      'Nobody ever got a point, with people pressing things at random. Can they? Points are given with award() or field.score()'
    );
  if (made.frame && !moves) complain('Nothing ever moved: frame() gives nothing');
  if (!inGame.TV || !inGame.phone) complain('The game never got past the rules');
  const [secs] = lengths;
  if (secs > 6 * 60)
    complain('It takes ' + Math.round(secs / 60) + ' minutes: too long for a small game. Fewer or shorter rounds?');
  else console.log('a game takes about ' + (secs / 60).toFixed(1) + ' minutes');
  if (secs < 25) tips.add('it’s over in ' + secs.toFixed(0) + ' seconds, rules included');
  finish();
}
assert(process.argv[2] === 'draft' || RULES, 'usage: node test/run.js draft NAME');
if (RULES) rules();
else main();
