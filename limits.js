// "At most n of these per window", for things strangers could overdo on a public server.
module.exports = function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => {
    for (const [key, times] of hits) if (Date.now() - times.at(-1) > windowMs) hits.delete(key);
  }, windowMs).unref();
  const recent = key => (hits.get(key) || []).filter(t => Date.now() - t < windowMs);
  return {
    full: key => recent(key).length >= max,
    hit(key) {
      hits.set(key, [...recent(key), Date.now()]);
    },
    // The latest one doesn't count after all.
    undo(key) {
      if (hits.has(key)) hits.set(key, [0, ...hits.get(key).slice(0, -1)]);
    },
  };
};
