// Which questions suit the people playing: where they're from, the languages they use, and the labels on questions.
// Rooms are real; the questions are made up.
const { assert } = require('./helpers'),
  { dir, logs, open, parts } = require('./pretend-room'),
  openRooms = require('../rooms'),
  path = require('path'),
  { itemId } = require('../seen'),
  { complete } = require('../games/every-game'),
  { items, people, say } = parts,
  labels = require('../games/labels');

// A game that does nothing, but keeps what every game is given (ctx in room.js).
let given;
const quiz = complete({
  name: 'Quiz',
  start() {},
  tick: c => (given = c),
  tv: () => ({}),
  phone: () => ({}),
});
const NETS = { us: 'US', ph: 'PH', jp: 'JP', home: 'US' };
const room = (code, country = async net => NETS[net] || null) =>
  open(code, {
    parts: { ...parts, games: { ...parts.games, quiz } },
    geo: { open: () => ({}), country },
  });
// Somebody who isn't in a room yet
function lobby() {
  const got = [],
    rooms = openRooms({ dir: path.join(dir, 'rooms'), log() {}, parts });
  got.ws = { net: 'x', readyState: 1, send: data => got.push(JSON.parse(data)) };
  rooms.connect(got.ws);
  return { rooms, got };
}
const settle = () => new Promise(setImmediate); // lets lookups answer
// What a game gets right now, with nothing asked yet.
async function now(r, host) {
  await settle();
  if (r.state().screen !== 'game') host.say({ t: 'start', game: 'quiz' });
  r.wait();
  return { ...given, g: {} };
}
const set = (host, id, value) => host.say({ t: 'set', id, value }),
  from = (c, ...value) => c.say({ t: 'prefer', id: 'from', value }),
  countries = (r, name) => people.countriesOf(r.p(name)),
  range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// Made-up questions, each with its label as its text. "translated" ones have a Taglish version.
const pool = (say.words.tl.pools.pretend = {});
function ask(text, label, translated = true) {
  labels.mark(text, label);
  if (translated) pool[text] = text;
  return text;
}
const list = (...all) => ['anywhere', ...all.map(x => ask(x, x))],
  PLACES = list('US', 'PH', 'JP', 'US PH'),
  LANGS = list('only en', 'only tl', 'not tl', 'not en');
ask('anywhere');
// Everything that comes up, when asking often enough to see it all.
const allowed = (c, from) => {
  const got = new Set(range(400, () => items.pick({ ...c, g: {} }, from)));
  return from.filter(x => got.has(x)).join(', ');
};
const share = (n, f, yes) => range(n, f).filter(yes).length / n;

