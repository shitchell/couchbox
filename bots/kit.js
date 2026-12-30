// What a brain that comes with its game is given: exports.brain = ({ clock, between }) => ({ steers, steer }). What it has to be is described
// in player.js, only without games, as that's clear. (A game itself gets games/kit.js.)
const { pool } = require('../games/pools'),
  { ask, choice, drawingPrompt, line, readDrawing } = require('./claude'),
  { draw, rank, strokes } = require('./doodles'),
  { board, choices, sketch, write } = require('./forms'),
  { once, sentence } = require('./words');
module.exports = {
  ...require('./moving'), // for joysticks and the like
  pool,
  forms: { board, choices, sketch, write }, // what's on the screens, and answers to send
  words: { once, sentence }, // something silly to say
  doodles: { draw, rank, strokes }, // drawings of what a text says, and the other way round
  claude: { ask, choice, drawingPrompt, line, readDrawing }, // for claude(b)
  area: require('./area'), // the map of where we are, with all that's on it: area(the id in the view's map)
  picture: require('./picture'), // drawings as an image, for claude(b)
};
