// What a pack needs, and whether it's there (packs.js). In pack.json:
//   "version": "1.2", "needs": { "arcade": ">=1.2", "couchbox": "^0.2" }
// A version is 1 to 4 numbers: 1.2 is the same as 1.2.0.0. A range is a small part of what npm has:
//   *         any version, or none      1.2      any 1.2, such as 1.2.7       1.2.3    that one, also 1.2.3.7
//   >=1.2     also > < <=               ^1.2     from 1.2 to before 2         ^0.2     from 0.2 to before 0.3
//   >=1.2 <3  all of them
// To need a pack is to need its folder here, in that version, not that it's switched on: a switch takes games off a menu, and what others
// use of them is still there. So two packs that need each other are fine.
const VERSION = /^\d{1,6}(\.\d{1,6}){0,3}$/;
const read = v => {
  if (typeof v !== 'string' || !VERSION.test(v)) throw Error('“' + v + '” isn’t a version: it should be like "1.2"');
  return v.split('.').map(Number);
};
const compare = (a, b) => [0, 1, 2, 3].map(i => (a[i] || 0) - (b[i] || 0)).find(d => d) || 0;
// The next one after all that begin with these numbers: 1.2 -> 1.3
const next = (v, i = v.length - 1) => [...v.slice(0, i), v[i] + 1];
// A range to [{is: '>=', v: [1, 2]}], all of which have to be true.
function range(text) {
  if (typeof text !== 'string' || !text.trim()) throw Error('“' + text + '” isn’t a range of versions: "*" is for any');
  return text
    .trim()
    .replace(/([<>=^])\s+/g, '$1')
    .split(/\s+/)
    .flatMap(part => {
      if (part === '*') return [];
      const [, is, rest] = /^(>=|<=|>|<|\^)?(.*)$/.exec(part),
        v = read(rest);
      if (is && is !== '^') return { is, v };
      // ^: the first number that isn't 0 stays. Without anything: all that begin like that.
      const first = v.findIndex(n => n),
        till = is ? next(v, first < 0 ? v.length - 1 : first) : v.length < 4 && next(v);
      return [{ is: '>=', v }, till ? { is: '<', v: till } : { is: '<=', v }];
    });
}
const TRUE = { '>=': d => d >= 0, '>': d => d > 0, '<=': d => d <= 0, '<': d => d < 0 };
// null: it's fine. 'old': a newer one would do. 'new': only an older one would.
function differs(version, wanted) {
  const all = range(wanted);
  if (!all.length) return null;
  if (version == null) return 'old';
  const no = all.find(({ is, v }) => !TRUE[is](compare(read(version), v)));
  return no ? (no.is[0] === '>' ? 'old' : 'new') : null;
}
// "1.2 or newer, but older than 2"
function words(wanted) {
  const say = { '>=': v => v + ' or newer', '>': v => 'newer than ' + v, '<=': v => v + ' or older', '<': v => 'older than ' + v }, // prettier-ignore
    all = range(wanted).map(({ is, v }) => ({ is, v: v.join('.') }));
  if (VERSION.test(wanted.trim())) return wanted.trim();
  return all.map(({ is, v }) => say[is](v)).join(', but ');
}
// Which packs can't be used here? packs: {id: {name, version, needs}}. couchbox: our own version.
// {id: {id: what it needs, name, wanted, version: what there is, why: 'missing', 'old', 'new', or 'aside': that one can't be used itself}}
exports.unmet = (packs, couchbox) => {
  const out = { __proto__: null },
    find = (needs = {}) => {
      const no = Object.entries(needs).map(([id, wanted]) => {
        const it = id === 'couchbox' ? { name: 'Couchbox', version: couchbox } : packs[id],
          why = !it ? 'missing' : differs(it.version, wanted) || (out[id] ? 'aside' : null);
        return why && { id, wanted, why, name: it ? it.name : id[0].toUpperCase() + id.slice(1), version: it && it.version }; // prettier-ignore
      });
      return no.find(x => x && x.why !== 'aside') || no.find(Boolean); // what has to be done first
    };
  // Again until nothing changes, as one that's set aside may take others with it.
  for (let more = true; more;) {
    more = false;
    for (const [id, { needs }] of Object.entries(packs)) {
      const no = !out[id] && find(needs);
      if (no) more = !!(out[id] = no);
    }
  }
  return out;
};
// For whoever runs the server.
exports.explain = (name, { name: other, wanted, version, why }) => {
  const which = words(wanted),
    rest =
      why === 'missing'
        ? ', which isn’t here'
        : why === 'aside'
          ? ', which is set aside itself'
          : ', and this is ' + (version || 'one without a "version"');
  return name + ' is set aside: it needs ' + other + (which && ' ' + which) + rest;
};
Object.assign(exports, { compare, differs, range, read, words });
