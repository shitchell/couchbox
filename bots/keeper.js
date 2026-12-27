// The server's side of the bots that hosts add on their phones: keeps crew.js running while there are any. That's a separate program,
// so a bot that crashes, gets stuck or eats memory can't hurt the games, and it reads the questions afresh each time it starts.
const { fork } = require('child_process'),
  path = require('path');
const REST = 60000, // stop the program after this long without bots
  CHECK = 2000,
  STUCK = 5, // this many checks without a sign of life
  CRASHES = 4, // this many...
  RECENT = 5 * 60000; // ...in this time, and we give up for a while

// address(): where this server is
module.exports = function openKeeper({ address, log }) {
  let crew = null,
    wanted = '[]',
    crashes = [], // when
    silent = 0,
    retry = null,
    rest = null,
    lastProblem = '';
  const works = () => crashes.filter(t => Date.now() - t < RECENT).length < CRASHES;
  const tell = () => crew.connected && crew.send(JSON.parse(wanted));
  function failed(why) {
    crashes = [...crashes.slice(1 - CRASHES), Date.now()];
    log('!! the bots stopped:', why);
    retry = setTimeout(
      () => {
        retry = null;
        start();
      },
      250 * 2 ** crashes.length
    );
  }
  function start() {
    if (crew || retry || wanted === '[]' || !works()) return;
    let mine;
    try {
      mine = fork(path.join(__dirname, 'crew.js'), [address()], { execArgv: ['--max-old-space-size=64'] });
    } catch (e) {
      return failed(e.message); // out of memory, for one
    }
    crew = mine;
    silent = 0;
    mine.on('message', m => {
      silent = 0;
      if (m.left) log(m.left.code, 'a bot left and comes back:', m.left.why);
      if (m.problem && m.problem !== lastProblem) log('!! bot', (lastProblem = m.problem));
    });
    const ended = why => {
      if (crew !== mine) return; // on purpose, or we know
      crew = null;
      failed(why);
    };
    mine.on('exit', (code, signal) => ended(signal || code));
    mine.on('error', e => (mine.pid ? log('!! bots', e.message) : ended(e.message))); // couldn't be told something, or start
    tell();
  }
  function stop() {
    const old = crew;
    crew = null;
    if (old) old.kill('SIGKILL'); // the seats stay theirs: whoever is still wanted comes back
  }
  setInterval(() => {
    if (crew && ++silent > STUCK) crew.kill('SIGKILL'); // counts as a crash
  }, CHECK).unref();
  return {
    works,
    // list: see arrange() in crew.js. Called all the time.
    want(list) {
      const json = JSON.stringify(list);
      if (json !== wanted) {
        wanted = json;
        clearTimeout(rest);
        if (json === '[]') rest = setTimeout(stop, REST).unref();
        if (crew) tell();
      }
      start();
    },
    // After a change in games/: with the new questions and rules.
    restart() {
      crashes = [];
      clearTimeout(retry);
      retry = null;
      stop();
      start();
    },
  };
};
