// Usage: node test/ui.js <game>. A TV, two real phone pages and ten wordy bots play it through at speed,
// checking that nothing spills off any screen and that unsent text survives a reload.
const { assert, browserTest, choose, crookedRows, join, PHONE, shot, sleep, TOWN } = require('./helpers');
const { games } = require('./games'),
  randomly = require('../bots/random'),
  id = process.argv[2];
assert(Object.hasOwn(Object(games), id), 'usage: node test/ui.js ' + Object.keys(games).join('|'));
const BOTS = +process.env.BOTS || 10,
  WORDY = ' a really wordy answer that just keeps rambling on and on until it hits the limit okay',
  FOLD = PHONE.viewport.height - 60; // where the bar starts
let n = 0; // makes every answer and choice different

// What a bot does with each kind of screen.
function botPlay(v, ws) {
  const act = a => ws.say({ t: 'act', a });
  if (v.stick && !ws.rolling)
    ws.rolling = setInterval(() => {
      const a = Math.random() * 2 * Math.PI;
      ws.say({ t: 'j', x: Math.cos(a), y: Math.sin(a) });
      ws.say({ t: 'j', d: 1 });
    }, 200);
  if (v.swipe && !ws.swiping)
    ws.swiping = setInterval(() => {
      const k = Math.floor(Math.random() * 4);
      ws.say({ t: 'j', x: [1, 0, -1, 0][k], y: [0, 1, 0, -1][k] });
    }, 200);
  if (v.tap && !ws.tapping)
    ws.tapping = setInterval(() => ws.view.tap && ws.say({ t: 'j', tap: 1, k: ws.view.tap.key, ms: 300 }), 300);
  const answer = () => {
    if (v.paper) randomly({ v, name: 'Bot', send: ws.say });
    if (v.input) act({ key: v.input.key, text: (n++ + WORDY).slice(0, 80) });
    if (v.draw) act({ key: v.draw.key, drawing: [{ c: 1, p: [10, 10, 500, 900, 990, 20] }] });
    if (v.map) act({ n: v.map.n, pin: [((n++ * 777) % 8000) - 4000, ((n * 1333) % 8000) - 4000] });
    if (v.poker && v.poker.turn) act({ k: v.poker.turn.k, do: n++ % 6 ? 'call' : 'raise', to: v.poker.turn.min });
    if (v.sling) {
      const a = -Math.PI * Math.random();
      act({ fire: 1, k: v.sling.k, weapon: v.sling.weapons[n++ % 5].id, x: Math.cos(a) * 0.7, y: Math.sin(a) * 0.7 });
    }
    if (v.options) {
      const open = v.options.filter(o => !o.mine),
        o = open[n++ % open.length];
      act({ pick: o.pick, q: o.q });
    }
  };
  setTimeout(answer, v.poker || v.paper ? 90 : 900); // these wait for each player in turn
}

