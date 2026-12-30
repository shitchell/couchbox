// What we know about the people here when choosing words and questions: their languages and countries.
// Bots always get English, and don't count when choosing questions.
const say = require('./say');
const { draw, names } = require('./types'),
  labels = require('./labels');
// Where people can be from: every country, and places that people would say instead of one. Their names: say.region.
const COUNTRIES = Object.fromEntries(
  `AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR
  CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU
  ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN
  MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC
  SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS XK YE
  YT ZA ZM ZW`
    .split(/\s+/)
    .map(code => [code, say.region(code)])
);
exports.COUNTRIES = COUNTRIES;
// What people type for them, apart from the names in each language.
const ALSO = {
  AE: 'UAE, Dubai, Abu Dhabi',
  CD: 'DR Congo, DRC',
  CI: 'Ivory Coast',
  CV: 'Cape Verde',
  CZ: 'Czech Republic',
  CN: 'Tsina',
  ES: 'Espanya',
  GB: 'UK, England, Scotland, Wales, Northern Ireland, Great Britain',
  JP: 'Hapon, Nippon',
  MM: 'Burma',
  MO: 'Macau',
  NL: 'Holland',
  PH: 'Pinas',
  SZ: 'Swaziland',
  TL: 'East Timor',
  TR: 'Turkey',
  US: 'USA, U.S., America, the States',
};
const isCountry = code => typeof code === 'string' && /^[A-Z]{2}$/.test(code);
exports.isCountry = isCountry;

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
    place = names(from.map(say.region));
  return !from.length ? null : by === 'guess' ? say('{place} (a guess)', { place }) : place;
};
exports.where = where;
// "Where I'm from" as an option (types.js): the player's own in settings.js, and the host's for everybody else, below.
const FROM = {
  type: 'many',
  values: COUNTRIES,
  also: code => [...(ALSO[code] || '').split(', '), ...['fil', 'zh-Hant'].map(l => say.regionName(l, code))],
  none: (c, p) => where(p) || say('Not set'),
  // Who hasn't said: our guess. Then what the others here have said (a guess about somebody is only for them and the host), and the countries
  // we have questions about.
  likely(c, p) {
    const guess = p.guess || p.region,
      others = c.around.filter(x => x !== p && !x.bot).flatMap(said);
    return [
      ...(guess ? [{ v: guess, note: say('Our guess') }] : []),
      ...[...others, ...labels.countries()].map(v => ({ v })),
    ];
  },
};
exports.FROM = FROM;
// What the host sees of it: a guess counts as nothing chosen yet.
const said = p => {
  const { from, by } = places(p);
  return by === 'guess' ? [] : from;
};
exports.said = said;
// For the host's settings.
exports.list = c =>
  c.around
    .filter(p => !p.bot)
    .map(p => ({
      id: p.id,
      name: p.name,
      color: p.color,
      icon: p.icon,
      fixed: places(p).by === 'host',
      from: draw(FROM, said(p), { of: 'place.' + p.id, none: FROM.none(c, p) }),
    }));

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
