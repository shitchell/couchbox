// Hides rude words in what people type. A last resort: it knows words, not what somebody means, and nothing about drawings.
// Only what's shown is changed. What's kept is as it was typed, so answers still count, and it's back when the level goes up.
//
// The words are in censor/<language>.txt, and whoever runs the server can have censor.txt next to config.json, which counts for more:
//   R fuck*        hidden below this level (a rating from labels.js). With * also everything that begins like that
//   always slur    hidden at every level
//   ok cum laude   never hidden
//   name dick      fine as somebody's name, at every level (censor/names.txt)
//   # a note
// All languages count for everybody, as people mix them.
const fs = require('fs'),
  path = require('path'),
  { RATINGS } = require('./labels');
const OWN = process.env.CENSOR || path.join(__dirname, '..', 'censor.txt'),
  FOLDER = path.join(__dirname, 'censor'),
  LOOK = 5000, // ms between looks at whether censor.txt has changed
  KEEP = 5000; // texts we remember the result of: every screen is made again at each change
const SILLY = {
  en: ['banana', 'noodle', 'pickle', 'waffle', 'pudding', 'turnip'],
  tl: ['saging', 'pandesal', 'lumpia', 'kalabasa', 'bibingka', 'kamote'],
  zh: ['香蕉', '饺子', '土豆', '豆腐', '西瓜', '包子'],
};
// What can stand next to such a name: Uncle Dick, Dick Cruz, Dick S., Dick 2. No others, as that's how it's made rude again. "Ate" isn't
// here, because in English it's a verb.
const TITLES = new Set(
  'uncle aunt auntie aunty mr mrs ms sir dr doc coach prof papa mama grandpa grandma tito tita kuya lolo lola tatay nanay ninong ninang mang aling'.split(
    ' '
  )
);
const SURNAMES = new Set(
  'santos reyes cruz garcia ramos mendoza torres flores lopez gonzales bautista villanueva fernandez rivera perez castro aquino smith jones miller davis wilson clark lewis walker anderson thomas tan lim lee chan chen chua liu zhang'.split(
    ' '
  )
);
const HAN = /\p{Script=Han}/u,
  LIKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