async function main() {
  // ---- countries
  {
    const r = room('MIXB'),
      ann = r.join('Ann', { net: 'us' }),
      ben = r.join('Ben', { net: 'ph' });
    assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US, PH, US PH', 'mix: from anyone’s country');
    set(ann, 'places', 'all');
    assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US PH', 'all: only what both know');
    from(ben, 'US', 'PH');
    assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US, US PH', 'one of two countries is enough');
    ann.say({ t: 'sit' });
    assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US, PH, US PH', 'somebody who left still counts');
    set(ann, 'places', 'mix');
    assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US, PH, US PH');
  }
  {
    const r = room('NNKN'),
      ann = r.join('Ann'),
      zed = r.join('Zed');
    for (const how of ['mix', 'all']) {
      set(ann, 'places', how);
      assert.equal(allowed(await now(r, ann), PLACES), PLACES.join(', '), how + ': nobody’s country is known');
    }
    from(zed, 'PH');
    for (const how of ['mix', 'all']) {
      set(ann, 'places', how);
      assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, PH, US PH', how + ': Ann’s isn’t known');
    }
  }
  {
    // Bots, whatever they say about themselves
    const r = room('BTSB'),
      ann = r.join('Ann', { net: 'us' }),
      prefs = { from: ['PH'], lang: 'tl' },
      me = { id: 'aaaaaaaa', token: 'b'.repeat(24), rev: 5, name: 'Robo', prefs };
    r.bot('', { me, net: 'ph', region: 'PH', lang: 'tl' });
    assert.deepEqual(r.p('Robo').prefs.from, ['PH']);
    for (const how of ['mix', 'all']) {
      set(ann, 'places', how);
      assert.equal(allowed(await now(r, ann), PLACES), 'anywhere, US, US PH', how + ': a bot’s country counted');
    }
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere, only en, not tl', 'a bot’s language counted');
    ann.say({ t: 'place', id: r.p('Robo').id, from: ['JP'] });
    assert.equal(r.p('Robo').place, undefined);
  }

  // ---- languages
  {
    const r = room('LNGG'),
      ann = r.join('Ann'),
      ben = r.join('Ben');
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere, only en, not tl');
    set(ann, 'tvLang', 'tl');
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere', 'the TV’s language counts');
    set(ann, 'tvLang', 'host');
    ben.say({ t: 'prefer', id: 'lang', value: 'tl' });
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere', 'everybody has to know it');
    ann.say({ t: 'prefer', id: 'lang', value: 'tl' });
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere, only tl, not en', 'all in Taglish');
    set(ann, 'tvLang', 'en');
    assert.equal(allowed(await now(r, ann), LANGS), 'anywhere', 'an English TV counts too');
  }
  {
    // Translated or not
    const r = room('TRNS'),
      ann = r.join('Ann'),
      ben = r.join('Ben'),
      done = range(100, i => ask('translated ' + i)),
      not = range(100, i => ask('English ' + i, undefined, false)),
      english = async () => {
        const c = await now(r, ann);
        return share(
          1000,
          () => items.pick({ ...c, g: {} }, [...done, ...not]),
          x => not.includes(x)
        );
      };
    const usual = await english();
    assert(usual > 0.4 && usual < 0.6, 'nobody uses Taglish, but translations matter: ' + usual);
    set(ann, 'tvLang', 'tl');
    const tv = await english();
    assert(tv < 0.05, 'a Taglish TV: ' + tv);
    set(ann, 'tvLang', 'host');
    ben.say({ t: 'prefer', id: 'lang', value: 'tl' });
    const phone = await english();
    assert(phone < 0.05, 'a Taglish phone: ' + phone);
    // Everything translated has been seen, a while ago: a new one in English is better.
    const c = await now(r, ann);
    for (const x of done) c.memory.saw(r.p('Ben').id, itemId(x), c.now, 0);
    const fresh = await english();
    assert(fresh > 0.8, 'repeats rather than English: ' + fresh);
  }

  // ---- too few questions
  {
    const r = room('FFWW'),
      ann = r.join('Ann', { net: 'us' }),
      few = [ask('tl, too few', 'only tl'), ask('ph, too few', 'PH'), ask('ok, too few', 'US')],
      c = await now(r, ann);
    for (let i = 0; i < 30; i++) {
      const g = {},
        got = range(4, () => items.pick({ ...c, g }, few));
      assert.deepEqual(got.slice(0, 3), [few[2], few[1], few[0]], 'the place gives way first, then the language');
      assert.equal(got[3], few[2], 'all asked: start over with what fits');
    }
    const many = range(60, i => ask('many ' + i, ['US', 'PH', 'only tl', 'JP; only tl'][i % 4])),
      g = {};
    assert.equal(new Set(range(60, () => items.pick({ ...c, g }, many))).size, 60, 'a repeat while something was left');
    // By category
    const bank = [
        ...range(5, i => ({ cat: 'Food', q: ask('food ' + i) })),
        ...range(5, i => ({ cat: 'Manila', q: ask('manila ' + i, 'PH') })),
        ...range(5, i => ({ cat: 'Slang', q: ask('slang ' + i, 'only tl') })),
        ...range(6, i => ({ cat: 'Music', q: ask('music ' + i, i ? 'PH' : undefined) })),
      ],
      q = x => x.q,
      offered = c => [...new Set(range(100, () => items.topics({ ...c, g: {} }, bank, q)).flat())].sort();
    assert.deepEqual(offered(c), ['Food', 'Music'], 'a category without questions for us');
    const game = { ...c, g: {} },
      next = cat => items.fromTopic(game, bank, cat, q).q;
    assert.equal(next('Music'), 'music 0');
    assert(/^food/.test(next('Music')), 'the rest of Music isn’t for us');
    assert(/^food/.test(next('Manila')));
    const all = range(bank.length - 3, () => next(items.topics(game, bank, q)[0]));
    assert.equal(new Set(all).size, bank.length - 3, 'a repeat while something was left');
    assert(next('Food'), 'stalled');
    r.join('Ben', { net: 'ph' }).say({ t: 'sit' }); // jumps in
    assert.deepEqual(offered(await now(r, ann)), ['Food', 'Manila', 'Music']);
  }
  {
    // Doodle Bluff's own fake titles would give the truth away if only they were about somewhere else.
    const prompts = require('../games/doodle-prompts'),
      ours = prompts.filter((_, i) => i % 20 === 0);
    prompts.forEach(x => labels.mark(x, ours.includes(x) ? 'US' : 'PH'));
    const r = room('DDLB'),
      crowd = ['Ann', 'Bob', 'Cy'].map(name => r.join(name, { net: 'us' })),
      [ann] = crowd,
      titles = new Set();
    await settle();
    ann.say({ t: 'start', game: 'doodle' });
    r.skipTo(ann, S => S.g.phase === 'draw');
    crowd.forEach(p => p.act({ drawing: [{ c: 1, p: [1, 1, 500, 500] }] }));
    r.skipTo(ann, S => {
      if (S.g.r) [S.g.r.truth, ...S.g.r.decoys].forEach(x => titles.add(x));
      return S.screen === 'final';
    });
    assert(titles.size >= 9, 'only saw ' + titles.size);
    assert.deepEqual(
      [...titles].filter(x => !ours.includes(x)),
      []
    );
  }

  // ---- how we know where somebody is from
  {
    const r = room('SRCS'),
      host = r.join('Host'),
      ann = r.join('Ann', { net: 'us', region: 'JP' }),
      bob = r.join('Bob', { net: 'nowhere', region: 'JP' }),
      { id } = r.p('Ann'),
      place = (from, by = host) => by.say({ t: 'place', id, from }),
      // what the host reads, and what Ann reads under "Where I'm from"
      shown = () => [
        host.view.settings.people.find(p => p.id === id).from.text,
        ann.view.buttons.find(b => b.open === 'from').sub,
      ],
      both = text => [text, text];
    await settle();
    r.wait();
    assert.deepEqual(countries(r, 'Bob'), ['JP'], 'no guess: the browser’s region');
    assert.deepEqual(countries(r, 'Ann'), ['US'], 'a guess beats the region');
    {
      // A lookup that failed gets another chance when a game starts.
      let works = false;
      const again = room('GNGN', async () => (works ? 'PH' : null)),
        cy = again.join('Cy', { net: 'ph' });
      await settle();
      again.wait();
      assert.deepEqual(countries(again, 'Cy'), []);
      works = true;
      await now(again, cy);
      await settle();
      again.wait();
      assert.deepEqual(countries(again, 'Cy'), ['PH'], 'never asked again');
    }
    assert.deepEqual(shown(), both('United States (a guess)'));
    from(ann, 'PH', 'US');
    assert.deepEqual(countries(r, 'Ann'), ['PH', 'US'], 'their own choice beats a guess');
    assert.deepEqual(shown(), both('Philippines, United States'));
    place(['CA']);
    assert.deepEqual(countries(r, 'Ann'), ['CA'], 'the host’s choice beats theirs');
    assert.deepEqual(shown(), both('Canada'));
    const listed = host.view.settings.people.find(p => p.id === id);
    assert(listed.fixed && listed.from.on.join() === 'CA');

    // Only the host, and only real countries
    place(['JP'], ann);
    place(undefined, bob);
    assert.deepEqual(countries(r, 'Ann'), ['CA'], 'somebody else changed it');
    assert.equal(ann.view.settings.people, null, 'only the host sees everybody’s country');
    for (const junk of ['JP', 7, true, { 0: 'JP' }]) place(junk);
    assert.deepEqual(countries(r, 'Ann'), ['CA'], 'took junk');
    place(['MX', 'XX', 'mx', '__proto__', 'constructor', null, 7, ['JP'], 'MX']);
    assert.deepEqual(countries(r, 'Ann'), ['MX']);
    for (const odd of [undefined, 'nobody', {}, '__proto__']) host.say({ t: 'place', id: odd, from: ['JP'] });
    for (const value of ['JP', 7, null, { 0: 'JP' }]) ann.say({ t: 'prefer', id: 'from', value });
    from(bob, 'zz', 'toString', 5);
    assert.deepEqual(r.p('Bob').prefs.from, []);

    // A list with one language in it looks just like that language to Object.hasOwn, but nothing can be drawn in it.
    ann.say({ t: 'prefer', id: 'lang', value: ['en'] });
    host.say({ t: 'set', id: 'tvLang', value: ['en'] });
    r.join('Eve', { lang: ['en'] }).leave();
    assert.deepEqual([r.p('Ann').prefs.lang, r.p('Eve').prefs.lang, r.settings().tvLang], ['en', 'en', 'host']);

    place(undefined);
    assert.deepEqual(countries(r, 'Ann'), ['PH', 'US'], 'back to their own choice');
    from(ann);
    assert.deepEqual(countries(r, 'Ann'), ['US'], 'and back to the guess');
    place([]);
    assert.deepEqual(shown(), ['Not set', undefined], 'the host can say we don’t know');
    // What others have said helps the next one choose. A guess about somebody stays between them and the host.
    const top = c => {
      c.say({ t: 'values', of: 'mine.from' });
      return c.got
        .filter(x => x.t === 'values')
        .pop()
        .list.filter(x => x.top)
        .map(x => x.v);
    };
    const dee = r.join('Dee', { net: 'nowhere', region: 'NO' });
    from(host, 'KR');
    assert(top(ann).includes('KR') && !top(ann).includes('NO'), 'a guess about Dee: ' + top(ann));
    assert.equal(top(dee)[0], 'NO', 'the guess about herself');
    from(host);
    dee.leave();
    // Phones are only told to keep what their owner chose, or it would go to other rooms as their choice.
    const kept = c => c.got.filter(m => m.t === 'me').map(m => m.me);
    assert.deepEqual(new Set(kept(ann).map(me => me.prefs.from.join())), new Set(['', 'PH,US']));
    for (const me of [ann, bob, host].flatMap(kept))
      assert(!('guess' in me || 'region' in me || 'place' in me), 'told: ' + Object.keys(me));
    for (const region of ['us', 'USA', 7, null, {}]) r.join('Odd', { region }).leave();
    assert.deepEqual(countries(r, 'Odd'), []);
  }
  {
    // The same before joining a room, where an error would stop the whole server.
    const { rooms, got } = lobby();
    for (const lang of [['en'], ['tl'], 7, null, {}]) rooms.message(got.ws, { t: 'join', code: 'ZZZZ', lang });
    const errors = got.filter(m => m.t === 'err').map(m => m.m);
    assert.deepEqual(errors, Array(5).fill('Wrong code. Check the TV!'));
  }
  {
    // Everybody at one party has the same internet address, but not the same childhood.
    const r = room('HHMM'),
      [ann, ben, cy] = ['Ann', 'Ben', 'Cy'].map(name => r.join(name, { net: 'home' })),
      all = r => ['Ann', 'Ben', 'Cy'].map(name => countries(r, name).join());
    await settle();
    r.wait();
    assert.deepEqual(all(r), ['US', 'US', 'US']);
    from(ben, 'PH');
    from(cy, 'US', 'PH');
    r.wait();
    assert.deepEqual(all(r), ['US', 'PH', 'US,PH']);
    ann.say({ t: 'place', id: r.p('Ben').id, from: ['JP'] });
    r.wait();
    assert.deepEqual(all(r), ['US', 'JP', 'US,PH']);
    const later = room('LTRR');
    for (const { me } of [ann, ben, cy]) later.join('', { me: JSON.parse(JSON.stringify(me)), net: 'ph' });
    await settle();
    later.wait();
    assert.deepEqual(all(later), ['PH', 'PH', 'US,PH'], 'choices travel; guesses and the host’s choices don’t');
  }
  {
    // A lookup that never answers holds nobody up.
    const r = room('SLWW', () => new Promise(() => {})),
      ann = r.join('Ann', { net: 'us' });
    assert.equal(ann.view.title, 'You’re in!');
    assert.equal(allowed(await now(r, ann), PLACES), PLACES.join(', '));
    // One that answers late still helps, but not against what they said meanwhile.
    const answers = [],
      s = room('LTNN', () => new Promise(done => answers.push(done))),
      late = [s.join('Ann', { net: 'us' }), s.join('Ben', { net: 'us' })];
    from(late[1], 'PH');
    answers.forEach(done => done('US'));
    await settle();
    s.wait();
    assert.deepEqual([countries(s, 'Ann'), countries(s, 'Ben')], [['US'], ['PH']]);
  }
  assert.deepEqual(
    logs.filter(l => l.startsWith('!!')),
    []
  );
}
main().then(
  () => {
    console.log('PASS');
    process.exit();
  },
  e => {
    console.error('FAIL', e.stack);
    process.exit(1);
  }
);
