// Mind Reader: every bot has made-up but steady opinions, so people can get to know it.
const taste = require('../taste'),
  { isBot } = require('../names'),
  { ask, choice } = require('../claude');
const PERSONAS = [
  'cheerful and always hungry',
  'a planner who makes lists for everything',
  'a homebody who loves quiet evenings',
  'a daredevil who is always late',
  'sentimental, and the first to cry at movies',
  'a show-off with a good heart',
  'dry, clever and a bit lazy',
  'a nature lover who can’t sit still',
];
const persona = name => PERSONAS[Math.floor(taste(name, 'persona') * PERSONAS.length)];
// What this one would answer, whatever order the options are in.
const favorite = (name, options) =>
  options.reduce((a, b) => (taste(name, b.label) > taste(name, a.label) ? b : a), options[0]);
// How often it simply knows what another bot thinks: 16% easy, 39% normal, 62% hard. It guesses the rest.
const KNOWS = 0.65;
function guess(me, about, options, skill, random = Math.random) {
  if (isBot(about) && random() < skill * KNOWS) return favorite(about, options);
  // Nothing on the screens says what a person would pick: no question comes back within a game, and answers to other
  // questions say little about this one. So half the time it goes by its own steady idea of them, or else anything.
  return random() < 0.5 ? favorite(me + ' about ' + about, options) : options[Math.floor(random() * options.length)];
}

const setup = v => (v.picks || []).some(x => x.key === 'cats') && (v.buttons || []).find(x => x.send.a && x.send.a.go),
  aboutMe = v => /about YOU/.test(v.note),
  subject = v => (/^Guess what (.+) will pick$/.exec(v.note) || [])[1];
const act = x => ({ t: 'act', a: { pick: x.pick, q: x.q } });
module.exports = {
  games: ['mindreader'],
  asks({ v }) {
    if (setup(v)) return 'mind setup'; // only when there's no person to choose
    if (!v.options || !v.options.length) return;
    if (aboutMe(v) || subject(v)) return 'mind ' + v.options[0].q;
  },
  delay: [3, 10],
  answer({ v, me, skill }) {
    if (setup(v)) return setup(v).send;
    if (aboutMe(v)) return act(favorite(me.name, v.options));
    return act(guess(me.name, subject(v), v.options, skill));
  },
  claude(b) {
    const { v, me } = b;
    if (setup(v)) return null;
    const who = aboutMe(v) ? me.name : subject(v),
      // Only bots have a made-up character; who a person is, we don't know.
      character = isBot(who) ? `${ask(who)} is ${persona(who)}. ` : '';
    return choice(
      b,
      `A party game about how well people know each other. This question is about ${ask(who)}` +
        `${aboutMe(v) ? ', and that is you: answer in character' : ': guess what they will pick'}. ${character}\n${ask(v.title)}`
    );
  },
  _: { favorite, guess },
};
