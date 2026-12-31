// What Jeepney Crew says: the places, what can be yelled, the awards. The translations are in the lang/ of the pack.
const { ART } = require('./jeepney-art');
module.exports = say => {
  // The places. side: what goes by, over: what's above, events: what happens there, look: see "The rules screen, and how the game looks"
  const TRIP = [
    {
      place: say('the rice fields'),
      side: ['palm', 'palm', 'hut'],
      over: 'cloud',
      events: ['hush', 'bump'],
      look: { page: ['#8fd3f5', '#5fae4a'], pattern: 'hills', text: 'dark' },
    },
    {
      place: say('the rainy mountain'),
      side: ['pine', 'pine', 'rockSide'],
      over: 'cloud',
      rain: true,
      events: ['push', 'bump'],
      look: { page: ['#4b5d6b', '#93aab5'], pattern: 'dusk', text: 'light' },
    },
    {
      place: say('fiesta night'),
      side: ['house', 'church', 'house', 'palm'],
      over: 'bunting',
      fireworks: true,
      events: ['lechon', 'hush'],
      look: { page: ['#34327e', '#8a5fb5'], pattern: 'stars', text: 'light' },
    },
  ];
  // What can be asked for: [name, its picture, on the button, the order, the sound when it's done]. The picture is a name from
  // public/pictures*.js, or one of ART. They have to look and sound different from each other.
  const THINGS = [
    ['horn', ART.horn, say('Horn'), say('Honk the horn!'), 'honk'],
    ['chicks', ART.chicks, say('Chicks'), say('Feed the chicks!'), 'cluck'],
    ['pig', ART.pig, say('Pig'), say('Tickle the pig!'), 'giggle'],
    ['carabao', ART.carabao, say('Carabao'), say('Wash the carabao!'), 'splash'],
    ['goat', ART.goat, say('Goat'), say('Hug the goat!'), 'boing'],
    ['duck', 'duck', say('Duck'), say('Catch the duck!'), 'quack'],
    ['mic', ART.mic, say('Karaoke'), say('Sing karaoke!'), 'laugh'],
    ['fare', 'coin', say('Fare'), say('Pass the fare!'), 'ding'],
    ['stop', 'stop', say('Para!'), say('Para! Stop!'), 'bonk'],
    ['mango', ART.mango, say('Mango'), say('Slice the mango!'), 'crunch'],
    ['umbrella', ART.umbrella, say('Umbrella'), say('Open the umbrella!'), 'spring'],
    ['fan', ART.fan, say('Fan'), say('Turn on the fan!'), 'whistle'],
    ['tire', ART.tire, say('Tire'), say('Pump the tire!'), 'raspberry'],
    ['dog', 'dog', say('Dog'), say('Pet the dog!'), 'hop'],
    ['cat', 'cat', say('Cat'), say('Wake up the cat!'), 'spring'],
    ['frog', 'frog', say('Frog'), say('Kiss the frog!'), 'boing'],
    ['bee', 'bee', say('Bee'), say('Shoo the bee!'), 'zap'],
    ['spider', 'spider', say('Spider'), say('Eek, the spider!'), 'slideUp'],
    ['fish', 'fish', say('Fish'), say('Grill the fish!'), 'splash'],
    ['banana', 'banana', say('Banana'), say('Peel the banana!'), 'slideDown'],
    ['egg', 'egg', say('Egg'), say('Crack the egg!'), 'splat'],
    ['iceCream', 'iceCream', say('Ice cream'), say('Lick the ice cream!'), 'pop'],
    ['cake', 'cake', say('Cake'), say('Cut the cake!'), 'pop'],
    ['balloon', 'balloon', say('Balloon'), say('Pop the balloon!'), 'boom'],
    ['ball', 'ball', say('Ball'), say('Kick the ball!'), 'thud'],
    ['key', 'key', say('Key'), say('Turn the key!'), 'toot'],
    ['fire', 'fire', say('Fire'), say('Put out the fire!'), 'splash'],
    ['ghost', 'ghost', say('Ghost'), say('Scare the ghost!'), 'whistleFall'],
    ['flower', 'flower', say('Flower'), say('Smell the flower!'), 'ding'],
    ['gift', 'gift', say('Gift'), say('Open the gift!'), 'hooray'],
    ['lola', ART.lola, say('Lola'), say('Wave at Lola!'), 'giggle'],
    ['lolo', ART.lolo, say('Lolo'), say('Wake up Lolo!'), 'whistle'],
    ['baby', ART.baby, say('Baby'), say('Calm the baby!'), 'laugh'],
    ['durian', ART.durian, say('Durian'), say('Hold the durian!'), 'raspberry'],
    ['whistle', ART.whistle, say('Whistle'), say('Blow the whistle!'), 'whistle'],
    ['slipper', ART.slipper, say('Slipper'), say('Catch the slipper!'), 'thud'],
    ['rooster', ART.rooster, say('Rooster'), say('Calm the rooster!'), 'cluck'], // only while there's one on board: see jeepney-rooster
    ['plant', ART.plant, say('Plant'), say('Water the plant!'), 'splash'],
    ['mosquito', ART.mosquito, say('Mosquito'), say('Swat the mosquito!'), 'zap'],
    ['mouse', 'mouse', say('Mouse'), say('Catch the mouse!'), 'slideUp'],
    ['shark', 'shark', say('Shark'), say('Feed the shark!'), 'crunch'],
    ['cheese', 'cheese', say('Cheese'), say('Grate the cheese!'), 'crunch'],
    ['cookie', 'cookie', say('Cookie'), say('Dunk the cookie!'), 'splash'],
    ['hat', 'hat', say('Hat'), say('Hold on to the hat!'), 'slideDown'],
    ['monster', 'monster', say('Monster'), say('Hug the monster!'), 'giggle'],
    ['crown', 'crown', say('Crown'), say('Polish the crown!'), 'ding'],
    ['rocket', 'rocket', say('Rocket'), say('Launch the rocket!'), 'whistleFall'],
    ['cactus', 'cactus', say('Cactus'), say('Kiss the cactus!'), 'boing'],
    // On the last bit only: two that look alike, on different phones. The same number: these two. instead: what isn't there then, as nobody
    // could tell which one is meant
    ['redBalloon', ART.redBalloon, say('Red balloon'), say('Pop the RED balloon!'), 'boom', 1, 'balloon'],
    ['blueBalloon', ART.blueBalloon, say('Blue balloon'), say('Pop the BLUE balloon!'), 'boom', 1],
    ['oneEgg', ART.oneEgg, say('One egg'), say('Crack ONE egg!'), 'splat', 2, 'egg'],
    ['twoEggs', ART.twoEggs, say('Two eggs'), say('Crack TWO eggs!'), 'splat', 2],
    ['happyDuck', ART.happyDuck, say('Happy duck'), say('Hug the HAPPY duck!'), 'quack', 3, 'duck'],
    ['angryDuck', ART.angryDuck, say('Angry duck'), say('Calm the ANGRY duck!'), 'quack', 3],
    ['greenSlipper', ART.greenSlipper, say('Green slipper'), say('Catch the GREEN slipper!'), 'thud', 4, 'slipper'],
    ['pinkSlipper', ART.pinkSlipper, say('Pink slipper'), say('Catch the PINK slipper!'), 'thud', 4],
  ].map(([id, art, label, order, sound, pair, instead]) => ({
    id,
    rides: id === 'rooster', // its button comes and goes with it
    pair,
    instead,
    label,
    order,
    sound,
    look: art.startsWith('<') ? { svg: art } : { picture: art },
  }));
  const ENDS = [
      // for 1 star, 2...
      say('It’s a miracle that we got here!'),
      say('Don’t ask what happened on the way!'),
      say('Held together with tape!'),
      say('A bit rattly, but we’re here!'),
      say('What a crew! What a trip!'),
    ],
    ON_FOOT = say('We ran the last bit!');
  // Silly ones, the best first: { name, of: (what they did, see count()) => how much of it, or nothing, why: how that's said }
  const AWARDS = [
    { name: say('Goat Bother'), of: x => x.wrong > 1 && x.wrong, why: n => say('{n} wrong presses', { n }) },
    { name: say('Loudest Crew Member'), of: x => x.yelled > 1 && x.yelled, why: n => say('{n} orders yelled', { n }) },
    { name: say('Carabao Alarm'), of: x => x.noise, why: n => (n > 1 ? say('{n} times', { n }) : say('Shhh!')) },
    {
      name: say('Quickest Thumb'),
      of: x => x.pressed > 2 && -x.secs / x.pressed,
      why: n => say('{n} seconds a button', { n: (-n).toFixed(1) }),
    },
    {
      name: say('Had It All Along'),
      of: x => x.own > 3 && x.own,
      why: n => say('{n} seconds to look down', { n: Math.round(n) }),
    },
    { name: say('Window Hanger'), of: x => x.fell, why: () => say('Hold on next time!') },
    {
      name: say('Lechon Hog'),
      of: x => x.hog > 2 && x.hog,
      why: n => say('kept it for {n} seconds', { n: n.toFixed(1) }),
    },
    { name: say('Carabao Power'), of: x => x.taps > 9 && x.taps, why: n => say('{n} pushes', { n }) },
    { name: say('Best Button Presser'), of: x => x.pressed, why: n => say('{n} right ones', { n }) },
  ];
  const TRAFFIC = {
    easy: { label: say('Easy##traffic') },
    normal: { label: say('Normal##traffic') },
    rush: { label: say('Rush hour') },
  };
  return { TRIP, THINGS, ENDS, ON_FOOT, AWARDS, TRAFFIC };
};
