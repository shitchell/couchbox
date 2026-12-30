// What's wrong with options.json, in words for whoever wrote it: names and values that don't exist, and conditions that can't be read or can
// never hold. It goes in the log each time the games are loaded, and `npm run options` ends with it. Nothing here changes what happens:
// options.js leaves out what it can't use.
const options = require('./options'),
  say = require('./say'),
  { bare, check, range } = require('./types'),
  { ExprError, parse } = require('./when/expr');
const { ALWAYS } = options;
const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v),
  text = v => JSON.stringify(v),
  or = list => list.join(', ');

const optionsOf = (id, games) => (id in games ? games[id].options : null);

// Every {kind, a, b, c} in a condition: see ExprNode in when/expr.js.
const nodes = n =>
  !n || typeof n !== 'object' || n instanceof RegExp
    ? []
    : Array.isArray(n)
      ? n.flatMap(nodes)
      : [n, ...[n.a, n.b, n.c].flatMap(nodes)];
const paths = tree => nodes(tree).filter(n => n.kind === 'path').map(n => n.a); // prettier-ignore
const read = when => {
  try {
    return parse(when);
  } catch {
    return null;
  }
};
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  numeric = v => (String(+v) === v ? +v : v); // as conditions see it

function problems(games) {
  const { raw, broken } = options.file(),
    found = [],
    has = id => Object.hasOwn(Object(games), id) || id in Object(games),
    defOf = (scope, key) => {
      const defs = ALWAYS.includes(scope) ? options.known[scope] : has(scope) && optionsOf(scope, games);
      return defs && Object.hasOwn(defs, key) ? defs[key] : null;
    };
  if (broken) return ['it can’t be read, so all of it is ignored: ' + broken];
  if (!isObject(raw)) return ['it should be {"snake": {...}, "room": {...}, "rules": [...]}'];
  const enums = {
    'game.id': Object.keys(games),
    'time.day': DAYS,
    'tv.lang': Object.keys(say.LANGUAGES),
    'players.languages': Object.keys(say.LANGUAGES),
  };

  // about: the games whose options it can look at
  function condition(where, when, about) {
    if (typeof when !== 'string') return found.push(where + ' should be a text such as "players.count > 6"');
    let tree;
    try {
      tree = parse(when);
    } catch (e) {
      if (!(e instanceof ExprError)) throw e;
      return found.push(where + ' can’t be read: ' + e.message + ' at letter ' + (e.pos + 1) + ' of ' + text(when));
    }
    const optionAt = ([scope, key]) =>
      ALWAYS.includes(scope)
        ? [defOf(scope, key)].filter(Boolean)
        : scope === 'options'
          ? about.map(id => defOf(id, key)).filter(Boolean)
          : [];
    for (const path of paths(tree)) {
      const [first, second] = path,
        name = path.join('.');
      if (Object.hasOwn(options.ABOUT, first + '.' + second) || optionAt(path).length) continue;
      const near =
        second === undefined && about.some(id => defOf(id, first)) ? 'options.' : defOf('room', first) && 'room.';
      found.push(
        where +
          ': there’s no ' +
          name +
          (first === 'options' && about.length === 1 ? ' in ' + about[0] : '') +
          ', so that’s always null' +
          (second === undefined && near ? '. Did you mean ' + near + first + '?' : '')
      );
    }
    // Compared with something it can never be
    const never = (path, v) => {
      if (v === null) return false;
      const name = path.join('.'),
        defs = optionAt(path);
      if (enums[name]) return !enums[name].includes(v);
      if (!defs.length) return false;
      return defs.every(def =>
        def.values
          ? !Object.keys(def.values).some(x => numeric(bare(def, x)) === v)
          : def.type === 'switch'
            ? typeof v !== 'boolean'
            : check(def, v) === undefined
      );
    };
    for (const { a: op, b: left, c: right } of nodes(tree).filter(n => n.kind === 'cmp')) {
      const pairs = ['==', '!='].includes(op)
        ? [
            [left, right],
            [right, left],
          ]
        : ['in', 'not in'].includes(op)
          ? right.kind === 'list'
            ? right.a.map(x => [left, x])
            : [[right, left]]
          : [];
      for (const [path, lit] of pairs)
        if (path.kind === 'path' && lit.kind === 'lit' && never(path.a, lit.a))
          found.push(where + ': ' + path.a.join('.') + ' is never ' + text(lit.a));
    }
  }
  function value(where, scope, key, v) {
    const def = defOf(scope, key);
    if (!def)
      return found.push(
        where +
          ': ' +
          (!ALWAYS.includes(scope) && !has(scope)
            ? 'there’s no game called ' + text(scope) + ' (they are ' + or(Object.keys(games)) + ')'
            : scope + ' has no option ' + text(key) + ' (it has ' + (or(Object.keys((ALWAYS.includes(scope) ? options.known[scope] : optionsOf(scope, games)) || {})) || 'none') + ')') // prettier-ignore
      );
    if (v !== undefined && check(def, v) === undefined)
      found.push(where + ': ' + scope + '.' + key + ' can’t be ' + text(v) + ', only ' + range(def));
  }

  const { rules = [], evenings = {}, ...scopes } = raw;
  if (!isObject(evenings)) found.push('"evenings" should be {"office": {"name": "Office party", "default": {...}}}');
  else
    for (const [id, x] of Object.entries(evenings)) {
      const where = 'evening ' + id;
      if (x === false) continue; // it's taken away
      if (!/^[a-z][a-z0-9]*$/.test(id)) found.push(where + ' should have only small letters and digits in its name');
      if (!isObject(x) || !(x.default === undefined || isObject(x.default))) {
        found.push(where + ' should be {"name": ..., "about": ..., "default": {"packs.office": true}}, or false');
        continue;
      }
      for (const k of Object.keys(x).filter(k => !['name', 'about', 'when', 'default'].includes(k)))
        found.push(where + ' has ' + text(k) + ', which means nothing: only "name", "about", "when" and "default" do');
      for (const k of ['name', 'about'])
        if (x[k] !== undefined && typeof x[k] !== 'string') found.push(where + ', ' + k + ': should be a text');
      if (x.when !== undefined) condition(where + ', when', x.when, Object.keys(games));
      for (const [at, v] of Object.entries(x.default || {})) {
        const [scope, ...key] = at.split('.');
        value(where, scope, key.join('.'), v);
      }
    }
  for (const [scope, its] of Object.entries(scopes)) {
    if (!ALWAYS.includes(scope) && !has(scope)) {
      value(text(scope), scope);
      continue;
    }
    if (!isObject(its)) {
      found.push(scope + ' should be {"option": {"default": ..., "show": ...}}');
      continue;
    }
    for (const [key, it] of Object.entries(its)) {
      const where = scope + '.' + key;
      if (!isObject(it)) {
        found.push(where + ' should be {"default": ..., "show": ...}');
        continue;
      }
      value(where, scope, key, it.default);
      for (const k of Object.keys(it).filter(k => !['default', 'show'].includes(k)))
        found.push(where + ' has ' + text(k) + ', which means nothing: only "default" and "show" do');
      if (typeof it.show !== 'boolean' && it.show !== undefined)
        condition(where + ', show', it.show, ALWAYS.includes(scope) ? Object.keys(games) : [scope]);
    }
  }
  // Not from options.json, but nobody else looks at these.
  for (const [id, { defaultWhen }] of Object.entries(options.known.packs))
    if (defaultWhen !== undefined) condition('pack.json of ' + id + ', on', defaultWhen, Object.keys(games));
  if (!Array.isArray(rules)) found.push('"rules" should be a list: [{"when": ..., "set": {...}}]');
  else
    rules.forEach((r, i) => {
      const where = 'rule ' + (i + 1);
      if (!isObject(r)) return found.push(where + ' should be {"when": ..., "set": {...}}');
      for (const k of Object.keys(r).filter(k => !['when', 'set', 'default', 'why'].includes(k)))
        found.push(where + ' has ' + text(k) + ', which means nothing: only "when", "set", "default" and "why" do');
      if (r.why !== undefined && typeof r.why !== 'string') found.push(where + ', why: should be a text');
      if (r.set === undefined && r.default === undefined)
        found.push(where + ' has no "set" or "default", so it does nothing');
      for (const kind of ['set', 'default']) {
        if (r[kind] === undefined) continue;
        if (!isObject(r[kind])) found.push(where + ', ' + kind + ': should be {"snake.speed": "chill"}');
        else
          for (const [at, v] of Object.entries(r[kind])) {
            const [scope, ...key] = at.split('.');
            if (!key.length)
              found.push(
                where + ', ' + kind + ': ' + text(at) + ' should be "game.option", "room.setting" or "packs.pack"'
              );
            else value(where + ', ' + kind, scope, key.join('.'), v);
          }
      }
      if (r.when != null && r.when !== '') condition(where + ', when', r.when, gamesIn(r, games));
    });
  for (const list of circles(games))
    found.push(list.join(' and ') + ' depend on each other. That works, but what you get may not be what you meant');
  return found;
}
// The games a rule is about, or all of them if it doesn't say.
function gamesIn(r, games) {
  const keys = ['set', 'default'].flatMap(kind => (isObject(r[kind]) ? Object.keys(r[kind]) : [])),
    some = [...new Set(keys.map(at => at.split('.')[0]))].filter(id => !ALWAYS.includes(id) && id in games);
  return some.length ? some : Object.keys(games);
}
// Options that depend on each other in a circle, each circle once.
function circles(games) {
  const needs = {}, // 'snake.speed' -> what its conditions look at
    add = (at, when, about) => {
      const tree = typeof when === 'string' && read(when);
      if (!tree) return;
      for (const [scope, key] of paths(tree))
        if (key && ALWAYS.includes(scope)) (needs[at] = needs[at] || new Set()).add(scope + '.' + key);
        else if (key && scope === 'options')
          for (const id of about) (needs[at] = needs[at] || new Set()).add(id + '.' + key);
    },
    { raw, rules } = options.file();
  for (const [scope, defs] of Object.entries(options.known))
    for (const [key, def] of Object.entries(defs)) {
      const at = scope + '.' + key,
        about = ALWAYS.includes(scope) ? Object.keys(games) : [scope],
        it = isObject(raw[scope]) && raw[scope][key];
      add(at, def.when, about);
      add(at, def.defaultWhen, about);
      for (const v of Object.values(def.values || {})) add(at, v.when, about);
      if (isObject(it)) add(at, it.show, about);
    }
  for (const r of rules)
    for (const kind of ['set', 'default'])
      for (const at of Object.keys(isObject(r[kind]) ? r[kind] : {})) add(at, r.when, gamesIn(r, games));
  const found = new Map();
  const walk = (at, trail) => {
    const i = trail.indexOf(at);
    if (i >= 0) {
      const circle = trail.slice(i);
      if (circle.length > 1) found.set([...circle].sort().join(), circle); // what looks at itself only is fine
      return;
    }
    if (done.has(at)) return;
    for (const next of needs[at] || []) walk(next, [...trail, at]);
    done.add(at);
  };
  const done = new Set();
  for (const at of Object.keys(needs)) walk(at, []);
  return found.values();
}
// It must never keep the games from loading, whatever is in there.
exports.problems = games => {
  try {
    return problems(games);
  } catch (e) {
    return ['couldn’t be checked: ' + e.message];
  }
};
