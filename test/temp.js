// A new folder for a test's files, in TMPDIR. It's gone when the test ends, also when it fails or is stopped. run.js takes away what's left when one
// is killed.
const fs = require('fs'),
  os = require('os'),
  path = require('path');
exports.tempDir = what => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'couchbox-' + what + '-'));
  process.on('exit', () => {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // something in it is still being written
    }
  });
  return dir;
};
// Why nothing can be saved there, or null. A limit for one user doesn't show in the free space, so it really writes something.
exports.noRoom = (dir = os.tmpdir()) => {
  const file = path.join(dir, 'couchbox-room-' + process.pid);
  try {
    fs.writeFileSync(file, Buffer.alloc(5e6));
    return null;
  } catch (e) {
    return 'THE DISK IS FULL: ' + dir + ' has no room for 5 MB (' + e.code + ')';
  } finally {
    fs.rmSync(file, { force: true });
  }
};
// What all tests share, and keeps: the map, and pictures of the screen
exports.shared = name => path.join(process.env.SHARED_TMP || os.tmpdir(), name);
