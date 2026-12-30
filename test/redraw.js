// What makes the phone draw its page again, and what doesn't: a joystick being held, a line being drawn, text being typed and an
// open bet sheet survive whatever else arrives. We decide what that is, instead of the server; then every game's own screens.
const { assert, bringTo, browserTest, PHONE, sleep, toucher } = require('./helpers'),
  { playAll } = require('./pretend-room');
const ME = { name: 'Mom', color: '#e83e9c', icon: 'ghost' },
  toggle = { id: 'x', label: 'Something', on: true },
  BET = {
    id: 'g 2',
    title: 'Who?',
    note: '',
    odds: 4,
    min: 50,
    max: 200,
    step: 10,
    start: 50,
    mine: null,
    closedSecs: 1.5,
  };
BET.who = ['Zoe', 'Bob'].map(name => ({ id: name, name }));
// Everything that's drawn outside the main area, with something new in it.
const APART = {
  me: { ...ME, name: 'Mama', icon: 'crown' },
  you: { from: 'Canada', sit: { label: 'Leave game', send: { t: 'sit' } } },
  score: '1,234',
  colors: [{ color: '#e6194b', taken: true }],
  ctl: [{ label: 'Pause', send: { t: 'pause' } }],
  settings: { mine: [toggle], room: [toggle] },
  press: { n: 1, secs: 2, off: false },
  shop: [{ id: 'mono', label: 'One color', cost: '300', bad: true, ask: 'Who?', who: [] }],
  favs: ['maze'],
  horn: false,
  bet: BET,
  near: [{ code: 'ABCD', players: 2 }],
};

const CONTROLS = {
  stick: { color: '#e83e9c', travel: 60, hint: 'Push' },
  swipe: { color: '#e83e9c' },
  tap: { color: '#e83e9c', icon: 'cat', picture: 'turn' },
  silly: true,
  draw: { key: 'art1' },
  input: { key: 'lie1', max: 80, placeholder: 'Your fake answer' },
};

// ---- every game, as each of four phones saw it
const seen = {}; // game and phone -> [view]
playAll(['Ann', 'Bob', 'Cy', 'Dee'], (game, crowd) =>
  crowd.forEach((c, i) => {
    const list = (seen[game + ' ' + i] = seen[game + ' ' + i] || []);
    for (const m of c.got.splice(0)) if (m.t === 'view') list.push(m.v);
  })
);

