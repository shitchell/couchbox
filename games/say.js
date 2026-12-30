// Text for people to read, in their own language. Write plain English where it's used:
//   say('Question {n} of {total}', { n, total })
// That makes a small plain object ({ $say, with }), which can be kept in the room's state. room.js turns it into each screen's language when
// it's sent (render). The English is the key: its Taglish is in lang/tl.js, and anything without one is shown in English.
// - Whole sentences, never pieces: word order differs between languages. Names and numbers go in as {values}.
// - Plain strings are never touched, so what players type stays as typed. Names of games are plain strings too.
// - When one English text needs two translations, add a note that's never shown: say('Check##poker').
// To add a language: LANGUAGES here, lang/xx.js, lang/xx/ for the questions, and public/lang-xx.js (see docs/NOTES.md).
const fs = require('fs'),
  path = require('path');
const LANGUAGES = { en: 'English', tl: 'Taglish', zh: '简体中文' };

// The pools: file, an item to the text that identifies it, and an item (or its translation) to all its texts, in one order.
// answers: every way to write the right answer, for refusing fakes that happen to be true.
const itself = x => x;
const POOLS = {
  trivia: { file: 'trivia-questions', key: x => x.q, texts: x => [x.q, x.a, ...x.wrong] },
  mindreader: { file: 'mindreader-questions', key: x => x.q, texts: x => [x.q, ...x.opts] },
  fib: { file: 'fib-facts', key: x => x.q, texts: x => [x.q, x.a, ...x.decoys], answers: x => [x.a, ...x.alts] },
  oddone: { file: 'oddone-questions', key: x => x[0], texts: itself },
  comeback: { file: 'comeback-prompts', key: itself, texts: x => [x] },
  doodle: { file: 'doodle-prompts', key: itself, texts: x => [x], answers: x => [x] }, // Doodle Telephone's too
};
const words = {}; // language -> {ui: {English: translation}, pools: {pool: {question: its translation}}}
for (const lang of Object.keys(LANGUAGES).filter(l => l !== 'en')) {
  const pools = {};
  for (const [name, { file }] of Object.entries(POOLS)) {
    const f = path.join(__dirname, 'lang', lang, file + '.js');
    pools[name] = fs.existsSync(f) ? require(f) : {}; // a language can do without some
  }
  words[lang] = { ui: require('./lang/' + lang), pools };
}
for (const p of Object.values(POOLS)) p.items = new Map(require('./' + p.file).map(x => [p.key(x), x]));
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);

const say = (text, values) => ({ $say: text, ...(values ? { with: values } : {}) });
// A text from a pool. item: the question it belongs to. A question is translated whole, answers and all, or not at all.
say.from = (pool, item, text = item, values) => ({ $from: pool, item, text, ...(values ? { with: values } : {}) });
// Separate texts next to each other: say.join('  ·  ', a, b). Not for pieces of a sentence. Empty ones are left out.
say.join = (between, ...parts) => ({ $join: parts.filter(Boolean), between });
// A country or place by its two letters, such as 'PH'. The names come with Node, so they need no translation.
say.region = code => ({ $region: code });
say.upper = text => ({ $upper: text });
// A text in this language, whatever the reader's own: say.in('en', say('Left')).
say.in = (lang, text) => ({ $in: lang, text });
// The name of a category. They're in the pools, so the tests look for their translations there.
say.category = name => say(name);
// The same for what a pack is about: that's in its pack.json.
say.about = text => say(text);
const isText = v =>
  typeof v === 'string' ||
  (!!v && ['$say', '$from', '$join', '$upper', '$in', '$region'].some(k => Object.hasOwn(v, k)));

// For tests: a made-up language that puts brackets around everything that would have been translated.
const PRETEND = process.env.PRETEND === '1',
  bracket = s => '⟦' + s + '⟧';
// What people call them, where that isn't what Intl says. Taglish has the English ones otherwise.
const CALLED = { tl: { US: 'America', PH: 'Pilipinas', GB: 'UK' } },
  SHORT = ['HK', 'MO', 'MM', 'PS'], // "Hong Kong SAR China" and such
  displays = {};
function regionName(lang, code) {
  const names = style =>
    (displays[lang + style] ??= new Intl.DisplayNames([lang === 'tl' ? 'en' : lang], { type: 'region', style }));
  return own(CALLED[lang] || {}, code) || names(SHORT.includes(code) ? 'short' : 'long').of(code);
}
const plain = text => text.replace(/##.*$/, '');
// Fields nobody reads: ids, colors, addresses, what a button sends back. The room's code could be anything.
const UNREAD = new Set(
  't id uid icon color colors key code url qr lang v set photo open token kind svg shape sound field do type game gameId send'.split(
    ' '
  )
);
const fill = (lang, text, values = {}, typed) =>
  text.replace(/\{(\w+)\}/g, (all, k) => (Object.hasOwn(values, k) ? render(lang, values[k], typed) : all));
function fromPool(lang, { $from: from, item, text }) {
  const { items, texts } = POOLS[from],
    theirs = lang !== 'en' && own(words[lang].pools[from], item),
    x = items.get(item);
  return (theirs && x && texts(theirs)[texts(x).indexOf(text)]) || text;
}
// v: anything made of plain objects, with texts anywhere inside it. typed(text): what to show for a plain string, which is what somebody
// typed (or the name of a game): ours are all objects.
function render(lang, v, typed) {
  if (typeof v === 'string') return typed ? typed(v) : v;
  if (Array.isArray(v)) return v.map(x => render(lang, x, typed));
  if (!v || typeof v !== 'object') return v;
  if (Object.hasOwn(v, '$join'))
    return v.$join
      .map(x => render(lang, x, typed))
      .filter(Boolean)
      .join(v.between);
  if (Object.hasOwn(v, '$in')) return render(v.$in, v.text, typed);
  if (Object.hasOwn(v, '$region')) {
    const name = regionName(lang, v.$region);
    return PRETEND && lang !== 'en' ? bracket(name) : name;
  }
  if (Object.hasOwn(v, '$upper')) return String(render(lang, v.$upper, typed)).toUpperCase();
  if (typeof v.$say === 'string' || typeof v.$from === 'string') {
    const pretend = PRETEND && lang !== 'en',
      text = v.$from
        ? pretend
          ? v.text
          : fromPool(lang, v)
        : (lang !== 'en' && !pretend && own(words[lang].ui, v.$say)) || plain(v.$say);
    return pretend ? bracket(fill(lang, text, v.with, typed)) : fill(lang, text, v.with, typed);
  }
  const out = {};
  for (const k in v)
    if (k === 'drawing' || k === 'ink')
      out[k] = v[k]; // thousands of numbers
    else out[k] = render(lang, v[k], UNREAD.has(k) ? undefined : typed);
  return out;
}

module.exports = Object.assign(say, {
  LANGUAGES,
  regionName,
  POOLS,
  words,
  render,
  isText,
  // Is this question written or translated in a language? (labels.js: [only tl] ones are written in Taglish.)
  has: (lang, item) =>
    lang === 'en' || PRETEND || Object.values(words[lang].pools).some(pool => Object.hasOwn(pool, item)),
  // Every accepted way to write the truth of a question, in every language.
  answers(pool, item) {
    const { items, answers } = POOLS[pool],
      all = [items.get(item), ...Object.values(words).map(w => own(w.pools[pool], item))];
    return [...new Set(all.filter(Boolean).flatMap(answers))];
  },
});
