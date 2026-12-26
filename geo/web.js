// Fetching politely, and turning what comes back into plain text.
const HEAD = { 'User-Agent': 'local-party-game/1.0' };
// Something the person choosing a location should read. Any other error is only for the log.
const problem = text => Object.assign(Error(text.$say), { text });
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
// One at a time, so many rooms at once don't gang up on a free service.
function queue() {
  let last = Promise.resolve();
  return job => {
    const mine = last.then(job);
    last = mine.catch(() => {});
    return mine;
  };
}
module.exports = { get, HEAD, nap, plain, problem, queue };