browserTest(
  async ({ server, browser }) => {
    const problems = [];
    const page = async () => {
      const p = await (await browser.newContext(PHONE)).newPage();
      await p.addInitScript(() => {
        window.sent = [];
        window.WebSocket = function () {
          window.sock = this;
          this.readyState = 1;
          this.close = () => {};
          this.send = x => window.sent.push(JSON.parse(x));
        };
        window.show = v => {
          const m = { t: 'view', ver: 1, uid: 'g', lang: 'en', deadline: Date.now() + 9e4, now: Date.now(), v };
          window.sock.onmessage({ data: JSON.stringify(m) });
        };
      });
      p.on('pageerror', e => problems.push(e.message));
      await p.goto(server.url);
      p.show = v => p.evaluate(v => window.show(v), v);
      return p;
    };
    const p = await page(),
      touch = await toucher(p),
      base = { me: ME, score: '5', horn: true, title: 'Go!' };
    // Shows a page, remembers its elements, and says later whether they're still there.
    const begin = async v => {
      await p.show(v);
      await p.evaluate(() => (window.was = [...document.querySelectorAll('#main > *')]));
    };
    const kept = () =>
      p.evaluate(() => {
        const now = [...document.querySelectorAll('#main > *')];
        return now.length === window.was.length && now.every((e, i) => e === window.was[i]);
      });
    const updates = async v => {
      let more = {};
      for (const [field, value] of Object.entries(APART)) {
        await p.show({ ...v, ...(more = { ...more, [field]: value }) }); // more and more of it
        assert(await kept(), 'the page was drawn again for ' + field);
      }
      // It did arrive: this isn't a page where nothing works.
      assert.equal(await p.textContent('#points'), '1,234');
      assert(await p.isVisible('#ctl >> text=Pause'));
      return { ...v, ...more };
    };
    const middle = async selector => {
      const b = await p.locator(selector).boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    };

    // ---- a joystick held to one side
    await begin({ ...base, stick: CONTROLS.stick });
    let [x, y] = await middle('.stick');
    await touch('touchStart', [x, y]);
    await touch('touchMove', [x + 60, y]);
    const pushed = () => p.evaluate(() => [stick.x, stick.y]);
    assert.deepEqual(await pushed(), [1, 0]);
    await updates({ ...base, stick: CONTROLS.stick });
    assert.deepEqual(await pushed(), [1, 0], 'let go by an update');
    await touch('touchMove', [x, y + 60]);
    assert.deepEqual(await pushed(), [0, 1], 'the stick no longer follows the thumb');
    await touch('touchEnd');
    assert.deepEqual(await pushed(), [0, 0]);

    // ---- the same with a button beside it
    const both = { ...base, stick: { ...CONTROLS.stick, button: { label: 'DASH!' } }, press: { n: 0, secs: 2 } };
    await begin(both);
    [x, y] = await middle('.stick');
    await touch('touchStart', [x, y]);
    await touch('touchMove', [x + 60, y]);
    await updates(both);
    assert.deepEqual(await pushed(), [1, 0], 'let go by an update');
    assert(await p.isVisible('.second.waiting'), 'the button didn’t hear that it worked');
    await touch('touchEnd');

    // ---- a swipe that turns after the update
    await begin({ ...base, swipe: CONTROLS.swipe });
    [x, y] = await middle('.swipe');
    await touch('touchStart', [x, y]);
    await touch('touchMove', [x + 40, y]);
    await updates({ ...base, swipe: CONTROLS.swipe });
    await touch('touchMove', [x + 40, y + 40]);
    await touch('touchEnd');
    const turns = await p.evaluate(() => window.sent.filter(m => m.t === 'j' && Math.abs(m.x) + Math.abs(m.y) === 1));
    assert.deepEqual(
      turns.slice(-2).map(m => [m.x, m.y]),
      [
        [1, 0],
        [0, 1],
      ]
    );

    // ---- half a line
    await begin({ ...base, draw: CONTROLS.draw });
    [x, y] = await middle('canvas.pad');
    await touch('touchStart', [x - 90, y]);
    await touch('touchMove', [x - 40, y]);
    const v = await updates({ ...base, draw: CONTROLS.draw });
    await touch('touchMove', [x + 40, y]);
    await touch('touchMove', [x + 90, y]);
    await sleep(200); // a finger that's lifted at full speed makes Chrome swallow the next tap
    await touch('touchEnd');
    const art = () => p.evaluate(() => draft('art', 'art1'));
    const [line, ...others] = await art();
    assert(!others.length && line.p.length === 8, 'not one line of four points: ' + JSON.stringify([line, others]));
    // Even when the page does have to be drawn again, finished lines are kept.
    await p.show({ ...v, title: 'Hurry!' });
    assert(!(await kept()));
    assert.deepEqual(await art(), [line]);
    await p.tap('text=Done!');
    await p.waitForFunction(() => window.sent.at(-1).t === 'act', null, { timeout: 3000 });
    assert.deepEqual(await p.evaluate(() => window.sent.at(-1).a.drawing), [line]);

    // ---- half a sentence: also the keyboard and the place in the text
    await begin({ ...base, input: CONTROLS.input });
    await p.tap('textarea');
    await p.keyboard.type('a llama');
    await p.evaluate(() => document.querySelector('textarea').setSelectionRange(2, 2));
    const typed = await updates({ ...base, input: CONTROLS.input });
    await p.keyboard.type('red ');
    assert.equal(await p.inputValue('textarea'), 'a red llama');
    await p.show({ ...typed, title: 'Hurry!' });
    assert(!(await kept()));
    assert.equal(await p.inputValue('textarea'), 'a red llama', 'the draft is gone');
    await p.show({ ...typed, input: { ...CONTROLS.input, key: 'lie2' } });
    assert.equal(await p.inputValue('textarea'), '', 'an answer to another question');

    // ---- the bet sheet stays as it is, whether the page below it is drawn again or not
    await begin({ ...base, bet: BET });
    await p.tap('#score');
    await p.tap('.picks >> text=Bob');
    await p.fill('[type=range]', '120');
    await p.evaluate(() => (window.sheetWas = document.querySelector('.sheet')));
    const { bet, ...rest } = APART;
    for (const more of [...Object.entries(rest).map(([k, x]) => ({ [k]: x })), { title: 'News' }, { note: 'More' }]) {
      await p.show({ ...base, bet: BET, ...more });
      const now = await p.evaluate(() => [
        document.querySelector('.sheet') === window.sheetWas,
        document.querySelector('[type=range]').value,
        document.querySelector('.picks .on').textContent,
      ]);
      assert.deepEqual(now, [true, '120', 'Bob'], 'the bet sheet, after ' + Object.keys(more));
    }
    await p.tap('.sheet > .ghost');

    // ---- the join form, when a room nearby turns up
    await begin({ join: true, near: [] });
    await p.fill('[aria-label="Your name"]', 'Grandma');
    await p.show({ join: true, near: APART.near });
    assert(await kept(), 'the join form was drawn again');
    assert.equal(await p.inputValue('.codein'), 'ABCD');
    assert.equal(await p.inputValue('[aria-label="Your name"]'), 'Grandma');

    // ---- anything we haven't listed does draw the page again: a new control can't be forgotten
    await begin({ ...base });
    await p.show({ ...base, brandNew: { some: 'control' } });
    assert(!(await kept()), 'a new control would never appear');
    // One without a row in CONTROLS, such as a pack's whose script isn't there yet, is left out. With one it's there, below what we know.
    const mixed = { ...base, title: 'New', brandNew: { some: 'control' }, options: [{ label: 'Yes', pick: 0 }] },
      drawn = () => p.evaluate(() => document.getElementById('main').innerText.split(/\s+/).join());
    await p.show(mixed);
    assert.equal(await drawn(), 'New,Yes');
    await p.evaluate(() => {
      CONTROLS.brandNew = { form: (m, value) => m.appendChild(document.createElement('p')).append(value.some) };
    });
    await p.show({ ...mixed, title: 'Newer' });
    assert.equal(await drawn(), 'Newer,Yes,control');
    assert.equal(await p.evaluate(v => todoOf(v), mixed), 'options,brandNew New');
    await bringTo(p, 'play'); // the controls of packs
    assert.equal(await p.evaluate(v => todoOf(v), { ...base, poker: { hole: [] }, buttons: [{}] }), '');
    await begin({ ...base, drawing: [{ c: 1, p: [0, 0, 1000, 1000] }] });
    const picture = () => p.evaluate(() => document.querySelector('.thumb').toDataURL());
    const first = await picture();
    await p.show({ ...base, drawing: [{ c: 1, p: [0, 1000, 1000, 0] }] });
    assert.notEqual(await picture(), first, 'the drawing before this one');
    // The same things in another order, or an empty field more, are nothing new.
    await begin({ ...base, note: 'a', options: [{ label: 'Yes', pick: 0 }] });
    await p.show({ options: [{ label: 'Yes', pick: 0 }], news: null, note: 'a', ...base });
    assert(await kept());

    // ---- every game: while a control is the same, it's never drawn again, whatever changed around it
    const held = {};
    for (const [who, views] of Object.entries(seen)) {
      const { again, counts } = await p.evaluate(views => {
        const again = [],
          counts = {};
        let was = {};
        window.show({ me: views[0].me, title: 'Nothing yet' });
        for (const v of views) {
          window.show(v);
          const now = {};
          for (const [k, q] of [
            ['stick', '.stick:not(.swipe)'],
            ['swipe', '.swipe'],
            ['tap', '.tap'],
            ['draw', 'canvas.pad'],
            ['input', 'textarea'],
            ['map', 'canvas.map'],
            ['sling', 'canvas.sling'],
            ['paper', 'canvas.paper'],
          ]) {
            if (!v[k]) continue;
            now[k] = { json: JSON.stringify(v[k]), e: document.querySelector(q) };
            if (!now[k].e) again.push(k + ' isn’t there');
            if (!was[k] || was[k].json !== now[k].json) continue;
            counts[k] = (counts[k] || 0) + 1;
            if (was[k].e !== now[k].e) again.push(k + ' was drawn again, at "' + v.title + '"');
          }
          was = now;
        }
        return { again, counts };
      }, views);
      problems.push(...again.map(x => who + ': ' + x));
      for (const k in counts) held[k] = (held[k] || 0) + counts[k];
    }
    console.log('updates with the same control up:', JSON.stringify(held));
    assert(held.stick > 20 && held.swipe > 5 && held.tap > 5 && held.paper > 20, 'too few updates to say anything'); // how many of the others is up to chance
    assert.deepEqual([...new Set(problems)], []);
  },
  { secs: 100 }
);
