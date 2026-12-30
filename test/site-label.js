// SITE_LABEL: a word that tells a second site from the real one, on the TV, in the phone's menu and in the names. Without it, nothing.
const { assert, browserTest, join, spills, startServer } = require('./helpers');
const word = (page, q, pseudo) =>
  page.evaluate(([q, p]) => getComputedStyle(document.querySelector(q), p).content, [q, pseudo]);
browserTest(
  async ({ server, tv, phone }) => {
    assert.equal(
      await tv.evaluate(() => getComputedStyle(document.documentElement, '::after').content),
      '"dev b"',
      'only plain letters'
    );
    assert.equal(await tv.title(), 'Couchbox dev b TV');
    assert.equal(await phone.title(), 'Couchbox dev b');
    const [size, top] = await tv.evaluate(() => [
      parseFloat(getComputedStyle(document.documentElement, '::after').height),
      document.querySelector('#top').getBoundingClientRect().top,
    ]);
    assert(size > 0 && size <= top + 0.5, 'it covers the top line: ' + size + ' and ' + top);
    await join(phone, 'Mom');
    await phone.tap('#me');
    assert.deepEqual(await spills(phone), []);
    assert.equal(await phone.textContent('.menu .site'), 'dev b');
    const app = async s => (await fetch(s.url + '/app.webmanifest')).json();
    assert.equal((await app(server)).short_name, 'Couchbox dev b');

    const plain = await startServer();
    try {
      assert.equal((await app(plain)).short_name, 'Couchbox');
      for (const page of ['/', '/tv'])
        assert(!(await (await fetch(plain.url + page)).text()).includes('data-site'), page);
    } finally {
      plain.stop();
    }
  },
  { env: { SITE_LABEL: 'dev "<b>' } }
);
