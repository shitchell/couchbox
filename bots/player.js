// One bot: notices when its phone asks something, waits about as long as a person would, and lets a brain answer.
//
// A brain is one file in brains/ (listed in brains/index.js) and looks only at what the screens show.
//   games      the ids of the games it plays: it's only asked in those
// And any of:
//   asks(b)    a key that is different for every question (undefined: nothing for me to do here)
//   delay      [least, most] seconds to "think", or a function of b returning that
//   answer(b)  one message to send, or a list, or nothing. Asked again if the question is still up a while later, or the server
//              refused it: b.tries says how often that has happened and b.refused why
//   claude(b)  {prompt, image, read(text)} for the opt-in Claude brain; read turns the reply into what answer() returns, or null
//   steers(b)  true while a joystick, swipe pad or big button is mine
//   steer(b)   about 15 times a second: {x, y}, {d: 1} for the button beside it, {tap: 1} to press, a list of those, or nothing to carry on
// b:
//   v          this phone's screen; board.v the TV's screen, board.f its newest frame, board.at when that arrived (Date.now)
//   game       the id of the game that's on, or null
//   me         {id, name, ...}; mem an object that is emptied for every new game
//   skill      0 to 1; chance(p) and pick(list); speed (tests run the clock faster); left() seconds on the clock
//   send(m)    for anything unusual
const connect = require('./client'),
  random = require('./random'),
  brains = require('./brains'),
  room = require('./brains/room');
const STEER = 66, // ms
  AGAIN = 5, // seconds before asking again about a question that's still up
  TRIES = 6,
  THINK = [1.5, 5],
  LATEST = 0.7; // never use more than this much of the clock
// Is there a control on which the same move twice counts twice?
const counts = v => Object.keys(random.THUMBS).some(k => v[k] && random.THUMBS[k].again);

// options: {url, code, name (or me, see client.js), board, skill (0-1, or 'random'), speed, claude, jumpIn, on: {joined, error(text), gone(reason), problem(error)}}
module.exports = function createPlayer({
  url,
  code,
  name,
  me,
  board,
  skill = 0.6,
  speed = 1,
  claude,
  jumpIn = false,
  on = {},
}) {
  let key = null,
    timer = null,
    game,
    lastPush = '',
    lastProblem = '';
  // A mistake in one brain mustn't take the others down, or go by unnoticed.
  function safely(fn) {
    try {
      return fn();
    } catch (e) {
      if (e.stack !== lastProblem && on.problem) on.problem(e);
      lastProblem = e.stack;
    }
  }
  const b = {
    board,
    skill,
    speed,
    jumpIn,
    mem: {},
    tries: 0,
    refused: null,
    chance: p => Math.random() < p,
    pick: list => list[Math.floor(Math.random() * list.length)],
    left: () => {
      const { deadline, now } = client.m;
      return deadline ? Math.max(0, ((deadline - now - (Date.now() - b.seen)) / 1000) * speed) : Infinity;
    },
    send: m => client.send(m),
  };
  const client = connect({
    url,
    code,
    name,
    me,
    bot: true,
    on: {
      joined(me) {
        b.me = me;
        if (on.joined) on.joined(me);
      },
      view(m) {
        b.v = m.v;
        b.game = m.game;
        b.me = client.me;
        b.seen = Date.now();
        if (m.uid !== game) {
          game = m.uid;
          b.mem = {};
        }
        if (skill === 'random' && !m.paused) random(client, speed);
        look();
      },
      error(text) {
        if (!client.me) return on.error && on.error(text);
        b.refused = text;
        if (key && b.tries) wait([0.5, 2]);
      },
      gone(reason) {
        stop();
        if (on.gone) on.gone(reason);
      },
    },
  });

  const asking = () => {
    if (!b.v || client.m.paused) return null;
    for (const brain of skill === 'random' ? [room] : brains.of(b.game)) {
      const k = brain.asks && safely(() => brain.asks(b));
      if (k) return { brain, key: k };
    }
    return null;
  };
  // Called for every change on our phone or the TV.
  function look() {
    if (!b.v || client.closed) return;
    if (!client.m.paused && skill !== 'random') safely(() => room.extras(b));
    const q = asking();
    if ((q && q.key) === key) return;
    key = q && q.key;
    clearTimeout(timer);
    if (!q) return;
    b.tries = 0;
    b.refused = null;
    const { delay = THINK } = q.brain;
    wait(typeof delay === 'function' ? delay(b) : delay);
    if (claude && q.brain.claude) b.reply = claudeSays(q);
    else b.reply = null;
  }
  function wait([least, most]) {
    clearTimeout(timer);
    const secs = Math.min(least + Math.random() * (most - least), b.left() * LATEST);
    timer = setTimeout(answer, (secs * 1000) / speed);
  }
  // Starts thinking right away, so a slow reply is hidden in the time a person would take anyway.
  async function claudeSays({ brain }) {
    try {
      const q = brain.claude(b);
      if (!q) return null;
      const text = await claude.ask(q.prompt, { image: q.image, ms: (Math.min(40, b.left() * 0.85) * 1000) / speed });
      return text ? q.read(text) : null;
    } catch {
      return null; // not in the shape we asked for: the ordinary brain takes over
    }
  }
  async function answer() {
    const mine = key;
    let m = b.tries ? null : await b.reply;
    const q = asking();
    if (client.closed || !q || q.key !== mine || key !== mine) return;
    m = m || safely(() => q.brain.answer(b));
    b.tries++;
    if (b.tries < TRIES) wait([AGAIN, AGAIN]);
    for (const x of [].concat(m || [])) client.send(x);
  }
  const steering = setInterval(
    () => {
      if (!b.v || !client.m || client.m.paused || skill === 'random') return;
      const brain = brains.of(b.game).find(x => x.steers && safely(() => x.steers(b)));
      if (!brain) {
        lastPush = '';
        return;
      }
      for (const push of [].concat(safely(() => brain.steer(b)) || [])) {
        const json = JSON.stringify(push);
        if (json === lastPush && !push.d && !counts(b.v)) continue;
        if (!push.d) lastPush = json;
        client.send({ t: 'j', ...push });
      }
    },
    Math.max(15, STEER / speed)
  );
  function stop() {
    clearInterval(steering);
    random.stop(client);
    clearTimeout(timer);
    client.close();
  }
  return {
    client,
    look,
    stop, // just disconnect: the seat stays ours
    // Leave like a person: get up from the game, so nobody waits for us.
    leave() {
      const up = b.v && b.v.you && b.v.you.sit.label === 'Leave game';
      if (up) client.send({ t: 'sit' });
      stop();
    },
  };
};
