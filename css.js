// The variables in public/vars.css, filled in as pages are sent: the TV may be Chrome 47, which doesn't know them.
const USE = /var\((--[^()]*)\)/g;

// Puts the values into a stylesheet, or a script that draws. unknown: called with each name that isn't there.
const fill = (text, vars, unknown) =>
  text.replace(USE, (use, name) => {
    if (vars.has(name)) return vars.get(name);
    unknown(name);
    return use;
  });

// What's in vars.css, by name. A variable can use the ones above it.
function read(text, unknown) {
  const vars = new Map();
  for (const [, name, value] of text.replace(/\/\*[^]*?\*\//g, '').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
    vars.set(name, fill(value.trim(), vars, unknown));
  return vars;
}
// What the TV may not know either. In styles with the values put in.
const MODERN = /\bgap:|clamp\(|inset:|var\(|grid|aspect-ratio|min\(|calc\((?:[^()]|\([^()]*\))*calc\(/;
module.exports = { fill, MODERN, read };
