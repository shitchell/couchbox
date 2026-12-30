// The rules of blackjack, for the game (blackjack.js) and for bots (blackjack-moves.js).
// What cards add up to: {n, soft}. soft: with an ace that counts as 11 for now.
function total(cards) {
  const low = cards.reduce((sum, c) => sum + (c[0] === 'A' ? 1 : +c[0] || 10), 0), // T, J, Q and K aren't numbers
    soft = low <= 11 && cards.some(c => c[0] === 'A');
  return { n: soft ? low + 10 : low, soft };
}
const natural = cards => cards.length === 2 && total(cards).n === 21,
  bust = cards => total(cards).n > 21,
  dealerDraws = cards => total(cards).n < 17; // stands on every 17
// What a hand gets back for its bet: 0 when it lost.
function payback(bet, cards, dealer) {
  if (bust(cards)) return 0;
  if (natural(cards)) return natural(dealer) ? bet : bet + Math.round(bet * 1.5);
  if (natural(dealer)) return 0;
  const mine = total(cards).n,
    theirs = total(dealer).n;
  return theirs > 21 || mine > theirs ? 2 * bet : mine === theirs ? bet : 0;
}
module.exports = { total, natural, bust, dealerDraws, payback };
