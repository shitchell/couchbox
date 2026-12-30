// Pictures of this room's own games, for its own rules: now and then the TV keeps a small copy of what it's drawing. They stay in this browser
// tab, never go to the server, and are gone when it's closed or shows another room: people's names and drawings are on them.
var SHOTS = { wide: 480, high: 270, each: 3, all: 24, first: 9, every: 25 }; // most of a game and of all; seconds
var shots = null; // {room, on, games: {id: [data URL, newest first]}}
var shotOf = null; // the game on screen, if pictures of it are wanted
var shotTimer = null;

function openShots(room) {
  var old;
  if (peek) return;
  try {
    old = JSON.parse(sessionStorage.shots || 'null');
  } catch (e) {}
  shots = old && old.room === room ? old : { room: room, games: {} };
  keepShots();
}
function keepShots() {
  try {
    sessionStorage.shots = JSON.stringify(shots);
  } catch (e) {} // full, or not allowed: then they're only kept until a reload
}
function myShots(id) {
  return (shots && owns(shots.games, id) && shots.games[id]) || [];
}
// Called with every new screen. snap: the game's id while it may be kept (games/screens.js), false when the host switched it off.
// tame: higher when the host says that it's for younger people. What was drawn before may not be for them.
function watchShots(snap, tame) {
  if (shots && (snap === false || tame > shots.tame)) {
    shots.games = {};
    keepShots();
  }
  if (shots && tame !== undefined) shots.tame = tame;
  if (snap === shotOf) return;
  shotOf = snap || null;
  clearTimeout(shotTimer);
  if (shotOf) shotTimer = setTimeout(takeShot, SHOTS.first * 1000);
}
function takeShot() {
  var cv = el('canvas'),
    from = arena && arena.x.canvas,
    x,
    list,
    all,
    url;
  shotTimer = setTimeout(takeShot, SHOTS.every * 1000);
  // Not the 3-2-1, or while paused.
  if (!shots || !shotOf || !from || arena.count || !(arena.b || arena.battle) || !(net.left() > 0)) return;
  cv.width = SHOTS.wide;
  cv.height = SHOTS.high;
  x = cv.getContext('2d');
  x.fillStyle = look.page ? [].concat(look.page).pop() : 'var(--page)'; // where the picture has nothing, the page shows
  x.fillRect(0, 0, SHOTS.wide, SHOTS.high);
  x.drawImage(from, 0, 0, SHOTS.wide, SHOTS.high);
  try {
    url = cv.toDataURL('image/jpeg', 0.6);
  } catch (e) {
    return;
  }
  list = shots.games[shotOf] = [url].concat(myShots(shotOf)).slice(0, SHOTS.each);
  all = Object.keys(shots.games);
  if (all.length * SHOTS.each > SHOTS.all) delete shots.games[all[0] === shotOf ? all[1] : all[0]];
  keepShots();
  return list;
}
