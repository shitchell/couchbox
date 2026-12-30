// Everything the room, the screens and the rest ask a game for, and what goes for a game that doesn't say. So nobody has to look whether
// it's there: c.game.leave(c, p), and that's it. c.game is the game that's on. Its file may have gone since: then it's just this.
// A game has to bring name, rules, start(c), tick(c), tv(c) and phone(c, p) itself. c: see ctx() in room.js.
const nothing = () => {};
exports.DEFAULTS = {
  min: 1, // how many players it needs
  blurb: '',
  rules: [],
  options: null, // what the host can choose before it: setup.js
  frame: null, // frame(c, seconds), about 30 times a second: what moves on the TV. Without it nothing is asked for that often

  // ---- people
  action: nothing, // (c, p, a) they did something on their phone. A text back is shown to them as what's wrong
  input: nothing, // (c, p, m) the same for thumbs: often, and without new screens for everybody
  busy: () => false, // (c) nobody can jump in now, later they can
  join: nothing, // (c, p) somebody jumped in: cards, a turn, a fairer score to start with
  leave: nothing, // (c, p) somebody got up
  ctl: () => [], // (c, p) quiet buttons at the end of their page, below the host's: [{label, send, confirm, off}]. Not with the child lock
  needs: c => c.game.min, // (c) how many players it needs to go on, where that isn't always the same
  playsOut: () => false, // (c) too few of them, but it's nearly over anyway
  onlyToSee: () => [], // (c, p, view) controls in p's view that they can't do anything with right now, by name: small children get a button then

  // ---- points and bets
  round: () => null, // (c) the round people can bet on: betRound() in lib.js
  mayBet: () => true, // (c, p, who) may p bet on them in this round? Not if p can decide it
  atRisk: () => 0, // (c, p) how much of their score they may still lose, so it can't be spent
  ownBank: false, // it's about the bank itself: scores are what somebody won or lost of it
  has: null, // (c, p) what they can spend, where the bank doesn't know: chips on a table
  nobodyWon: () => null, // (c) with no score above 0: the title for the results
  abort: nothing, // (c) it ends in the middle: give back what's on the table
  endNote: () => null, // (c) what "End game" does to the points, if it isn't the usual
  sells: [], // what can be bought in it, for oneself or against others: see shop.js

  brain: null, // brain(kit): how bots play it: see bots/brains/index.js
  answers: {}, // {dig: (value, {act}) => act({ dig: 1 })}: how to press a control that comes with it, for tests and bots. null: only to look at

  // ---- questions
  showing: () => [], // (c, p) which ones they see now, so that they aren't asked again
};
exports.complete = game => {
  const g = { ...game };
  for (const k in exports.DEFAULTS) g[k] = g[k] ?? exports.DEFAULTS[k];
  return g;
};
