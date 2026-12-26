// Picking the next question, prompt or place, so that nobody gets the same one again too soon.
// - In one game: never twice, until the list runs out.
// - Between games: whatever the people here have already seen is very unlikely, but not impossible.
// An item is known by an id made from its text. key: how to get the text out of an item.
const { itemId } = require('../seen'),
  { shuffle } = require('./lib');
const SEEN = 0.001,
  RECENT = 0.005;
// How likely an item is, compared with one nobody here has seen (1).
// viewers: how many of the people here have seen it. freshness: 0 if that was long ago, up to 1 if it was just now,
// compared with the other seen items in the list.
// To tune it: closer to 1 means more repeats, 1 ignores that rule, and above 1 turns it around. SEEN looks tiny because
// many small chances add up: with 290 of 300 items seen by somebody, about 1 pick in 35 is still a seen one. Keep RECENT
// above SEEN, so one more person having seen an item always counts for more than when they did.
const weight = (viewers, freshness) => SEEN ** viewers * RECENT ** freshness;
exports.weight = weight;
function weigh(c, list, key) {
  const people = c.memory ? c.here.filter(p => !p.bot) : [],
    ids = list.map(x => itemId(key(x))),
    viewers = ids.map(() => 0),
    fresh = ids.map(() => 0);
  for (const p of people) {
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
  return ids.map((id, i) => weight(viewers[i], viewers[i] && fresh[i] / viewers[i]));
}
function draw(list, weights) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex(w => (r -= w) < 0);
  return list[i < 0 ? list.length - 1 : i];
}

const same = x => x;
const asked = c => (c.g.asked = c.g.asked || []); // a game begun by older code has none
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
exports.pick = (c, list, key = same) => {
  const left = unasked(c, list, key),
    x = left.length ? draw(left, weigh(c, left, key)) : oldest(c, list, key);
  mark(c, key(x));
  return x;
};

// Up to 3 categories to choose from, not the previous one (g.cat) if there's another with something left to ask. One where
// everybody has seen everything is as unlikely as its best question.
exports.topics = (c, bank, key) => {
  const free = unasked(c, bank, key),
    best = {},
    out = [];
  weigh(c, free, key).forEach((w, i) => (best[free[i].cat] = Math.max(best[free[i].cat] || 0, w)));
  const open = Object.keys(best),
    all = [...new Set(bank.map(x => x.cat))],
    other = cat => cat !== c.g.cat;
  let left = [open.filter(other), open, all.filter(other)].find(l => l.length) || all;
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
exports.fromTopic = (c, bank, cat, key) => {
  const left = unasked(
    c,
    bank.filter(x => x.cat === cat),
    key
  );
  return exports.pick(c, left.length ? left : bank, key);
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

// Write down what everybody can see right now. The room calls this after every tick; games say what's up with showing(c, p).
exports.remember = c => {
  const { showing } = c.games[c.S.gameId];
  if (!showing || !c.memory) return;
  for (const p of c.here)
    if (!p.bot) for (const text of showing(c, p)) if (text) c.memory.saw(p.id, itemId(text), c.now, c.g.began || 0);
};
