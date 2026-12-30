// Jeepney Crew: what everybody has to do now, in a large speech bubble. The words come with the view, so they're in the TV's language.
// k: {word, color}. The rest of the game is a field (public/tv-field.js) with drawings that come with it too.
PICTURES.jeepneyShout = function (x, k) {
  var size = 26;
  shape(x, '#fff', [-44, -17, 44, -17, 44, 13, 5, 13, 0, 21, -5, 13, -44, 13], k.color, 5);
  do {
    x.font = 'bold ' + size + 'px sans-serif';
    size--;
  } while (x.measureText(k.word).width > 82 && size > 8);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = k.color;
  x.fillText(k.word, 0, -1);
};
