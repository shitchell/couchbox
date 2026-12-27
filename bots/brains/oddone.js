// Odd One Out: answers like people do, then looks for the answer that belongs to another question.
const PAIRS = require('../../games/oddone-questions'),
  { answer, fit } = require('../answers'),
  { ask, choice, line } = require('../claude'),
  { board, choices, sharp, write } = require('../forms');
const writing = b => b.v.input && b.v.input.key.startsWith('odd'),
  voting = b => b.v.options && b.v.title === 'Who’s the odd one out?';
const mineIsOdd = b => !b.v.note.includes(board(b).title);
const said = (b, name) => ((board(b).options || []).find(o => o.by === name) || {}).text || '(no answer)';
function suspect(b) {
  const list = choices(b),
    real = board(b).title,
    pair = PAIRS.find(p => p.includes(real)),
    twin = pair && pair.find(q => q !== real);
  // If it's me, there's nobody to find: any vote will do. (Everybody can work that out from their own question.)
  if (mineIsOdd(b) || !sharp(b)) return b.pick(list);
  const odd = x => {
    const text = said(b, x.label);
    if (text === '(no answer)') return 0;
    return (twin ? fit(text, twin) : 0.5) - fit(text, real) + Math.random() * 0.2;
  };
  return list.map(x => ({ x, n: odd(x) })).sort((p, q) => q.n - p.n)[0].x;
}
module.exports = {
  games: ['oddone'],
  delay: b => (b.v.input ? [3, 12] : [5, 14]),
  asks(b) {
    if (writing(b)) return b.v.input.key;
    if (voting(b) && board(b).options) return 'odd vote ' + b.v.options[0].q;
  },
  answer(b) {
    if (writing(b)) return write(b, answer(b, b.v.title));
    const { pick, q } = suspect(b);
    return { t: 'act', a: { pick, q } };
  },
  claude(b) {
    if (writing(b)) {
      const { max } = b.v.input;
      return {
        prompt:
          `Answer like an ordinary party guest, honestly, with the first thing that comes to mind: ${ask(b.v.title)}\n` +
          `Reply with only the answer, 1 to 4 words${/how (many|old)/i.test(b.v.title) ? ', or just a number' : ''}, at most ${max - 5} characters.`,
        read: text => write(b, line(text, max)),
      };
    }
    if (mineIsOdd(b)) return null;
    return choice(
      b,
      `Everybody was asked ${ask(board(b).title)} but one guest secretly got a slightly different question, and doesn’t know it. ` +
        'Whose answer fits a similar but different question better?',
      x => `${ask(x.label)} answered ${ask(said(b, x.label))}`
    );
  },
};
