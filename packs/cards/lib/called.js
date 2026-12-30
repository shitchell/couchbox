// What a hand of cards is called, for poker.js. Its value is from cards.js.
module.exports = ({ say }) => {
  const ONE = [...'23456789', '10', say('Jack'), say('Queen'), say('King'), say('Ace')],
    FACES = { 9: say('Jacks'), 10: say('Queens'), 11: say('Kings'), 12: say('Aces') },
    many = r => FACES[r] || say('{n}s', { n: ONE[r] });
  // What a hand is called, from its value: on its own, and where it differs, inside "Ann wins 500 with …".
  function called(v) {
    const digit = i => Math.floor(v / 13 ** i) % 13,
      a = digit(4),
      b = digit(3),
      card = ONE[a],
      cards = many(a),
      pair = many(b);
    return [
      [say('{card} high', { card })],
      [say('Pair of {cards}', { cards }), say('a pair of {cards}', { cards })],
      [say('Two pair, {cards} and {pair}', { cards, pair })],
      [say('Three {cards}', { cards })],
      [say('Straight, {card} high', { card }), say('a straight, {card} high', { card })],
      [say('Flush, {card} high', { card }), say('a flush, {card} high', { card })],
      [
        say('Full house, {cards} over {pair}', { cards, pair }),
        say('a full house, {cards} over {pair}', { cards, pair }),
      ],
      [say('Four {cards}', { cards })],
      a === 12
        ? [say('Royal flush')]
        : [say('Straight flush, {card} high', { card }), say('a straight flush, {card} high', { card })],
    ][Math.floor(v / 13 ** 5)];
  }
  // {name, as} of a value from score() or best(). Both are texts to show.
  return v => {
    const [name, as = name] = called(v);
    return { name, as };
  };
};
