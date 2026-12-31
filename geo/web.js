// Fetching politely, and turning what comes back into plain text.
// Says who's asking, as OpenStreetMap wants: the project, where its owner can be reached.
const HEAD = {
  'User-Agent': 'Couchbox/' + require('../package.json').version + ' (+https://github.com/shitchell/couchbox)',
};
// Something the person choosing a location should read. Any other error is only for the log.
const problem = text => Object.assign(Error(text.$say), { text });
// Node gives each of a server's addresses 250 ms to connect, then calls the whole request failed. From a slow line, or the other side
// of the world, that's too little. Not much more than this: fetch gives up after 10 s, and up to three addresses may be dead (IPv6).
require('net').setDefaultAutoSelectFamilyAttemptTimeout(2500);
const nap = ms => new Promise(r => setTimeout(r, ms));
const get = async (url, opt = {}, secs = 60) => {
  const r = await fetch(url, { headers: HEAD, signal: AbortSignal.timeout(secs * 1000), ...opt });
  if (!r.ok) throw Error(new URL(url).host + ' said ' + r.status);
  return r;
};
const plain = (s, n) =>
  String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&\w+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
// One at a time, so many rooms at once don't gang up on a free service, and each starts at least gap ms after the one before.
// size: how many are waiting or busy.
function queue(gap = 0) {
  let last = Promise.resolve(),
    free = 0; // when the next one may start
  const add = job => {
    add.size++;
    const mine = last.then(async () => {
      const wait = free - performance.now();
      if (wait > 0) await nap(wait);
      free = performance.now() + gap;
      return job();
    });
    last = mine.catch(() => {}).then(() => add.size--);
    return mine;
  };
  add.size = 0;
  return add;
}
module.exports = { get, HEAD, nap, plain, problem, queue };
