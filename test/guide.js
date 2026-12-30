// The examples in docs/NEW-GAME.md work: each is played as a draft (the rules part of draft.js).
const { assert, ROOT, run } = require('./helpers'),
  { execFile } = require('child_process'),
  fs = require('fs'),
  os = require('os'),
  path = require('path');
run(async cleanup => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-guide-')),
    text = fs.readFileSync(path.join(ROOT, 'docs/NEW-GAME.md'), 'utf8'),
    games = [...text.matchAll(/```js\n([^]*?)```/g)].map(m => m[1]);
  cleanup.push(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert(games.length >= 5, 'the examples are gone');
  const played = await Promise.all(
    games.map((code, i) => {
      const file = path.join(dir, 'example' + i + '.js');
      fs.writeFileSync(file, code);
      return new Promise(resolve =>
        execFile(
          'node',
          [path.join(__dirname, 'draft.js'), '--rules', file],
          { env: { ...process.env, NO_DRAFTS: '1', ROOMS: dir } },
          (e, out, err) => resolve(e ? /name: '([^']*)'/.exec(code)[1] + ':\n' + out + err : '')
        )
      );
    })
  );
  assert(!played.some(Boolean), played.join('\n'));
}, 200); // 25 s alone, and 80 with everything else going on
