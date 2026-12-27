// Draws the app's icons in public/ again, after a change here: node test/draw-icons.js. Our own ghost, on a couch.
const { chromium } = require('playwright-core'),
  { findChrome, ROOT } = require('./helpers'),
  { ghost } = require('../public/avatars'),
  css = require('../css'),
  fs = require('fs'),
  path = require('path');
const vars = css.read(fs.readFileSync(path.join(ROOT, 'public/vars.css'), 'utf8'), () => {}),
  v = name => vars.get('--' + name);
// 100 x 100. size: of the picture in it; round: of the corners
const icon = (size, round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${round}" fill="${v('page')}"/>
  <g transform="translate(50 50) scale(${size}) translate(-50 -51)">
    <rect x="17" y="34" width="66" height="40" rx="12" fill="#e0ac00"/>
    <g transform="translate(26 15) scale(2)" fill="${v('text')}">${ghost.replace('class="k"', `fill="${v('page')}"`)}</g>
    <path fill="${v('accent')}" d="M14 46a8 8 0 0 1 16 0v11h40V46a8 8 0 0 1 16 0v26a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z"/>
    <path fill="${v('accent')}" d="M22 78h8v8h-8zM70 78h8v8h-8z"/>
  </g>
</svg>`;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] }),
    page = await browser.newPage();
  for (const [name, pixels, size, round] of [
    ['icon-192', 192, 1.08, 20],
    ['icon-512', 512, 1.08, 20],
    ['icon-maskable', 512, 0.86, 0], // Android cuts it to any shape, but keeps a circle of 80% of its width
    ['icon-apple', 180, 1, 0], // iPhones round the corners themselves
  ]) {
    await page.setViewportSize({ width: pixels, height: pixels });
    await page.setContent('<style>body{margin:0}svg{display:block;width:100vw}</style>' + icon(size, round));
    await page.screenshot({ path: path.join(ROOT, 'public', name + '.png'), omitBackground: true });
  }
  await browser.close();
})();
