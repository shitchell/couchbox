// The language of conditions is deckwall's: the same examples have to come out the same here (test/when/*.json, see games/when/).
const { assert } = require('./helpers'),
  expr = require('../games/when/expr'),
  rules = require('../games/when/rules'),
  exprs = require('./when/expr-vectors.json'),
  specs = require('./when/rules-vectors.json');
const { warn } = console;
console.warn = () => {}; // it says which ones can't be read
assert(exprs.length > 200 && specs.length >= 25, 'where are they?');
for (const { expr: src, ctx = {}, result, error, note } of exprs) {
  const what = src + (note ? '  (' + note + ')' : '');
  if (error) {
    assert.throws(() => expr.evaluate(src, ctx), expr.ExprError, what);
    assert.equal(expr.matches(src, ctx), src === '', what); // no condition at all always holds
  } else {
    assert.deepStrictEqual(expr.evaluate(src, ctx), result, what);
    assert.equal(expr.matches(src, ctx), expr.truthy(result), what);
  }
}
for (const [i, v] of specs.entries()) {
  const more = v.fn === 'resolve_value' && 'default' in v ? [v.default] : [];
  assert.deepStrictEqual(rules[v.fn](v.spec, v.ctx, ...more), v.result, i + ': ' + v.fn + ' ' + (v.note || ''));
}
for (const all of [undefined, null, '']) assert.equal(expr.matches(all, {}), true);
console.warn = warn;
console.log(exprs.length + ' expressions and ' + specs.length + ' rules');
console.log('PASS');
