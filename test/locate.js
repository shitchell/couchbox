// Host sets the location on their phone, then a live map + photo download. Uses a neutral test town (Athens, GA).
const { assert, browserTest, choose, ipService, join, sleep } = require('./helpers'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
ipService({ city: 'Testville', region: 'Nowhere', country_code: 'US', latitude: 1, longitude: 2 }).then(guesser =>
  browserTest(
    async ({ server, phone, bot }) => {
      await join(phone, 'Mom');
      const views = [],
        other = bot('Bot', v => views.push(v));
      await sleep(400);
      await choose(phone, 'Pin Drop');
      await phone.waitForSelector('text=Parks & fun').catch(() => {});
      if (await phone.$('text=Let’s go!')) {
        await phone.click('text=Hard');
        await phone.click('text=Let’s go!');
        await sleep(300);
        await phone.click('text=Skip ahead');
      }
      await phone.waitForSelector('text=Where are you?');
      assert(!views.some(v => v.locate), 'only the host sets the location');
      await phone.waitForSelector('button:has-text("Use Testville, Nowhere")', { timeout: 15000 });
      other.say({ t: 'geo', lat: 1, lon: 1, r: 4 });
      await sleep(300);
      assert(!/geo/.test(server.log()), 'non-host changed location');
      await phone.fill('input', 'Athens, GA');
      await phone.click('text=Use this place');
      const t = Date.now();
      await phone.waitForSelector('canvas.map', { timeout: 45000 });
      console.log('back in game with a map after', (Date.now() - t) / 1000 + 's');
      // The canvas comes first, and the map is downloaded and drawn after that.
      const colors = () =>
        phone.evaluate(() => {
          const v = document.querySelector('canvas.map'),
            d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data,
            s = new Set();
          for (let i = 0; i < d.length; i += 40) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
          return s.size;
        });
      let c;
      for (let i = 0; (c = await colors()) <= 6 && i < 50; i++) await sleep(200);
      console.log('map colors drawn:', c);
      assert(c > 6);
    },
    {
      env: { BETS: '0', IP_LOOKUP: guesser.url, GEO_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-nomap-')) },
      secs: 85,
    }
  )
);
