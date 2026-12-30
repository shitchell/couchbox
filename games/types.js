// What kinds of options there are, for the screen before a game and for Settings alike: what each can be, and what a phone gets to draw it.
//
//   { type: 'switch', label, sub }                                on or off. On, unless default is false
//   { type: 'choice', values: { v: { label } } }                  one of these. The first, unless default says otherwise
//   { type: 'many', values: { v: { label } }, least: 1 }          any number of them, but at least so many (0). default: a list ([])
//   { type: 'number', min, max, step, unit: n => say('{n} rounds', { n }) }     steps of 1, and it starts at min
//
// label and sub (small print below it) are optional. A value can be just its label, if there's nothing else to say about it. More that
// any of them can have:
//   when          an expression: it's only there, and only counts, while that's true. Otherwise it's null. See docs/NOTES.md, Options
//   refuse(c, v)  the reason why it can't be that right now, or null. It's still shown, and a tap on it says why
// And a value: { label, when }: only offered while that's true.
const isText = v => typeof v === 'string' || typeof v === 'number';
// The key of a value. A number will do for a text that is one: whoever writes options.json can't know. A list won't, though ['en'] would
// pass for 'en' otherwise: phones can send anything.
const keyOf = (values, v) => (isText(v) && Object.hasOwn(values, v) ? String(v) : undefined);
exports.keyOf = keyOf;
const only = (list, values) => [...new Set(list.map(v => keyOf(values, v)))].filter(v => v !== undefined);
exports.only = only;
const tidy = n => +n.toFixed(6); // 0.1 + 0.2

const TYPES = {
  switch: {
    standard: def => def.default !== false,
    check: (def, v) => (typeof v === 'boolean' ? v : undefined),
    draw: (def, v) => ({ on: !!v }),
    range: () => 'true or false',
  },
  choice: {
    standard: def => (def.default === undefined ? Object.keys(def.values)[0] : def.default),
    check: (def, v) => keyOf(def.values, v),
    draw: (def, v, can) => ({ options: offered(def, can).map(x => ({ ...x, on: x.v === v })) }),
    range: def => 'one of ' + Object.keys(def.values).join(', '),
  },
  many: {
    standard: def => def.default || [],
    check(def, v) {
      const list = Array.isArray(v) ? only(v, def.values) : null;
      return list && list.length >= (def.least || 0) ? list : undefined;
    },
    draw: (def, v, can) => ({
      least: def.least || 0,
      options: offered(def, can).map(x => ({ ...x, on: !!v && v.includes(x.v) })),
    }),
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
    draw: (def, v) => ({ value: def.unit ? def.unit(v) : String(v), less: v > def.min, more: v < def.max }),
    range: ({ min, max, step = 1 }) =>
      'a number from ' + min + ' to ' + max + (step === 1 ? '' : ', in steps of ' + step),
  },
};
const offered = (def, can) =>
  Object.entries(def.values)
    .filter(([v]) => !can || can(v))
    .map(([v, x]) => ({ v, label: Object.hasOwn(x, 'label') ? x.label : x }));
exports.TYPES = TYPES;
exports.standard = def => TYPES[def.type].standard(def);
// The value, if it's one this option can have, or undefined.
exports.check = (def, v, now) => TYPES[def.type].check(def, v, now);
exports.range = def => TYPES[def.type].range(def);
// What the forms in public/play-options.js draw. can(v): is that one offered now? fixed: nobody can change it.
exports.draw = (def, v, { can, fixed, why } = {}) => ({
  type: def.type,
  label: def.label,
  sub: fixed && why ? why : def.sub,
  ...(fixed && { fixed: true }),
  ...TYPES[def.type].draw(def, v, can),
});
// The older way to write a game's options: groups of choices, {key: {value: {label}}}, and defaults, {key: value}, or {key: [values]} where
// any number can be on. Something that has a type already stays as it is.
exports.fromGroups = (groups, defaults = {}) =>
  Object.fromEntries(
    Object.entries(groups).map(([key, x]) => {
      if (typeof x.type === 'string') return [key, key in defaults ? { ...x, default: defaults[key] } : x];
      const many = Array.isArray(defaults[key]);
      return [key, { type: many ? 'many' : 'choice', values: x, default: defaults[key], ...(many && { least: 1 }) }];
    })
  );
