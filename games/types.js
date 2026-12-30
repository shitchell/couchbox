// What kinds of options there are, for the screen before a game and for Settings alike: what each can be, and what a phone gets to draw it.
//
//   { type: 'switch', label, sub }                                on or off. On, unless default is false
//   { type: 'choice', values: { v: { label } } }                  one of these. The first, unless default says otherwise
//   { type: 'many', values: { v: { label } }, least: 1 }          any number of them, but at least so many (0). default: a list ([])
//     With more than LONG values the phone gets a dropdown with a search instead of a button for each. That works by itself. What helps it:
//     also: v => ['other words to find it by'], likely: (c, p) => [{ v, note }] to have on top, none: (c, p) => what it says with none chosen
//   { type: 'number', min, max, step, unit: n => say('{n} rounds', { n }) }     steps of 1, and it starts at min
//
// label and sub (small print below it, or a function (c, value) => that) are optional. A value can be just its label, if there's nothing else to say about it. More that
// any of them can have:
//   section, short   where it is in Settings, and its name in the line that sums that up: see SECTIONS in settings.js
//   defaultWhen   of a switch: an expression. At first it's on while that's true, instead of default
//   when          an expression: it's only there, and only counts, while that's true. Otherwise it's null. See docs/NOTES.md, Options
//   was           what its default was until 2026-12-30, if that has changed since: see fromOld in options.js
//   show: false   not on a phone, only for games/options.json, which can also change that. It's always the default then
//   bare          of a choice: what conditions see instead of some of its values, { off: false, on: true }. Those will do for it everywhere
//   no            a text: why it's off and can't be switched on. Then nothing else counts
//   refuse(c, v)  the reason why it can't be that right now, or null. It's still shown, and a tap on it says why
// And a value: { label, sub, when }: only offered while that's true. confirm: {title, note, yes}: the phone asks before it sends that.
const say = require('./say');
const isText = v => typeof v === 'string' || typeof v === 'number';
// The key of a value. A number will do for a text that is one: whoever writes options.json can't know. A list won't, though ['en'] would
// pass for 'en' otherwise: phones can send anything.
const keyOf = (values, v) => (isText(v) && Object.hasOwn(values, v) ? String(v) : undefined);
exports.keyOf = keyOf;
const only = (list, values) => [...new Set(list.map(v => keyOf(values, v)))].filter(v => v !== undefined);
exports.only = only;
// What a phone means by v for one of these: { toggle: 'a' } is all of now with that one switched, or a whole list. null: neither.
const listOf = (def, v, now) => {
  const one = v && keyOf(def.values, v.toggle);
  if (one !== undefined && Array.isArray(now))
    return Object.keys(def.values).filter(x => now.includes(x) !== (x === one)); // in our order, or it would look changed
  return Array.isArray(v) ? only(v, def.values) : null;
};
exports.listOf = listOf;
const tidy = n => +n.toFixed(6); // 0.1 + 0.2

const TYPES = {
  switch: {
    standard: def => def.default !== false,
    check: (def, v) => (typeof v === 'boolean' ? v : undefined),
    draw: (def, v) => ({ on: !!v }),
    text: (def, v) => (v ? say('On') : say('Off')),
    range: () => 'true or false',
  },
  choice: {
    standard: def => (def.default === undefined ? Object.keys(def.values)[0] : def.default),
    check: (def, v) => keyOf(def.values, v),
    draw: (def, v, can) => ({ options: offered(def, can).map(x => ({ ...x, on: x.v === v })) }),
    text: (def, v) => labelOf(def.values[v]),
    range: def => 'one of ' + Object.keys(def.values).join(', '),
  },
  many: {
    standard: def => def.default || [],
    // now: what's on, for { toggle: 'a' }, which is what a tap on the phone sends. With a whole list, a quick tap would undo the one before it
    // whenever the page was still behind.
    check(def, v, now) {
      const list = listOf(def, v, now);
      return list && list.length >= (def.least || 0) ? list : undefined;
    },
    // The values of a long one don't travel with every view: the phone asks for them when it's opened (lists.js). of: what to ask for
    draw(def, v, can, of) {
      const least = def.least || 0;
      if (isLong(def)) return { least, of, on: offered(def, can, v || []).map(x => x.v) };
      return { least, options: offered(def, can).map(x => ({ ...x, on: !!v && v.includes(x.v) })) };
    },
    text(def, v, can, none) {
      const on = offered(def, can, v || []),
        all = Object.keys(def.values).filter(x => !can || can(x));
      if (!on.length) return none || say('None');
      return on.length === all.length ? say('All of them') : names(on.map(x => x.label));
    },
    range: def =>
      'a list of ' + (def.least ? 'at least ' + def.least + ' of ' : '') + Object.keys(def.values).join(', '),
  },
  number: {
    standard: def => (def.default === undefined ? def.min : def.default),
    // now: what it is, for { by: 1 }, which is what the phone's + sends. So quick taps can't overtake each other.
    check(def, v, now) {
      const { min, max, step = 1 } = def;
      if (v && Number.isInteger(v.by) && Number.isFinite(now))
        return tidy(Math.min(max, Math.max(min, now + v.by * step)));
      if (!Number.isFinite(v) || v < min || v > max) return undefined;
      return Math.abs(tidy((v - min) / step) % 1) ? undefined : v;
    },
    draw: (def, v) => ({ value: TYPES.number.text(def, v), less: v > def.min, more: v < def.max }),
    text: (def, v) => (def.unit ? def.unit(v) : String(v)),
    range: ({ min, max, step = 1 }) =>
      'a number from ' + min + ' to ' + max + (step === 1 ? '' : ', in steps of ' + step),
  },
};
const labelOf = x => (Object.hasOwn(x, 'label') ? x.label : x);
const LONG = 12;
const isLong = def => def.type === 'many' && Object.keys(def.values).length > LONG;
exports.isLong = isLong;
// The first few by name.
const names = (list, most = 4) =>
  list.length <= most + 1
    ? say.join(', ', ...list)
    : say('{some} and {n} more', { some: say.join(', ', ...list.slice(0, most)), n: list.length - most });
exports.names = names;
// some: only these. There can be hundreds.
const offered = (def, can, some) =>
  Object.keys(def.values)
    .filter(v => (!some || some.includes(v)) && (!can || can(v)))
    .map(v => {
      const x = def.values[v];
      return Object.hasOwn(x, 'label') ? { v, label: x.label, sub: x.sub, confirm: x.confirm } : { v, label: x };
    });
exports.offered = offered;
exports.TYPES = TYPES;
// In words, such as "On" or "Every 3 rounds". none: what to say when nothing in a list is chosen
exports.text = (def, v, can, none) => TYPES[def.type].text(def, v, can, none);
exports.standard = def => TYPES[def.type].standard(def);
// The value, if it's one this option can have, or undefined.
exports.check = (def, v, now) => TYPES[def.type].check(def, dressed(def, v), now);
const dressed = ({ bare = {} }, v) => Object.keys(bare).find(k => bare[k] === v) ?? v;
exports.bare = ({ bare }, v) => (bare && Object.hasOwn(bare, v) ? bare[v] : v);
exports.range = def => TYPES[def.type].range(def);
// What the forms in public/play-options.js draw. can(v): is that one offered now? fixed: nobody can change it. of, none: for a long list
exports.draw = (def, v, { can, fixed, why, of, none } = {}) => ({
  type: def.type,
  label: def.label,
  sub: fixed && why ? why : def.sub,
  ...(fixed && { fixed: true }),
  ...TYPES[def.type].draw(def, v, can, of),
  text: TYPES[def.type].text(def, v, can, none),
});
