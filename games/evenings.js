// What kind of evening it is: one tap by the host that decides several things at once, such as how grown-up it may get and which packs are
// on. It's the option room.evening, first in Settings and on the host's menu until the first game.
//   name, about    on the phone
//   default        what options are then, as in options.json: {'room.level': 'G', 'packs.farm': true}. The host can change each afterwards.
//                  One that isn't here, such as a pack, doesn't matter
//   when           only offered while that's true: docs/expr.md
// options.json can add more, or change these: "evenings": { "office": { "name": "Office party", "default": { "room.horns": false } } }, and
// "party": false takes one away. How it works is in options.js. It's over when everybody has been gone for a while (room.js).
const say = require('./say');
exports.EVENINGS = {
  usual: { name: say('As usual'), about: say('Something for everybody'), default: {} },
  kids: {
    name: say('Small children too'),
    about: say('With games for them, and no bets or mean tricks'),
    default: { 'room.level': 'G', 'packs.farm': true },
  },
  party: { name: say('Party'), about: say('For teenagers and up'), default: { 'room.level': 'PG-13' } },
  christmas: {
    name: say('Christmas'),
    about: say('Lots of questions about it'),
    when: 'time.month == 12',
    default: { 'packs.christmas': 'lots' },
  },
  grownups: {
    name: say('Only grown-ups'),
    about: say('Rude words are fine'),
    default: { 'room.level': 'R', 'packs.afterdark': true },
  },
};
