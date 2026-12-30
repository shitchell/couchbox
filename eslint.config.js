const js = require('@eslint/js'),
  globals = require('globals');
// Browser files are plain scripts sharing one scope, so each one's top-level names are globals to the others.
const fs = require('fs'),
  shared = { played: 'writable', sent: 'writable' }; // set by test/horn.js and test/swipe.js
for (const f of fs.readdirSync(__dirname + '/public').filter(f => f.endsWith('.js')))
  for (const m of fs.readFileSync(__dirname + '/public/' + f, 'utf8').matchAll(/^(?:function|var) ([\w$]+)/gm))
    shared[m[1]] = 'writable';
// What a pack's scripts have for each other: window.townMap = ...
for (const pack of fs.readdirSync(__dirname + '/packs')) {
  const dir = __dirname + '/packs/' + pack + '/public/';
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.js')) : [])
    for (const m of fs.readFileSync(dir + f, 'utf8').matchAll(/^window\.([\w$]+) = /gm)) shared[m[1]] = 'readonly';
}
// games/when/ is another project's code, and stays as it is there.
module.exports = [
  { ignores: ['node_modules/', 'geo-cache/', 'games/drafts/', 'games/when/'] },
  js.configs.recommended,
  { rules: { 'no-control-regex': 'off', 'no-empty': ['error', { allowEmptyCatch: true }] } },
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  {
    files: ['public/*.js', 'packs/*/public/*.js'], // the TV browser is Chrome 47: ES5 only
    languageOptions: {
      ecmaVersion: 5,
      sourceType: 'script',
      globals: { ...globals.browser, ...shared, PACK: 'readonly' },
    },
    rules: { 'no-redeclare': 'off', 'no-unused-vars': ['error', { vars: 'local', caughtErrors: 'none' }] },
  },
  {
    files: ['public/sw*.js'], // runs beside the pages, and only in browsers that have promises
    languageOptions: { globals: { ...globals.serviceworker, Promise: 'readonly' } },
  },
  {
    files: ['test/*.js'],
    languageOptions: { globals: { ...globals.browser, ...shared } },
    rules: { 'no-unused-vars': 'off' },
  },
];
