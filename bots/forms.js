// Shared by the brains for the word and drawing games.
const board = b => b.board.v || {};
// The options that aren't our own.
const choices = b => b.v.options.filter(x => !x.mine);
const write = (b, text) => text && { t: 'act', a: { text, key: b.v.input.key } };
const sketch = (b, drawing) => drawing && drawing.length > 0 && { t: 'act', a: { drawing, key: b.v.draw.key } };
// Good eyes find the truth more often, but never always.
const sharp = b => b.chance(0.15 + 0.65 * b.skill);
module.exports = { board, choices, sharp, sketch, write };