browserTest(
  async ({ open, tv, phone, bot, code, state }) => {
    const problems = new Set(),
      shots = new Set(),
      did = {};
    let smallest = 1;
    const aboveFold = (box, what) => box && box.y + box.height > FOLD && problems.add(what + ' is below the fold');
    const drag = async (p, from, to) => {
      await p.mouse.move(...from);
      await p.mouse.down();
      await p.mouse.move(...to, { steps: 4 });
    };
    // What a person does with each kind of screen: the first selector found wins.
    const touch = {
      textarea: async p => {
        const text = 'typed ' + n++;
        await p.fill('textarea', text, { timeout: 500 });
        if (!did.textarea) {
          await p.reload();
          await p.waitForSelector('textarea', { timeout: 1500 });
          if ((await p.inputValue('textarea')) !== text) problems.add('a reload lost the draft');
        }
        await p.click('text=Send', { timeout: 500 });
      },
      'input[placeholder^="Town"]': p => p.evaluate(m => net.send(m), TOWN), // where are you?
      '.picks': async p => {
        await p.click('.picks button', { timeout: 500 });
        await p.click('#main > button:not(.switch)', { timeout: 500 });
      },
      '.call': async p => {
        const buttons = await p.$$('#main button'),
          bet = buttons[buttons.length - 2]; // the last one hides your cards
        aboveFold(await bet.boundingBox(), 'the bet button');
        if (n++ % 3 && (await p.$('.presets'))) {
          await p.click('.presets button >> nth=' + (n % 3), { timeout: 300 });
          await bet.click({ timeout: 300 });
        } else await p.click('.call', { timeout: 300 });
      },
      '.sling': async (p, box) => {
        aboveFold(await (await p.$('.fire')).boundingBox(), 'the fire button');
        await p.click('.arms button:not([disabled]) >> nth=' + (n++ % 3), { timeout: 300 });
        await drag(p, [box.x + 180, box.y + 60], [box.x + 120 + (n % 90), box.y + 150]);
        await p.mouse.up();
        await p.click('text=FIRE!', { timeout: 400 });
      },
      'canvas.map': async (p, box) => {
        aboveFold(await (await p.$('.mapwrap + button')).boundingBox(), 'the lock-in button');
        await p.touchscreen.tap(box.x + 60 + ((n++ * 37) % 200), box.y + 60 + ((n * 53) % 200));
        await p.click('text=Lock it in', { timeout: 500 });
      },
      '.paper': async (p, box) => {
        aboveFold(await (await p.$('.guns')).boundingBox(), 'the buttons');
        await drag(p, [box.x + 180, box.y + 60], [box.x + 100 + (n++ % 160), box.y + 150]);
        await p.mouse.up();
      },
      '.swipe': async (p, box) => {
        aboveFold(box, 'the swipe pad');
        await drag(p, [box.x + 150, box.y + 150], [box.x + 150 + (n++ % 2 ? 60 : -60), box.y + 150]);
        await p.mouse.up();
      },
      '.tap': async (p, box) => {
        aboveFold(box, 'the big button');
        await p.touchscreen.tap(box.x + 40 + ((n++ * 37) % 250), box.y + 40 + ((n * 53) % 300));
      },
      '.stick': async (p, box) => {
        const dash = await p.$('.second');
        if (dash) aboveFold(await dash.boundingBox(), 'the dash button');
        await drag(p, [box.x + 80, box.y + 100], [box.x + 140, box.y + 100]);
        await sleep(150);
        const { g } = state();
        if (g && g.b && Object.values(g.b).some(b => b.ix === 1 && b.iy === 0)) did.steered = (did.steered || 0) + 1;
        await p.mouse.up();
      },
      'canvas.pad': async (p, box) => {
        aboveFold(await (await p.$('.tools')).boundingBox(), 'the drawing tools');
        await drag(p, [box.x + 40, box.y + 40], [box.x + 200, box.y + 250]);
        await p.mouse.up();
        await p.click('text=Done!', { timeout: 500 });
      },
      '.opt:not([disabled])': p => p.click('.opt:not([disabled])', { timeout: 500 }),
    };
    async function play(p) {
      for (const selector of Object.keys(touch)) {
        const found = await p.$(selector);
        if (!found) continue;
        try {
          const box = await found.boundingBox();
          if (box) await touch[selector](p, box);
          did[selector] = (did[selector] || 0) + 1;
        } catch (e) {
          // the game moved on while we were busy with it
          if (!/Timeout|of null|of undefined|not attached/.test(e.message)) throw e;
        }
        return;
      }
    }
    // Everything on the TV has to fit, whatever people type.
    async function checkTv() {
      const r = await tv.evaluate(() => {
        const spills = [],
          main = document.getElementById('main'),
          box = main.getBoundingClientRect(),
          has = s => !!document.querySelector(s);
        document.querySelectorAll('#main *:not(.bit), .chip, #foot, #kicker').forEach(e => {
          const b = e.getBoundingClientRect();
          if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.top < -1 || b.left < -1)
            spills.push('off the screen: ' + (e.className || e.tagName));
        });
        for (const e of main.children) {
          const b = e.getBoundingClientRect(),
            by = Math.round(Math.max(b.bottom - box.bottom, box.top - b.top));
          if (e.className !== 'bit' && by > 2) spills.push('spills by ' + by + ': ' + e.className);
        }
        return {
          spills,
          kicker: document.getElementById('kicker').textContent,
          scale: parseFloat(document.documentElement.style.fontSize) || 1,
          look: [main.className.trim(), document.querySelectorAll('.opt').length]
            .concat(['.table', '.seat.win', '.arena', '.photo', 'canvas.map', '.row', '.line'].filter(has))
            .join('-')
            .replace(/[^\w-]+/g, ''),
        };
      });
      smallest = Math.min(smallest, r.scale);
      r.spills.forEach(s => problems.add('TV [' + r.kicker.replace(/\d+/g, '#') + ' ' + r.look + '] ' + s));
      if (shots.has(r.look)) return;
      shots.add(r.look);
      await sleep(100);
      await shot(tv, id + '-' + r.look);
    }

    await join(phone, 'Mom');
    const second = await open(PHONE, '/?c=' + code);
    await join(second, 'Sam');
    for (let i = 0; i < BOTS; i++) bot('Wwwwwwwwww' + i, botPlay);
    await sleep(800);
    await choose(phone, games[id].name);
    const began = Date.now(),
      LONG = id === 'battle' ? 300000 : 150000;
    while (!(await tv.$('.bit'))) {
      if (Date.now() - began > LONG)
        throw Error('never saw a winner. The TV: ' + (await tv.evaluate(() => document.body.innerText)));
      await checkTv();
      for (const p of [phone, second]) {
        await play(p);
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
          problems.add('a phone scrolls sideways');
        for (const row of await crookedRows(p)) problems.add('crooked row, ' + row);
      }
      await sleep(120);
    }
    await checkTv();
    console.log('did', JSON.stringify(did), '| smallest TV text', smallest, '| screens seen', shots.size);
    assert.deepEqual([...problems], []);
  },
  { env: { SPEED: process.env.SPEED || 8 }, secs: id === 'battle' ? 320 : 170 } // twelve people who take turns: 110 to 230 s
);
