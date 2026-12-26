// The join page: code appears when the TV opens, can be deleted and replaced, and never overwrites what you typed or scanned.
const { assert, browserTest, PHONE, shot, sleep, TV } = require('./helpers');
browserTest(async ({ open, code, tv: first }) => {
  await first.close(); // start with no TV on the network
  await sleep(300);
  const visit = async query => {
      const p = await open(PHONE, '/' + (query || ''));
      await p.waitForSelector('.codein');
      return p;
    },
    val = p => p.inputValue('.codein');
  const early = await visit(),
    typing = await visit(),
    scanned = await visit('?c=QQQQ');
  assert.equal(await val(early), '');
  await typing.fill('.codein', 'AB');
  await early.fill('input:not(.codein)', 'Half a na');
  const tv = await open(TV, '/tv');
  await tv.waitForSelector('.code');
  await sleep(400);
  assert.equal(await val(early), code);
  assert(await early.isVisible('text=Found a game on your network!'));
  assert.equal(await early.inputValue('input:not(.codein)'), 'Half a na', 'name wiped');
  assert.equal(await val(typing), 'AB', 'overwrote typing');
  assert.equal(await val(scanned), 'QQQQ', 'overwrote a scanned code');
  const p = await visit();
  await sleep(300);
  assert.equal(await val(p), code);
  await shot(p, 'nearby');
  await p.fill('.codein', '');
  await sleep(500);
  assert.equal(await val(p), '', 'came back after deleting');
  await p.fill('.codein', 'ZZZZ');
  await p.fill('input:not(.codein)', 'Mom');
  await p.tap('text=Join');
  await p.waitForSelector('text=Wrong code');
  assert.equal(await val(p), 'ZZZZ');
  await early.tap('text=Join');
  await early.waitForSelector('text=You’re in!');
});