// f.u.c.k, FÜCK and fu©k's friends: small letters only. A plain number stays what it is.
// "He'll" is two words here, or it would be hell, and "who're" would be worse.
const BETWEEN = /[\s'’]+/;
const letters = word =>
  /\p{L}/u.test(word)
    ? word
        .normalize('NFKD')
        .toLowerCase()
        .replace(/!+$/, '')
        .replace(/[013457@$!]/g, x => LIKE[x])
        .replace(/[^\p{L}]/gu, '')
    : '';
// Each letter at least as often as it's written there, so fuuuck counts and "as" isn't "ass".
const pattern = word =>
  new RegExp(
    '^' + letters(word).replace(/(.)\1*/gu, run => run[0] + '{' + run.length + ',}') + (word.endsWith('*') ? '' : '$'),
    'u'
  );

function read(text, wrong = []) {
  const words = new Map(); // the word -> {at: from which level it's shown, or null: never, any: Han, or words: [pattern], wide: ends in *}
  for (const line of text.split(/\r?\n/)) {
    const [, kind, word] = /^\s*(\S+)\s+(.+?)\s*$/.exec(line) || [];
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (kind === 'name') {
      if (/^\p{L}+$/u.test(word || '')) words.set('name ' + word.toLowerCase(), { name: word.toLowerCase() });
      else wrong.push(line.trim());
      continue;
    }
    const at = kind === 'always' ? null : kind === 'ok' ? -1 : RATINGS.indexOf(kind),
      parts = (word || '').split(BETWEEN).filter(Boolean);
    if (!word || (at === -1 && kind !== 'ok') || (!HAN.test(word) && !(parts.length && parts.every(letters))))
      wrong.push(line.trim());
    else
      words.set(
        word.toLowerCase(),
        HAN.test(word) ? { at, any: word } : { at, words: parts.map(pattern), wide: word.endsWith('*') }
      );
  }
  return words;
}
const ours = fs
  .readdirSync(FOLDER)
  .filter(f => f.endsWith('.txt'))
  .map(f => read(fs.readFileSync(path.join(FOLDER, f), 'utf8')));
let looked = -Infinity,
  stamp,
  words, // all of them
  names, // the ones that are fine as a name
  cache = new Map();
exports.wrong = []; // lines in censor.txt that can't be read
function fresh() {
  if (words && Math.abs(Date.now() - looked) < LOOK) return;
  looked = Date.now();
  let now = null,
    text = '';
  try {
    now = fs.statSync(OWN).mtimeMs;
    if (words && now === stamp) return;
    text = fs.readFileSync(OWN, 'utf8');
  } catch {
    // there is none, or not any more
    if (words && stamp === null) return;
  }
  stamp = now;
  exports.wrong = [];
  // "ok fuck*" has to take away "R fuck*", and "PG fuck*" to change it
  const own = read(text, exports.wrong),
    all = new Map(ours.flatMap(m => [...m]));
  for (const word of own.keys()) all.delete('name ' + word);
  for (const [word, x] of own) all.set(word, x);
  const list = [...all.values()];
  words = list.filter(x => !x.name);
  names = new Set(list.map(x => x.name).filter(Boolean));
  cache = new Map();
}

// Where in somebody's name there's a word that's fine as one: {from, to, only: nothing but a name's usual company is next to it}. It has
// to be written plainly: "D1ck" isn't anybody's name.
function nameIn(text) {
  const parts = [...text.matchAll(/\S+/g)].map(m => ({
      from: m.index,
      to: m.index + m[0].length,
      is: m[0].toLowerCase(),
    })),
    i = parts.findIndex(x => names.has(x.is));
  if (i < 0) return null;
  const only =
    parts.slice(0, i).every(x => TITLES.has(x.is.replace(/\.$/, ''))) &&
    parts.length <= i + 2 &&
    parts
      .slice(i + 1)
      .every(x => SURNAMES.has(x.is) || (/^(\p{L}\.?|jr\.?|sr\.?|\d{1,2})$/u.test(x.is) && x.is !== '69'));
  return { from: parts[i].from, to: parts[i].to, only };
}

// [[from, to]] of what has to go. isName: it's what somebody is called
function find(text, level, isName) {
  const top = RATINGS.indexOf(level),
    found = [],
    fine = [],
    called = isName ? nameIn(text) : null;
  const pieces = [...text.matchAll(/[^\s'’/,;]+/g)].map(m => ({
    from: m.index,
    to: m.index + m[0].length,
    is: letters(m[0]),
  }));
  // f u c k
  for (let i = 0; i < pieces.length; i++) {
    let n = 0;
    while (pieces[i + n] && [...pieces[i + n].is].length === 1) n++;
    if (n < 3) continue;
    const run = pieces.slice(i, i + n);
    pieces.splice(i, n, { from: run[0].from, to: run[n - 1].to, is: run.map(x => x.is).join('') });
  }
  for (const { at, any, words: w, wide } of words) {
    if (at !== null && at !== -1 && at <= top) continue;
    const list = at === -1 ? fine : found;
    if (any) for (let i = -1; (i = text.indexOf(any, i + 1)) >= 0;) list.push([i, i + any.length]);
    else
      for (let i = 0; i + w.length <= pieces.length; i++)
        if (w.every((p, k) => p.test(pieces[i + k].is))) {
          const from = pieces[i].from,
            to = pieces[i + w.length - 1].to;
          // Porntip isn't rude, whatever comes after it
          if (called && from === called.from && to === called.to && (called.only || wide)) continue;
          list.push([from, to]);
        }
  }
  let end = -1; // of those so far, so whatever ends before that is inside one of them
  return found
    .filter(([a, b]) => !fine.some(([x, y]) => x <= a && b <= y))
    .sort((a, b) => a[0] - b[0] || b[1] - a[1])
    .filter(([, b]) => b > end && (end = b));
}
const sum = s => [...s].reduce((n, x) => (n * 31 + x.codePointAt(0)) % 9973, 7);
// Is there something in it that shouldn't be seen at this level? isName: it's what somebody wants to be called
exports.rude = (text, level, isName) => {
  fresh();
  return find(text, level, isName).length > 0;
};
// The text without that. how: 'silly' for another word, or else stars. isName: it's what somebody is called
exports.hide = (text, level, how, lang = 'en', isName = false) => {
  fresh();
  if (!/\p{L}/u.test(text)) return text;
  const key = [level, how, lang, isName, text].join('\n');
  let out = cache.get(key);
  if (out !== undefined) return out;
  out = '';
  let at = 0;
  for (const [from, to] of find(text, level, isName)) {
    const word = text.slice(from, to),
      [, before, core, after] = /^([^\p{L}\p{N}@$]*)(.*?)([.,:;?!"')\]]*)$/su.exec(word),
      others = SILLY[lang] || SILLY.en;
    if (from < at) continue;
    out +=
      text.slice(at, from) +
      before +
      (how === 'silly'
        ? others[sum(core.toLowerCase()) % others.length]
        : HAN.test(core)
          ? '*'.repeat([...core].length)
          : [...core][0] + '***') +
      after;
    at = to;
  }
  out += text.slice(at);
  if (cache.size >= KEEP) cache.clear();
  cache.set(key, out);
  return out;
};
