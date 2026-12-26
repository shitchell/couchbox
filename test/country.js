// Guessing a country from a phone's network: what gets asked, how often, and what's kept. Never asks a real service.
const { assert, ipService, run, startServer, until } = require('./helpers'),
  { network } = require('../net'),
  createCountries = require('../geo/country'),
  WebSocket = require('ws'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
const MINUTE = 60000,
  DAY = 24 * 60 * MINUTE,
  realNow = Date.now;
let ahead = 0;
Date.now = () => realNow() + ahead;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-country-'));
let files = 0;
const newFile = () => path.join(dir, ++files + '.json');

// answer(address): a country, or null, or an error thrown. country.of(address) is what a phone there would get.
function world(answer, file = newFile()) {
  const asked = [],
    look = createCountries(file, async ip => {
      asked.push(ip);
      return answer(ip);
    });
  return { file, asked, of: ip => look(network(ip)), saved: () => fs.readFileSync(file, 'utf8') };
}

async function remembering() {
  const w = world(() => 'PH');
  // Only the start of an address is asked about or kept, and a network is asked about once, also at the same moment.
  assert.deepEqual(await Promise.all(['203.0.113.77', '203.0.113.78', '203.0.113.77'].map(w.of)), ['PH', 'PH', 'PH']);
  assert.equal(await w.of('::ffff:203.0.113.99'), 'PH');
  assert.deepEqual(w.asked, ['203.0.113.0']);
  await Promise.all(['2001:db8:1:6a0:aaaa:bbbb:cccc:dddd', '2001:db8:1:7::1'].map(w.of));
  assert.deepEqual(w.asked.splice(0), ['203.0.113.0', '2001:db8:1::']);
  assert.deepEqual(Object.keys(JSON.parse(w.saved())), ['203.0.113.0/24', '2001:db8:1::/48']);
  assert(!/113\.7|6a0|aaaa/.test(w.saved()), w.saved());

  // The server's own network: asked without an address.
  assert.deepEqual(await Promise.all(['192.168.1.5', '10.0.0.7', '::1'].map(w.of)), ['PH', 'PH', 'PH']);
  assert.deepEqual(w.asked.splice(0), ['']);
  // Tailscale, or nothing at all: can't be looked up.
  for (const ip of ['100.64.0.1', '100.101.102.103', 'junk', '', undefined]) assert.equal(await w.of(ip), null);
  assert.deepEqual(w.asked, []);

  // Another run knows the same. Our own network is asked about again the next day, others after months.
  const later = world(() => 'JP', w.file);
  ahead += DAY - MINUTE;
  assert.deepEqual([await later.of('10.0.0.1'), await later.of('203.0.113.1')], ['PH', 'PH']);
  assert.deepEqual(later.asked, []);
  ahead += 2 * MINUTE;
  assert.deepEqual([await later.of('10.0.0.1'), await later.of('203.0.113.1')], ['JP', 'PH']);
  ahead += 90 * DAY;
  assert.equal(await later.of('203.0.113.1'), 'PH');
  assert.deepEqual(later.asked.splice(0), ['']);
  ahead += 90 * DAY;
  assert.equal(await later.of('203.0.113.1'), 'JP');
  assert.deepEqual(later.asked, ['203.0.113.0']);
}

async function keeping() {
  for (const damaged of [
    '',
    '{"203.0.113.0/24":["PH",17',
    'null',
    '[]',
    '{"203.0.113.0/24":null}',
    '{"203.0.113.0/24":["<b>",1]}',
  ]) {
    const file = newFile();
    fs.writeFileSync(file, damaged);
    const w = world(() => 'CA', file);
    assert.equal(await w.of('203.0.113.1'), 'CA', damaged);
    assert.equal(JSON.parse(w.saved())['203.0.113.0/24'][0], 'CA');
  }
  // Full: the one learned longest ago makes room.
  const file = newFile(),
    name = i => '20.' + (i >> 8) + '.' + (i & 255) + '.0/24',
    full = Array.from({ length: 5000 }, (_, i) => [name(i), ['US', Date.now()]]);
  fs.writeFileSync(file, JSON.stringify(Object.fromEntries(full)));
  const w = world(() => 'MX', file);
  await w.of('203.0.113.1');
  const kept = Object.keys(JSON.parse(w.saved()));
  assert.equal(kept.length, 5000);
  assert(kept.includes('203.0.113.0/24') && !kept.includes(name(0)) && kept.includes(name(1)));
  // A disk that can't be written to doesn't lose the answer.
  const lost = world(() => 'MX', path.join(dir, 'no such folder', 'x.json'));
  assert.deepEqual([await lost.of('203.0.113.1'), await lost.of('203.0.113.1'), lost.asked.length], ['MX', 'MX', 1]);
}

async function failing() {
  const offline = () => {
    throw Error('no internet');
  };
  for (const fail of [() => null, () => 'Nowhere', offline]) {
    let works = false;
    const w = world(() => (works ? 'AU' : fail())),
      ask = async (ip = '203.0.113.1') => {
        const before = w.asked.length;
        return [await w.of(ip), w.asked.length - before];
      };
    assert.deepEqual(await ask(), [null, 1]);
    assert.deepEqual(await ask(), [null, 0], 'asked again right away');
    if (fail === offline) assert.deepEqual(await ask('198.51.100.1'), [null, 0], 'the service needs a rest');
    ahead += fail === offline ? 2 * MINUTE : 0;
    assert.deepEqual(await ask('198.51.100.1'), [null, 1], 'one that nobody knows holds up the others');
    ahead += fail === offline ? 0 : 2 * MINUTE;
    // How long until it's asked again: longer each time, and never more than a day.
    const waits = [];
    for (let i = 0; i < 10; i++) {
      let minutes = i ? 0 : 2;
      while (!(await ask())[1]) {
        minutes++;
        ahead += MINUTE;
      }
      waits.push(minutes);
    }
    assert.deepEqual(waits, [10, 20, 40, 80, 160, 320, 640, 1280, 1440, 1440]);
    works = true;
    ahead += DAY;
    assert.deepEqual(await ask(), ['AU', 1]);
    assert.deepEqual(await ask(), ['AU', 0]);
    // An old answer beats none.
    works = false;
    ahead += 200 * DAY;
    assert.deepEqual(await ask(), ['AU', 1]);
    assert.deepEqual(await ask(), ['AU', 0]);
  }
}

async function crowds() {
  // One question at a time, and no endless line: the rest hear "don't know" at once.
  let open,
    busy = 0,
    most = 0;
  const gate = new Promise(r => (open = r));
  const w = world(async () => {
    most = Math.max(most, ++busy);
    await gate;
    busy--;
    return 'IE';
  });
  let answered = 0;
  const all = Array.from({ length: 300 }, (_, i) =>
    w.of('20.0.' + (i % 250) + '.' + (i % 7)).then(x => (answered++, x))
  );
  await until(() => answered, 'the rest');
  assert(answered >= 200 && w.asked.length === 1, answered + ' answered, asked ' + w.asked.length);
  open();
  const got = await Promise.all(all);
  assert.equal(most, 1);
  assert.equal(w.asked.length, 50);
  assert.equal(got.filter(x => x === 'IE').length, 50 + 50); // 250 to 299 are in the same networks as 0 to 49
  assert.equal(await w.of('20.0.200.1'), 'IE', 'there is room again');
  // When the first one fails, those in line don't all go on to try.
  const down = world(() => {
    throw Error('no internet');
  });
  await Promise.all(Array.from({ length: 30 }, (_, i) => down.of('20.0.' + i + '.1')));
  assert.equal(down.asked.length, 1);
}

async function wholeServer(cleanup) {
  const geoDir = path.join(dir, 'geo'),
    config = path.join(dir, 'config.json'),
    service = await ipService({ country_code: 'PH' }, 1500);
  cleanup.push(service.stop);
  fs.writeFileSync(config, '{"url":"https://games.example.com","trustProxy":true}');
  const server = await startServer({ IP_LOOKUP: service.url, GEO_DIR: geoDir, CONFIG: config });
  cleanup.push(server.stop);
  const code = await server.openRoom();
  const phone = (name, ip) => {
    const ws = new WebSocket('ws://127.0.0.1:' + server.port, { headers: ip ? { 'x-forwarded-for': ip } : {} });
    ws.on('error', () => {});
    ws.on('open', () => ws.send(JSON.stringify({ t: 'join', name, code })));
    ws.on('message', d => {
      const m = JSON.parse(d);
      if (m.t === 'view' && m.v.me) ws.joined = true;
    });
    return ws;
  };
  const player = name => server.state().players.find(p => p.name === name);
  const ann = phone('Ann', '203.0.113.77'),
    bob = phone('Bob', '203.0.113.78'),
    cy = phone('Cy');
  await until(() => ann.joined && bob.joined && cy.joined && service.asked.length, 'the phones');
  for (const name of ['Ann', 'Bob', 'Cy']) assert(!player(name).guess, 'joining waited for the lookup');
  await until(() => ['Ann', 'Bob', 'Cy'].every(name => player(name).guess === 'PH'), 'the guesses');
  assert.deepEqual(service.asked.sort(), ['/', '/203.0.113.0']);
  const saved = fs.readFileSync(path.join(geoDir, 'countries.json'), 'utf8');
  assert.deepEqual(Object.keys(JSON.parse(saved)).sort(), ['203.0.113.0/24', 'lan']);
  assert(!/203\.0\.113\.7/.test(saved + server.log() + JSON.stringify(server.state())), 'an address was kept');
  for (const url of ['/geo/countries.json', '/countries.json'])
    assert.equal((await fetch(server.url + url)).status, 404, url);
  assert(!server.log().includes('!!'), server.log());
}

run(async cleanup => {
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  await remembering();
  await keeping();
  await failing();
  await crowds();
  ahead = 0;
  await wholeServer(cleanup);
});
