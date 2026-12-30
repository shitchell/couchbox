// People in questions: a word in curly brackets stands for somebody in the room, in the question as well as in its answers.
const WORDS = {
  P: 'the one it’s about', // their turn. In Comeback somebody who isn't writing
  O: 'somebody else', // drawn, never that one
  A: 'anybody', // drawn, that one too, unless the question has {P} in it as well
};
// - Each {O} or {A} draws somebody new and takes them out of the pot for this question. A number is the same person again: {O1} ... {O1}.
// - In the pot is everybody whose phone is here, also those who sit out or only watch.
// - An answer whose word finds nobody falls away. With fewer than two left, or nobody for the question itself, another one is asked.
// - It draws whoever was drawn the least so far, so over an evening everybody turns up about equally often.
const lib = () => require('./lib'); // only when it's needed: it's loaded after the questions, which need this file
const WORD = /\{(\w+)\}/g,
  KNOWN = new RegExp('^[' + Object.keys(WORDS).join('') + ']\\d*$');
const wordsOf = text => [...text.matchAll(WORD)].map(m => m[1]);
// The words in a text that mean nothing: such a text is never shown.
exports.unknown = text => wordsOf(text).filter(w => !KNOWN.test(w));
// Do two texts, such as a question and its translation, draw the same people? {P} is always there, so that may differ, and a number may come
// more often.
const drawnIn = text => {
  const all = wordsOf(text).filter(w => w[0] !== 'P');
  return [...all.filter(w => w.length === 1), ...new Set(all.filter(w => w.length > 1))].sort().join();
};
exports.same = (a, b) => drawnIn(a) === drawnIn(b);
// Is the whole text one person? Then a screen can show their icon.
exports.isPerson = text => /^\{\w+\}$/.test(text);

// How often each was drawn: S.drawn, {id: times}. Somebody new begins where the others are, or they'd be in every question for a while.
function counts(c) {
  const was = c.S.drawn || {},
    known = c.all.filter(p => p.id in was).map(p => was[p.id]),
    least = known.length ? Math.min(...known) : 0;
  return Object.fromEntries(c.all.map(p => [p.id, was[p.id] ?? least]));
}
// subject: the player that {P} is, or null if that's nobody here. answers: none for a game without them.
// null: it can't be asked now. Otherwise { asked: people, answers: [{ text, people }] }, with people as {word: [who they are]}.
function draw(c, question, answers, subject, times) {
  if ([question, ...answers].some(t => exports.unknown(t).length)) return null;
  const named = [question, ...answers].some(t => wordsOf(t).some(w => w[0] === 'P')),
    pot = lib()
      .shuffle(c.near)
      .sort((a, b) => times[a.id] - times[b.id]),
    again = {}; // {O1: somebody}
  const isSubject = p => !!subject && p.id === subject.id;
  const one = word => {
    if (word[0] === 'P') return subject;
    if (again[word]) return again[word];
    const i = pot.findIndex(p => !isSubject(p) || (word[0] === 'A' && !named)),
      p = pot.splice(i, i < 0 ? 0 : 1)[0];
    if (p && word.length > 1) again[word] = p;
    return p;
  };
  // All the people of a text, or null if there aren't enough. Then those it found go back.
  const people = text => {
    const out = {},
      before = [pot.slice(), { ...again }];
    for (const w of wordsOf(text)) {
      if (w[0] === 'P') continue; // the game knows
      const p = one(w);
      if (!p) {
        pot.splice(0, pot.length, ...before[0]);
        for (const k in again) if (!(k in before[1])) delete again[k];
        return null;
      }
      (out[w] = out[w] || []).push({ id: p.id, ...lib().who(p) });
    }
    return out;
  };
  const asked = people(question);
  if (!asked) return null;
  const list = answers.map(text => ({ text, people: people(text) })).filter(a => a.people);
  return answers.length && list.length < 2 ? null : { asked, answers: list };
}
// May it be asked right now? For leaving out the others before one is picked.
exports.works = (c, question, answers = [], subject = null) => {
  const all = [question, ...answers];
  return !all.some(t => wordsOf(t).some(w => w !== 'P')) || !!draw(c, question, answers, subject, {});
};
// The one that was picked, with its people. Those who come up are counted.
exports.draw = (c, question, answers = [], subject = null) => {
  const times = (c.S.drawn = counts(c)),
    got = draw(c, question, answers, subject, times);
  if (got)
    for (const id of new Set(
      [got.asked, ...got.answers.map(a => a.people)].flatMap(p => Object.values(p).flat()).map(p => p.id)
    ))
      // prettier-ignore
      times[id]++;
  return got;
};
// The people of a text, for say.from: by the names they have now, or had when they were still here.
const now = (c, p) => c.all.find(q => q.id === p.id) || p;
exports.names = (c, people = {}) =>
  Object.fromEntries(Object.entries(people).map(([word, list]) => [word, list.map(p => now(c, p).name)]));
// And who the first of them is, for their icon.
exports.first = (c, people = {}) => {
  const [p] = Object.values(people).flat();
  return p && lib().who(now(c, p));
};
