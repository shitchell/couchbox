// Reading and writing the files that hold our state, so that nothing is lost when something goes wrong: a full disk, a crash
// halfway, a damaged file.
const fs = require('fs');
const REST = 5000; // after a failure, leave that file alone for this long: a full disk isn't empty again a moment later
const resting = new Map(); // file -> until when
const complain = (what, file, e) =>
  console.log(new Date().toISOString().slice(11, 19), '!!', what, file + ':', e.message);

// text can be bytes too. The old file stays whole until the new one is complete. Returns whether it worked, and never throws:
// whoever calls this keeps what it has and tries again later.
exports.writeSafely = (file, text) => {
  if (Date.now() < resting.get(file)) return false;
  try {
    fs.writeFileSync(file + '.tmp', text);
    fs.renameSync(file + '.tmp', file);
    resting.delete(file);
    return true;
  } catch (e) {
    resting.set(file, Date.now() + REST);
    complain('couldn’t save', file, e);
    try {
      fs.rmSync(file + '.tmp', { force: true }); // half a file takes space too
    } catch {
      // it stays, then
    }
    return false;
  }
};
// What's in a JSON file, or undefined if there is none. good(value) says whether it's what we expect. A file that's there but no
// good is put aside as FILE.damaged, for a person to look at, as we'd write over it otherwise.
exports.readJson = (file, good = () => true) => {
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (good(value)) return value;
    throw Error('not what it should be');
  } catch (e) {
    if (e.code === 'ENOENT') return undefined;
    let aside = file + '.damaged';
    for (let n = 2; fs.existsSync(aside); n++) aside = file + '.damaged' + n;
    complain('can’t read, kept as .damaged:', file, e);
    try {
      fs.renameSync(file, aside);
    } catch (e) {
      complain('couldn’t put aside', file, e);
    }
    return undefined;
  }
};
exports.isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
