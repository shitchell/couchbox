// Which questions, prompts and facts each person has seen, and when. One small file per room, CODE.seen.json; phones carry
// their own copy from room to room, like their points (see public/keep.js). games/items.js uses it to pick fresh ones.
const crypto = require('crypto'),
  { isObject, readJson, writeSafely } = require('./files');
const MAX = 8000; // items remembered per person, about 20 bytes each. Also in public/keep.js; test/seen.js says when it's too few
const toMinute = ms => Math.floor(ms / 60000);

// Short and always the same for the same words, so banks can be reordered and punctuation fixed.
const itemId = text =>
  crypto
    .createHash('sha1')
    .update(
      String(text)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()
    )
    .digest('hex')
    .slice(0, 8);

// Phones can send anything, and files can be damaged: only real ids with a believable minute get through.
function clean(raw) {
  const out = {},
    now = toMinute(Date.now());
  if (raw && typeof raw === 'object' && !Array.isArray(raw))
    for (const id of Object.keys(raw)) {
      const minute = raw[id];
      if (/^[0-9a-f]{8}$/.test(id) && Number.isInteger(minute) && minute > 0) out[id] = Math.min(minute, now);
    }
  return out;
}
function newest(items) {
  const all = Object.keys(items);
  if (all.length <= MAX) return items;
  const out = {};
  for (const id of all.sort((a, b) => items[b] - items[a] || (a < b ? -1 : 1)).slice(0, MAX)) out[id] = items[id];
  return out;
}
// What's in a that b doesn't have, or has an older minute for.
function newer(a, b) {
  const out = {};
  for (const id of Object.keys(a)) if (!(b[id] >= a[id])) out[id] = a[id];
  return out;
}

function createMemory(file) {
  const people = {}; // player id -> {item id: minute they last saw it}
  let changed = false;
  // None yet, or damaged: the phones bring theirs again.
  for (const [id, items] of Object.entries(readJson(file, isObject) || {})) people[id] = clean(items);
  const of = id => people[id] || {};
  function set(id, items) {
    people[id] = newest(items);
    changed = true;
  }
  return {
    of,
    // Stamped once per game: since is when it began. Returns the minute if that's news.
    saw(id, item, now, since) {
      if (of(id)[item] >= toMinute(since)) return;
      const minute = toMinute(now);
      set(id, { ...of(id), [item]: minute });
      return minute;
    },
    // Add a phone's copy. Returns what the phone doesn't know yet.
    bring(id, raw) {
      const theirs = clean(raw),
        had = of(id),
        news = newer(theirs, had);
      if (Object.keys(news).length) set(id, { ...had, ...news });
      return newer(of(id), theirs);
    },
    // Forget everybody else.
    keepOnly(ids) {
      for (const id of Object.keys(people))
        if (!ids.includes(id)) {
          delete people[id];
          changed = true;
        }
    },
    // Returns whether everything is on disk. If not, the next call tries again.
    save() {
      if (changed) changed = !writeSafely(file, JSON.stringify(people));
      return !changed;
    },
  };
}
module.exports = { itemId, createMemory, clean, newest, MAX };
