// The rules before a game, as the TV shows them (public/tv-splash.js draws it). A game says, all of it optional but rules:
//   rules     what to know, in order, 2 to 4: a text, or { text, pic, when }. pic: a name in public/signs.js, or in PICTURES
//   scoring   what counts, at most 4: { n: '+50', what: say('a bite'), when }
//   thumb     what your thumb does: a name in THUMBS in public/tv-splash.js, or (options, c) => one
//   poster    { svg }: a drawing of 160 x 90 that takes turns with the picture of the game, for when that says better what it's about
//   demo, legend   for those who can't read: see docs/NOTES.md
// when: (options, c) => is this one for what was chosen? options is c.g.opt, so { when: o => o.coffee }.
const say = require('./say'),
  packs = require('./packs'),
  { clean } = require('./look');
const picked = (c, list) => (list || []).filter(x => !x.when || x.when(c.g.opt || {}, c));
const rules = (c, g) => picked(c, g.rulesNow ? g.rulesNow(c) : g.rules).map(r => (r.text ? r : { text: r }));
exports.rules = rules;
exports.tv = (c, id, g, note) => ({
  kicker: say('How to play'),
  splash: {
    id,
    name: g.name,
    color: g.color,
    icon: g.icon,
    rules: rules(c, g).map(({ text, pic }) => ({ text, pic })),
    points: picked(c, g.scoring).map(({ n, what }) => ({ n, what })),
    thumb: typeof g.thumb === 'function' ? g.thumb(c.g.opt || {}, c) : g.thumb,
    demo: g.demo,
    legend: g.legend,
    poster: g.poster,
    shot: g.shot ? packs.address(id, 'shot-' + id + '.jpg') : undefined,
  },
  note,
  look: clean(id, g.look),
});
