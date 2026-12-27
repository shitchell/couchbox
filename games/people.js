// What we know about the people here when choosing words and questions: their languages and countries.
// Bots always get English, and don't count when choosing questions.
const say = require('./say');
// The countries people can pick. To offer another: one line here, and its Taglish in lang/tl.js.
// Questions can be about any country, and a guess can be one that isn't here.
const COUNTRIES = {
  US: say('United States'),
  PH: say('Philippines'),
  CA: say('Canada'),
  MX: say('Mexico'),
  GB: say('United Kingdom'),
  IE: say('Ireland'),
  AU: say('Australia'),
  NZ: say('New Zealand'),
  JP: say('Japan'),
  SG: say('Singapore'),
  IN: say('India'),
  DE: say('Germany'),
};
exports.COUNTRIES = COUNTRIES;
const isCountry = code => typeof code === 'string' && /^[A-Z]{2}$/.test(code);
exports.isCountry = isCountry;
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const countryName = code => COUNTRIES[code] || names.of(code);

const langOf = p => (p && !p.bot && p.prefs && Object.hasOwn(say.LANGUAGES, p.prefs.lang) ? p.prefs.lang : 'en');
exports.langOf = langOf;
// c needs only settings and host here.
const tvLang = ({ settings, host }) => (Object.hasOwn(say.LANGUAGES, settings.tvLang) ? settings.tvLang : langOf(host));
exports.tvLang = tvLang;

// Where someone is from, whichever is known first: what the host picked for them in this room, what they picked themselves
// (which travels with their phone), a guess from their internet address, or the region of their browser's language.
const places = p => {
  if (p.place) return { from: p.place, by: 'host' };
  if (p.prefs && p.prefs.from && p.prefs.from.length) return { from: p.prefs.from, by: 'them' };
  const guess = p.guess || p.region;
  return { from: guess ? [guess] : [], by: 'guess' };
};
const countriesOf = p => places(p).from;
exports.countriesOf = countriesOf;
// The countries as text, or null when we have no idea.
const where = p => {
  const { from, by } = places(p),
    place = say.join(', ', ...from.map(countryName));
  return !from.length ? null : by === 'guess' ? say('{place} (a guess)', { place }) : place;
};
exports.where = where;
// For the host's settings.
exports.list = c =>
  c.around
    .filter(p => !p.bot)
    .map(p => {
      const { from, by } = places(p);
      return {
        id: p.id,
        name: p.name,
        color: p.color,
        icon: p.icon,
        where: where(p) || say('Not set'),
        fixed: by === 'host',
        options: Object.keys(COUNTRIES).map(v => ({ v, label: COUNTRIES[v], on: from.includes(v) })),
      };
    });

// ---- which questions make sense for the people playing. label: see labels.js
const everyLang = c => [...new Set([...c.here.filter(p => !p.bot).map(langOf), tvLang(c)])];
exports.everyLang = everyLang;
exports.speaks = c => {
  const langs = everyLang(c);
  return ({ only, not }) => langs.every(l => (!only.length || only.includes(l)) && !not.includes(l));
};
exports.knows = c => {
  const all = c.here
      .filter(p => !p.bot)
      .map(countriesOf)
      .filter(l => l.length),
    some = c.settings.places === 'all' ? 'every' : 'some';
  return ({ where }) => !where.length || !all.length || all[some](mine => mine.some(x => where.includes(x)));
};
