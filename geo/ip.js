// Free services that say where an internet address is, no keys. ip empty: this machine's own, as the internet sees it.
const { get } = require('./web');
const SERVICES = [
  ip => 'https://get.geojs.io/v1/ip/geo' + (ip ? '/' + ip : '') + '.json',
  ip => 'https://ipwho.is/' + ip,
];
// For tests: a stand-in's address instead, or empty for none at all.
const { IP_LOOKUP } = process.env,
  services = IP_LOOKUP === undefined ? SERVICES : IP_LOOKUP ? [ip => IP_LOOKUP + '/' + ip] : [];
// read: what to take from the answer, or something empty to try the next service. null when
// they answer but don't know, and an error when none of them answers.
module.exports = async function lookUp(ip, read) {
  let failed = null,
    answered = false;
  for (const url of services)
    try {
      const found = read(await (await get(url(ip || ''), {}, 10)).json());
      if (found) return found;
      answered = true;
    } catch (e) {
      failed = e;
      console.log('ip lookup:', e.message);
    }
  if (failed && !answered) throw failed;
  return null;
};
