// A bad line between pages and a server, as TCP has it: badLine(port) listens on a port of its own and passes everything on.
// line.down = true: nothing gets through, either way. What's sent then is tried again by the sender after 0.2, 0.4, 0.8... seconds, and a new
// connection after 1, 2, 4 and 8, as phones do. So when the line is back, each goes on only at its own next try. line.delay: ms each way.
// line.lose(): the connections there are now go silent for good without either side hearing of it, as when a router forgets them. New ones work.
// Pages can't tell this from the real thing, except that a connection that hangs here has already been taken by the system.
const net = require('net');
module.exports = async function badLine(port) {
  let age = 0; // connections from before the last lose() are lost
  const line = { down: false, delay: 0, opened: 0, lose: () => age++ },
    all = new Set();
  // Calls done() at the first try that gets through.
  const send = (wait, done) => {
    if (!line.down) return setTimeout(done, line.delay);
    setTimeout(send, wait, wait * 2, done);
  };
  const server = net.createServer(a => {
    line.opened++;
    const mine = age;
    const b = new net.Socket();
    for (const s of [a, b]) {
      all.add(s);
      s.on('error', () => {});
      s.on('close', () => all.delete(s));
    }
    // One thing after the other: what's behind a lost packet waits for it
    const pass = (from, to) => {
      const queue = [];
      let busy = false;
      const next = () => {
        if (busy || !queue.length) return;
        busy = true;
        const now = queue.splice(0);
        send(200, () => {
          if (mine === age) for (const x of now) x();
          busy = false;
          next();
        });
      };
      from.on('data', d => (queue.push(() => to.writable && to.write(d)), next()));
      from.on('close', () => (queue.push(() => to.destroy()), next()));
    };
    a.pause();
    // There and back before anything can be said
    send(1000, () =>
      send(1000, () => {
        b.connect(port, '127.0.0.1');
        pass(a, b);
        pass(b, a);
        a.resume();
      })
    );
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  line.port = server.address().port;
  line.stop = () => {
    for (const s of all) s.destroy();
    server.close();
  };
  return line;
};
