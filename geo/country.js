// Which country a phone seems to be in: a starting point for "Where I'm from", never saved as somebody's choice.
// We ask about its whole network (the address with its end cut off: see area() in net.js), and remember only that and a
// country, for months. Phones on the server's own network share one answer, for the server's own public address.
const lookUp = require('./ip'),
  { isObject, readJson, writeSafely } = require('../files'),
  { area } = require('../net'),
  { queue } = require('./web');
const DAY = 864e5,
  FRESH = 180 * DAY,
  OWN = DAY, // a server at home may travel too
  MAX = 5000, // networks remembered, about 35 bytes each
  WAITING = 50, // more questions than this at once are skipped
  RETRY = 10 * 60000, // after a failure, doubling up to a day
  QUIET = 60000; // and ask nothing at all for this long
const tellLog = e => console.log('country lookup:', e.message);

module.exports = function countries(file, ask = ip => lookUp(ip, j => j.country_code)) {
  const known = new Map(), // network -> [country, when], longest known first
    asking = new Map(),
    failed = new Map(), // network -> {times, until}
    inTurn = queue();
  let quietUntil = 0;
  for (const [net, answer] of Object.entries(readJson(file, isObject) || {})) {
    const [code, at] = Array.isArray(answer) ? answer : [];
    if (/^[A-Z]{2}$/.test(code) && Number.isFinite(at)) known.set(net, [code, at]);
  }
  function learn(net, code) {
    known.delete(net);
    known.set(net, [code, Date.now()]);
    while (known.size > MAX) known.delete(known.keys().next().value);
    failed.delete(net);
    writeSafely(file, JSON.stringify(Object.fromEntries(known))); // if that fails, the next answer brings this one along
  }
  function giveUp(net) {
    const times = (failed.get(net) || { times: 0 }).times + 1;
    if (failed.size >= MAX) failed.clear();
    failed.set(net, { times, until: Date.now() + Math.min(DAY, RETRY * 2 ** (times - 1)) });
  }
  const waits = net => Date.now() < Math.max(quietUntil, (failed.get(net) || { until: 0 }).until);
  async function find(net, ip) {
    if (waits(net)) return; // the one before us in the queue just failed
    const found = await Promise.resolve(ip)
      .then(ask)
      .catch(e => {
        tellLog(e);
        quietUntil = Date.now() + QUIET; // the service is down, rather than not knowing this one
      });
    if (/^[A-Z]{2}$/.test(found)) learn(net, found);
    else giveUp(net);
  }
  // network: what net.js calls it (ws.net). Resolves to a country code, or null if we can't tell for now. Never fails.
  return async network => {
    const place = area(network);
    if (!place) return null;
    const { net, ip } = place,
      [, at] = known.get(net) || [null, 0],
      fresh = Date.now() - at < (ip ? FRESH : OWN);
    if (!fresh && !asking.has(net) && asking.size < WAITING)
      asking.set(
        net,
        inTurn(() => find(net, ip))
          .catch(tellLog)
          .finally(() => asking.delete(net))
      );
    await asking.get(net);
    return known.has(net) ? known.get(net)[0] : null; // an old answer beats none
  };
};
