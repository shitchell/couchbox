// Picking the next question, prompt or place, so that nobody gets the same one again too soon.
// - In one game: never twice, until the list runs out.
// - Between games: whatever the people here have already seen is very unlikely, but not impossible.
// An item is known by an id made from its text. key: how to get the text out of an item.
const seen = require('../seen'),
  { shuffle } = require('./lib'),
  labels = require('./labels'),
  say = require('./say'),
  packs = require('./packs'),
  people = require('./people');
// The id of an item's text. Every pick asks for those of a whole pool, and there are only so many.
const ids = new Map();
const itemId = text => ids.get(text) || (ids.set(text, seen.itemId(text)), ids.get(text));
// Labels come first, though: a question that needs another country or language isn't asked at all (fitting).
const SEEN = 0.001,
  RECENT = 0.005,
  UNTRANSLATED = 0.01; // for each language here that a question isn't in. More than SEEN, so a fresh English one beats a repeat
// How likely an item is, compared with one nobody here has seen (1).
// viewers: how many of the people here have seen it. freshness: 0 if that was long ago, up to 1 if it was just now,
// compared with the other seen items in the list.
// To tune it: closer to 1 means more repeats, 1 ignores that rule, and above 1 turns it around. SEEN looks tiny because
// many small chances add up: with 290 of 300 items seen by somebody, about 1 pick in 35 is still a seen one. Keep RECENT
// above SEEN, so one more person having seen an item always counts for more than when they did.
const weight = (viewers, freshness) => SEEN ** viewers * RECENT ** freshness;
exports.weight = weight;
// What may be asked at the level the host picked (the settings' "level"). Unlike everything below this never gives way: with nothing left
// it fails, and the room ends a game that keeps failing. test/content.js sees to it that plenty is left, in every category, for small children.
const highest = c => c.settings.level || labels.STANDARD;
const allowed = (c, all, key) => {
  const list = all.filter(x => labels.within(labels.of(key(x)), highest(c)) && packs.asks(c, labels.packOf(key(x))));
  if (all.length && !list.length)
    throw Error('Nothing left to ask that’s rated ' + highest(c) + ' or below, in the packs that are on');
  return list;
};
// The ones that make sense for everybody here (see labels.js). When there are none, the rule about places gives way first and
// the one about languages after it, so no game ever stalls.
function fitting(c, list, key) {
  const knows = people.knows(c),
    speaks = people.speaks(c),
    label = x => labels.of(key(x)),
    spoken = list.filter(x => speaks(label(x))),
    best = spoken.filter(x => knows(label(x)));
  return [best, spoken, list].find(l => l.length) || list;
}
// Is it new to at least half of the people here? Then one who knows a pack already doesn't keep it from the others.
const fresh = c => {
  const seen = c.here.filter(p => !p.bot).map(p => c.memory.of(p.id));
  return text => seen.filter(s => s[itemId(text)]).length <= seen.length / 2;
};
// While packs are on "Only", nothing but theirs is asked, for as long as there are fresh ones. After that everything else comes too, as
// hearing the same few all evening is worse.
function only(c, list, key) {
  const these = packs.only(c);
  if (!these.length) return list;
  const isNew = fresh(c),
    left = list.filter(x => these.includes(labels.packOf(key(x))) && isNew(key(x)));
  return left.length ? left : list;
}
// The same for the host to see: of these texts, how many would come now?
exports.left = (c, texts) => {
  const isNew = fresh(c),
    knows = people.knows(c),
    speaks = people.speaks(c);
  return texts.filter(text => {
    const label = labels.of(text);
    return labels.within(label, highest(c)) && knows(label) && speaks(label) && isNew(text);
  }).length;
};
// What can be asked next: the ones that weren't in this game yet.
const open = (c, pool, key) => only(c, fitting(c, unasked(c, pool, key), key), key);
function weigh(c, list, key) {
  const players = c.here.filter(p => !p.bot),
    ids = list.map(x => itemId(key(x))),
    viewers = ids.map(() => 0),
    fresh = ids.map(() => 0);
  for (const p of players) {
    const seen = c.memory.of(p.id),
      times = ids.flatMap(id => seen[id] || []).sort((a, b) => a - b),
      older = {}; // time -> how many of them this person saw before then
    times.forEach((t, i) => (older[t] = older[t] ?? i));
    ids.forEach((id, i) => {
      if (!seen[id]) return;
      viewers[i]++;
      fresh[i] += older[seen[id]] / times.length;
    });
  }
  const langs = people.everyLang(c);
  const weights = ids.map((id, i) => {
    const text = key(list[i]),
      missing = langs.filter(l => !say.has(l, text) && !labels.of(text).only.includes(l));
    return weight(viewers[i], viewers[i] && fresh[i] / viewers[i]) * UNTRANSLATED ** missing.length;
  });
  return shared(c, weights, i => !viewers[i] && labels.packOf(key(list[i])));
}
// Lifts the questions of packs that would come up less than they should. packOf(i): the pack, if nobody here has seen that one.
function shared(c, weights, packOf) {
  const { wanted, most } = packs.shares(c),
    sum = {}; // of each of those packs
  if (!Object.keys(wanted).length) return weights;
  const of = weights.map((w, i) => {
      const pack = packOf(i);
      if (!pack || !wanted[pack]) return null;
      sum[pack] = (sum[pack] || 0) + w;
      return pack;
    }),
    all = weights.reduce((a, b) => a + b, 0),
    lift = Object.keys(sum).filter(p => sum[p] / all < wanted[p]),
    others = all - lift.reduce((n, p) => n + sum[p], 0),
    want = lift.reduce((n, p) => n + wanted[p], 0),
    fits = Math.min(1, most / want);
  if (!lift.length || others <= 0) return weights;
  const by = Object.fromEntries(lift.map(p => [p, (wanted[p] * fits * others) / (1 - want * fits) / sum[p]]));
  return weights.map((w, i) => w * (Object.hasOwn(by, of[i]) ? by[of[i]] : 1));
}
function draw(list, weights) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex(w => (r -= w) < 0);
  return list[i < 0 ? list.length - 1 : i];
}

