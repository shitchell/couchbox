// Brain Freeze: knows the question pool, but how often it remembers the answer, and how fast, depends on its skill.
const pool = require('../../games/trivia-questions'),
  taste = require('../taste');
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
// How often it should be right, all in all: 50% easy, 70% normal, 90% hard, and everybody has better and worse topics.
const accuracy = (skill, name, cat) => clamp(0.36 + 0.57 * skill + (taste(name, cat) - 0.5) * 0.2, 0.3, 0.97);

// options: the phone's buttons; the ones a 50/50 crossed out are `mine`. Returns the one to press.
function choose(question, options, skill, name, random = Math.random) {
  const open = options.filter(x => !x.mine),
    known = pool.find(x => x.q === question),
    right = known && open.find(x => x.label === known.a),
    guess = open[Math.floor(random() * open.length)];
  if (!right) return guess;
  // A blind guess is right one time in four, so it needs to know a little less than it scores.
  const knows = (accuracy(skill, name, known.cat) - 0.25) / 0.75;
  return random() < knows ? right : guess;
}
// Which of the four wagers (nothing, a quarter, half, everything), by how good it is at this topic.
function wager(cat, skill, name, random = Math.random) {
  const sure = accuracy(skill, name, cat) + (random() - 0.5) * 0.3;
  return sure < 0.45 ? 0 : sure < 0.65 ? 1 : sure < 0.85 ? 2 : 3;
}

const topic = v => v.title === 'You pick the category!',
  wagering = v => v.options[0].q === 'wager';
module.exports = {
  games: ['trivia'],
  // Other games' buttons have a note above them, or no q.
  asks({ v }) {
    if (!v.options || !v.options.length) return;
    if (topic(v)) return 'trivia topic ' + v.options.map(x => x.label);
    if (wagering(v)) return 'trivia wager';
    if (typeof v.options[0].q === 'number' && !v.note) return 'trivia ' + v.options[0].q + v.title;
  },
  // Reading takes everybody a moment; after that, fast answers are worth more.
  delay({ v, skill }) {
    if (topic(v) || wagering(v)) return [1.5, 4.5];
    return [6 - 4 * skill, 11 - 6 * skill];
  },
  answer({ v, skill, me, chance, pick }) {
    const act = x => ({ t: 'act', a: { pick: x.pick, q: x.q } });
    if (topic(v)) {
      const best = v.options.slice().sort((a, b) => taste(me.name, b.label) - taste(me.name, a.label))[0];
      return act(chance(0.75) ? best : pick(v.options));
    }
    if (wagering(v)) return act(v.options[wager(v.title.replace('Last question: ', ''), skill, me.name)]);
    return act(choose(v.title, v.options, skill, me.name));
  },
  _: { accuracy, choose, wager },
};
