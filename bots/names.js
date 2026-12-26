// All start with "Bot", so bots (also from another window) can tell people from bots, and so can people.
const NAMES = 'Ada,Bolt,Chip,Dot,Echo,Fuzz,Gizmo,Hal,Iggy,Jinx,Kit'.split(',').map(x => 'Bot ' + x);
exports.NAMES = NAMES;
// The TV adds things after a name, like points.
exports.isBot = name => NAMES.some(x => String(name).startsWith(x));