const same = x => x;
const asked = c => (c.g.asked = c.g.asked || []); // startGame() in room.js doesn't set it
// Call this for an item that was used without pick().
const mark = (c, text) => {
  const id = itemId(text);
  c.g.asked = asked(c).filter(x => x !== id);
  c.g.asked.push(id);
};
exports.mark = mark;
const unasked = (c, list, key = same) => {
  const done = new Set(asked(c));
  return list.filter(x => !done.has(itemId(key(x))));
};
exports.unasked = unasked;
// For when everything has been asked in this game: the one from longest ago.
const oldest = (c, list, key = same) => {
  const at = x => asked(c).indexOf(itemId(key(x)));
  return list.reduce((a, b) => (at(b) < at(a) ? b : a));
};
exports.oldest = oldest;
exports.pick = (c, all, key = same) => {
  const list = allowed(c, all, key),
    left = open(c, list, key),
    x = left.length ? draw(left, weigh(c, left, key)) : oldest(c, fitting(c, list, key), key);
  mark(c, key(x));
  return x;
};

// Up to 3 categories to choose from, not the previous one (g.cat) if there's another with something left to ask. One where
// everybody has seen everything is as unlikely as its best question.
exports.topics = (c, whole, key) => {
  const pool = allowed(c, whole, key),
    free = open(c, pool, key),
    best = {},
    out = [];
  weigh(c, free, key).forEach((w, i) => (best[free[i].cat] = Math.max(best[free[i].cat] || 0, w)));
  const some = Object.keys(best),
    all = [...new Set(pool.map(x => x.cat))],
    other = cat => cat !== c.g.cat;
  let left = [some.filter(other), some, all.filter(other)].find(l => l.length) || all;
  while (out.length < 3 && left.length) {
    const cat = draw(
      left,
      left.map(x => best[x] || 1)
    );
    out.push(cat);
    left = left.filter(x => x !== cat);
  }
  return out;
};
// A question from that category, or from any other if it has nothing left (or is gone, after an update). Use the item's cat.
exports.fromTopic = (c, whole, cat, key) => {
  const pool = allowed(c, whole, key),
    left = open(c, pool, key),
    here = left.filter(x => x.cat === cat);
  return exports.pick(c, here.length ? here : left.length ? left : pool, key);
};

// A question from any of these categories, but not the previous one's (g.cat) if there's another with something left to ask.
exports.fromTopics = (c, whole, cats, key) => {
  const pool = allowed(c, whole, key),
    these = pool.filter(x => cats.includes(x.cat)),
    list = these.length ? these : pool; // they're gone, after an update
  return exports.fromTopic(c, list, exports.topics(c, list, key)[0], key);
};

// For lists that belong to the room, not to people: each item once before any comes around again, however many games it takes.
exports.rotate = (c, bucket, list, key = same) => {
  const used = c.S.used[bucket] || [];
  let left = list.filter(x => !used.includes(key(x)));
  if (!left.length) {
    const keys = list.map(key);
    c.S.used[bucket] = used.filter(k => !keys.includes(k));
    left = list;
  }
  const x = shuffle(left)[0];
  (c.S.used[bucket] = c.S.used[bucket] || []).push(key(x));
  return x;
};

// Is something on the screens that's above the level now? The host has just gone down.
exports.above = c => {
  return c.here.some(p => c.game.showing(c, p).some(t => t && !labels.within(labels.of(t), highest(c))));
};
// Write down what everybody can see right now. The room calls this after every tick; games say what's up with showing(c, p).
exports.remember = c => {
  for (const p of c.here)
    if (!p.bot)
      for (const text of c.game.showing(c, p)) if (text) c.memory.saw(p.id, itemId(text), c.now, c.g.began || 0);
};
