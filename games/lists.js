// The values of a long list (types.js), for the phone that has just opened it: what's chosen and likely first, then the rest from A to Z.
// They aren't in the views, as there can be hundreds of them, and a view goes out with every tap.
const say = require('./say'),
  { ALWAYS, decide, known } = require('./options'),
  { MINE } = require('./settings'),
  { FROM, said } = require('./people'),
  { isLong, offered } = require('./types');

// of: 'mine.from', 'room.places', 'pin.theme', or 'place.<player>' for where the host says somebody is from. Only for who can see it.
function find(c, p, of) {
  const at = typeof of === 'string' ? of.indexOf('.') : -1,
    [scope, key] = at < 0 ? [] : [of.slice(0, at), of.slice(at + 1)];
  if (scope === 'mine') {
    const def = MINE.find(x => x.id === key);
    return def && { def, on: p.prefs[key], who: p };
  }
  if (scope === 'place') {
    const who = c.host === p && c.all.find(x => x.id === key && !x.bot);
    return who && { def: FROM, on: said(who), who };
  }
  if (!Object.hasOwn(known, scope) || !Object.hasOwn(known[scope], key)) return;
  if (p !== (ALWAYS.includes(scope) ? c.host : c.lead)) return;
  const { there, shown, value, can } = decide(c, ALWAYS.includes(scope) ? undefined : scope).about[of];
  return there && shown && { def: known[scope][key], on: value, can, who: p };
}
// [{v, label, note, top: it belongs on top, also: other words for it}] in this language, or undefined.
exports.of = (c, p, of, lang) => {
  const { def, on, can, who } = find(c, p, of) || {};
  if (!def || !isLong(def)) return;
  const all = offered(def, can),
    likely = def.likely ? def.likely(c, who) : [],
    top = [...new Set([...all.filter(x => (on || []).includes(x.v)).map(x => x.v), ...likely.map(x => x.v)])],
    rank = v => (top.includes(v) ? top.indexOf(v) : top.length),
    { compare } = new Intl.Collator(lang === 'tl' ? 'en' : lang, { numeric: true });
  return all
    .map(({ v, label, sub }) => {
      const name = say.render(lang, label),
        others = [...Object.keys(say.LANGUAGES).map(l => say.render(l, label)), ...(def.also ? def.also(v) : [])],
        also = [...new Set(others)].filter(x => x && x !== name),
        note = (likely.find(x => x.v === v && x.note) || {}).note || sub;
      return {
        v,
        label: name,
        ...(note && { note }),
        ...(top.includes(v) && { top: true }),
        ...(also.length && { also }),
      };
    })
    .sort((a, b) => rank(a.v) - rank(b.v) || compare(a.label, b.label));
};
