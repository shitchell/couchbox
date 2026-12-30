// What a brain that comes with its game is given: exports.brain = ({ clock, between }) => ({ steers, steer }). What it has to be is described
// in player.js, only without games, as that's clear. (A game itself gets games/kit.js.)
module.exports = { ...require('./moving') };
