// Which address to advertise, and who counts as "nearby".
const PRIVATE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|169\.254\.)/,
  CELL = /^(rmnet|ccmni|pdp|wwan|v4-rmnet|clat|dummy)/,
  VIRTUAL = /^(lo|docker|br-|veth|virbr|tailscale|tun|wg|zt|utun)/;
const plain = ip =>
  String(ip || '')
    .trim()
    .replace(/^::ffff:/i, '')
    .replace(/%.*$/, '')
    .toLowerCase();
// Devices behind one home router share a public IPv4 address, or the first half of an IPv6 one.
// When the server itself is at home it sees private addresses instead: everyone who can reach it that way is nearby.
exports.network = ip => {
  ip = plain(ip);
  if (!ip) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return PRIVATE.test(ip) ? 'lan' : ip;
  if (!ip.includes(':')) return null;
  if (ip === '::1' || /^f[cd]|^fe[89ab]/.test(ip)) return 'lan';
  const [a, b] = ip.split('::'),
    head = a ? a.split(':') : [],
    tail = b ? b.split(':') : [],
    full = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return (
    full
      .slice(0, 4)
      .map(x => parseInt(x || '0', 16).toString(16))
      .join(':') + '::/64'
  );
};
// Behind a proxy every visitor seems to come from the proxy, so read the address it recorded. Only when told to: anyone can fake that header.
exports.clientIp = (req, trustProxy) => {
  const f = trustProxy && req.headers['x-forwarded-for'];
  return f ? String(f).split(',').pop().trim() : req.socket.remoteAddress;
};
// routed: the address used to reach the internet (null when offline). On a phone sharing its connection that's mobile data, which nobody can join through.
exports.pickAddress = (routed, ifaces) => {
  const all = Object.entries(ifaces).flatMap(([name, l]) =>
      (l || []).filter(x => x.family === 'IPv4' || x.family === 4).map(x => ({ name, ip: x.address }))
    ),
    via = all.find(x => x.ip === routed);
  if (routed && !(via && CELL.test(via.name))) return routed;
  const ok = all.filter(
      x => PRIVATE.test(x.ip) && !/^(127|169\.254)\./.test(x.ip) && !CELL.test(x.name) && !VIRTUAL.test(x.name)
    ),
    wifi = ok.find(x => /^(ap|swlan|softap|wlan|wl)/.test(x.name));
  return (wifi || ok[0] || { ip: routed || '127.0.0.1' }).ip;
};
