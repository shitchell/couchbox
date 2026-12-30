// Simple hand-drawn-looking pictures for any title, and a guess at which title a drawing goes with.
//
// A picture is a list of shapes on a 0-100 square, y down: 'colour shape numbers', colours as in INK (public/common.js:
// 0 black, 1 red, 2 blue, 3 green, 4 yellow, 5 brown). Shapes: o x y rx ry (oval), l x y x y... (line), z (the same, closed),
// a x y rx ry from to (part of an oval, degrees, clockwise from the right).
const STEP = 4; // units between points: long lines need some to wobble
const smile = (x, y, r = 5) => [`0 a ${x} ${y} ${r} ${r} 20 160`],
  eyes = (x, y, gap = 5) => [`0 o ${x - gap} ${y} 1 1`, `0 o ${x + gap} ${y} 1 1`];
const person = (...more) => [
  ...['0 o 50 24 14 15', '0 l 50 39 50 70', '0 l 28 58 50 46 72 58', '0 l 34 96 50 70 66 96'],
  ...eyes(50, 22),
  ...smile(50, 26),
  ...more,
];
// Four legs, looking left.
const beast = (c, ...more) => [
  ...[`${c} o 58 56 27 15`, `${c} o 24 42 14 12`, '0 o 20 39 1 1', '0 o 11 43 2 2', '0 a 18 44 6 5 20 120'],
  ...[36, 46, 70, 80].map(x => `${c} l ${x} 68 ${x} 92`),
  ...more,
];
// The same with its head in the air.
const tall = (c, ...more) => [
  ...[`${c} o 62 62 24 13`, `${c} l 42 58 26 20`, `${c} l 52 51 36 22`, `${c} o 24 16 13 8`, '0 o 22 14 1 1'],
  ...[44, 52, 74, 82].map(x => `${c} l ${x} 72 ${x} 96`),
  ...more,
];
const bird = (c, ...more) => [
  ...[`${c} o 56 58 26 19`, `${c} o 28 32 12 12`, '0 o 25 29 1 1', '4 z 17 30 5 34 17 37', `${c} a 60 56 13 10 0 180`],
  ...['4 l 50 77 50 94 42 94', '4 l 64 77 64 94 56 94'],
  ...more,
];
const horns = ['5 l 18 31 10 14 4 10', '5 l 10 14 14 6', '5 l 30 31 38 14 44 10', '5 l 38 14 34 6'],
  spots = ['0 o 50 54 6 4', '0 o 68 58 7 4', '0 o 60 47 4 2'],
  ears = c => [`${c} z 13 33 12 20 22 30`, `${c} z 27 30 35 20 36 34`],
  heart = (x, y, r) => [
    `1 a ${x - r / 2} ${y} ${r / 2} ${r / 2} 180 360`,
    `1 a ${x + r / 2} ${y} ${r / 2} ${r / 2} 180 360`,
    `1 l ${x - r} ${y} ${x} ${y + r * 1.4} ${x + r} ${y}`,
  ];
const wheels = ['0 o 28 78 9 9', '0 o 72 78 9 9'];

// Who is in it (up to two are drawn, side by side)
// prettier-ignore
const WHO = {
  'santa|claus': person('1 z 35 14 52 -4 66 14', '0 o 53 -5 3 3', '0 a 50 26 15 20 0 180', '1 o 50 58 17 16'),
  'elf|elves': person('3 z 36 13 50 -8 64 13', '3 l 36 22 28 16 37 28', '3 l 64 22 72 16 63 28'),
  'snowman|snowmen': [...['2 o 50 74 26 22', '2 o 50 38 18 16', '2 o 50 14 11 10', '0 l 34 6 66 6', '0 z 41 6 41 -8 59 -8 59 6'], ...['1 l 50 14 62 17', '5 l 32 38 10 26', '5 l 68 38 90 26', ...eyes(50, 11, 4)]],
  'gingerbread( man)?': [...['5 o 50 24 17 16', '5 z 44 40 14 46 14 56 38 56 24 90 38 94 50 72 62 94 76 90 62 56 86 56 86 46 56 40'], ...['1 o 50 52 2 2', '1 o 50 62 2 2', ...eyes(50, 22), ...smile(50, 26)]],
  'grandmas?|grandmother|granny|nana|old lady': person('0 o 50 6 7 6', '2 o 44 22 5 5', '2 o 56 22 5 5', '1 z 50 44 28 82 72 82'),
  'pirate|captain': person('0 z 30 13 50 -4 70 13', '0 o 56 22 4 4', '0 l 38 12 62 26', '1 l 72 58 84 34'),
  'wizard|witch|magician': person('2 z 32 13 52 -14 68 13', '2 z 50 42 26 92 74 92', '5 l 72 58 88 30', '4 o 88 26 4 4'),
  'knight|king|queen|prince|princess': person('4 z 36 12 36 -2 43 6 50 -4 57 6 64 -2 64 12', '2 l 72 72 72 20', '2 l 64 58 80 58'),
  'vampire|dracula': person('0 l 38 12 50 18 62 12', '1 z 50 42 22 88 78 88', '0 l 46 31 47 36 49 31', '0 l 52 31 53 36 55 31'),
  'mermaid|siren': [...['0 o 50 24 13 14', '5 l 37 20 30 50', '5 l 63 20 70 50', '0 l 30 56 50 44 70 56', ...eyes(50, 22), ...smile(50, 26)], ...['3 z 42 46 58 46 60 66 52 84 40 74', '3 z 50 82 34 96 66 96']],
  'ghost|spirit': [...['2 a 50 38 26 30 180 360', '2 l 24 38 22 90 34 80 42 92 50 80 60 92 68 80 78 90 76 38'], ...['0 o 41 36 4 6', '0 o 59 36 4 6', '0 o 50 54 5 7']],
  'robot|android': [...['2 z 32 8 68 8 68 34 32 34', '2 z 28 40 72 40 72 74 28 74', '0 l 50 8 50 -4', '1 o 50 -6 3 3', '2 l 38 74 38 94'], ...['2 l 62 74 62 94', '2 l 28 46 12 62', '2 l 72 46 88 62', '1 o 41 18 3 3', '1 o 59 18 3 3', '0 l 40 28 60 28']],
  'alien|martian|ufo': [...['3 o 50 26 22 20', '0 o 41 24 6 8', '0 o 59 24 6 8', '3 l 40 8 32 -6', '3 l 60 8 68 -6', '3 o 50 64 13 18'], ...['3 l 38 58 22 72', '3 l 62 58 78 72', '3 l 44 80 40 96', '3 l 56 80 60 96', '0 l 45 39 55 39']],
  'bigfoot|yeti|sasquatch|monster|gorilla|monkey|ape|troll': [...['5 o 50 24 16 16', '5 o 50 62 24 26', '5 l 28 52 10 78', '5 l 72 52 90 78', '5 o 38 92 11 5', '5 o 62 92 11 5'], ...['5 l 40 52 42 60', '5 l 54 56 56 64', '5 l 46 70 48 78', ...eyes(50, 22), ...smile(50, 27)]],
  'cat|kitten|kitty': beast(0, ...ears(0), '0 l 83 50 94 40 90 24', '0 l 10 46 -2 44', '0 l 10 48 0 52'),
  'dog|puppy|puppies|poodle|wolf': beast(5, '5 o 34 42 5 10', '5 l 84 50 94 34', '1 a 16 50 3 7 0 180'),
  'cow|bull|ox': beast(0, ...spots, '5 l 16 32 8 24', '5 l 30 31 38 24', '0 l 84 50 94 72', '1 a 58 71 7 6 0 180'),
  'reindeer|deer|rudolph|elk': beast(5, ...horns, '1 o 10 43 4 4', '5 l 84 50 90 44'),
  'moose|goat|sheep|ram': beast(5, ...horns, '5 l 22 54 20 64', '5 l 84 50 90 44'),
  'bear|panda|hamster|badger|raccoon|beaver|otter': beast(5, '5 o 14 31 5 5', '5 o 34 31 5 5', '5 o 86 52 4 4'),
  'hippo|rhino|pig|hog|boar': beast(1, '1 o 9 45 6 5', '1 l 16 31 14 24', '1 l 30 31 34 24', '1 a 88 50 4 4 0 330'),
  'elephant|mammoth': beast(2, '2 o 36 42 9 13', '2 l 12 46 4 62 6 78 12 80', '2 l 16 50 12 74 16 72', '2 l 84 50 92 66'),
  'mouse|mice|rat|squirrel|hedgehog|guinea pig': [...beast(5, '5 o 30 30 8 8', '0 l 10 46 -2 44'), ...['5 l 84 56 96 50 98 28 86 18 78 30']],
  'rabbit|bunny|bunnies|hare|kangaroo': beast(0, '0 o 18 18 4 13', '0 o 30 18 4 13', '0 o 88 52 5 5'),
  'llama|alpaca|camel|horse|pony|donkey|zebra|unicorn': tall(5, '5 l 28 8 30 0', '5 l 34 9 38 1', '5 l 86 58 94 74'),
  'giraffe|ostrich': tall(4, '5 o 56 60 4 4', '5 o 70 64 5 4', '5 o 36 36 2 3', '5 l 26 8 24 -2', '5 l 32 8 32 -2', '4 l 86 58 94 74'),
  'dinosaur|dino|dragon|t rex|lizard|crocodile|alligator|godzilla': [...['3 z 40 40 62 46 78 74 98 88 70 90 40 84 30 58', '3 o 30 24 20 12', '0 l 12 28 34 30', '0 o 28 18 2 2'], ...['3 l 32 52 20 56', '3 l 46 86 46 98', '3 l 64 90 64 98', '1 z 52 42 58 32 62 46', '1 z 66 54 74 46 74 64']],
  'chicken|hen|rooster': bird(5, '1 l 22 21 22 12 27 18 30 11 33 20', '1 o 20 42 3 5', '5 l 80 50 94 34'),
  'turkey|peacock': bird(5, '1 l 82 58 98 40', '4 l 80 48 92 22', '1 l 74 42 80 10', '4 l 66 40 64 6', '1 o 20 42 3 6'),
  'duck|goose|swan|bird|parrot|owl|canary': bird(4, '4 l 80 52 94 44 84 62'),
  'pigeon|seagull|crow|eagle|dove': bird(2, '2 l 80 52 96 50 84 64'),
  penguin: [...['0 o 50 54 26 38', '2 o 50 60 16 28', '0 l 26 46 10 66', '0 l 74 46 90 66', '4 z 44 32 56 32 50 41', '4 o 38 94 9 4'], ...['4 o 62 94 9 4', ...eyes(50, 26, 6)]],
  'flamingo|stork|heron': [...['1 o 58 44 22 13', '1 l 38 42 26 32 34 14', '1 o 30 10 9 7', '0 z 22 10 12 18 24 15', '0 o 30 8 1 1'], ...['1 l 54 57 54 96 46 96', '1 l 64 57 64 74 54 80']],
  'fish|goldfish|tuna|salmon': ['2 o 44 52 30 18', '2 z 73 52 94 36 94 68', '0 o 28 47 2 2', '2 l 44 34 52 24 58 36', '0 a 20 56 6 5 0 100'],
  'shark|whale|dolphin': [...['2 a 48 58 42 22 180 360', '2 l 6 58 24 70 70 72 90 58', '2 z 42 37 56 12 62 40', '2 z 88 56 100 34 98 76'], ...['0 o 24 48 2 2', '0 l 12 60 18 65 22 60 28 66 32 60 38 66 42 60']],
  'octopus|squid|jellyfish|kraken': [...['1 a 50 40 26 30 180 360', ...[0, 1, 2, 3, 4, 5].map(i => `1 l ${24 + i * 10} 40 ${20 + i * 12} 66 ${26 + i * 10} 78 ${16 + i * 14} 94`)], ...[...eyes(50, 32, 8), ...smile(50, 38, 8)]],
  snail: ['5 o 58 50 24 24', '5 o 58 50 14 14', '5 o 58 50 5 5', '4 l 90 76 18 76 12 54 20 50 28 74', '4 l 13 54 8 38', '4 l 19 52 22 38'],
  'worm|snake|eel|caterpillar': ['3 l 8 80 22 64 36 80 52 64 66 80 78 58 74 36', '3 o 74 28 11 10', '1 l 84 30 94 30 98 26', ...eyes(74, 26, 3)],
  'frog|toad|turtle': [...['3 o 50 62 28 20', '3 o 34 36 8 8', '3 o 66 36 8 8', '0 o 34 36 2 2', '0 o 66 36 2 2', '3 l 28 74 8 90 26 90'], ...['3 l 72 74 92 90 74 90', '0 a 50 54 18 12 10 170']],
  'spider|crab|lobster|ant|bug|bee|fly|mosquito|cockroach': [...['0 o 50 52 18 14', '0 o 50 32 9 8', ...eyes(50, 31, 3)], ...[0, 1, 2, 3].flatMap(i => [`0 l 34 ${46 + i * 5} 12 ${30 + i * 12} 4 ${48 + i * 14}`, `0 l 66 ${46 + i * 5} 88 ${30 + i * 12} 96 ${48 + i * 14}`])],
  'dad|daddy|mom|grandpa|grandfather|uncle|aunt|man|woman|men|women|person|people|human|guy|teacher|doctor|chef|clown|president|barber|cowboy|ninja|astronaut|superhero(es)?|neighbor|kid|child|children': person('2 l 28 58 50 46 72 58'),
  'baby|babies|toddler': ['0 o 50 30 20 19', '5 a 52 10 5 5 90 330', '2 o 50 66 16 18', '1 o 50 39 4 3', '0 l 34 62 20 72', '0 l 66 62 80 72', '0 l 42 82 36 94', '0 l 58 82 64 94', ...eyes(50, 27, 7)],
};
// Things: the first one is drawn next to whoever is in it, or gets a face of its own
// prettier-ignore
const THING = {
  'chimney|roof': ['1 z 26 34 74 34 74 98 26 98', '1 l 26 54 74 54', '1 l 26 76 74 76', '1 l 50 34 50 54', '1 l 38 54 38 76', '1 l 62 54 62 76', '0 z 20 24 80 24 80 34 20 34'],
  'house|home|school|office|hotel|castle|church|barn': ['5 z 18 46 82 46 82 94 18 94', '1 z 10 46 50 12 90 46', '5 z 42 94 42 68 58 68 58 94', '2 z 24 54 36 54 36 66 24 66', '2 z 64 54 76 54 76 66 64 66'],
  'christmas tree|tree|forest|jungle': ['3 z 50 6 26 40 74 40', '3 z 50 26 18 66 82 66', '3 z 50 50 10 86 90 86', '5 z 44 86 56 86 56 98 44 98', '1 o 40 56 3 3', '4 o 60 74 3 3', '2 o 54 34 3 3'],
  'car|taxi|truck|traffic|parking': ['1 z 6 74 6 54 26 50 36 32 66 32 78 50 94 54 94 74', '2 z 34 50 40 38 50 38 50 50', '2 z 55 50 55 38 64 38 70 50', ...wheels],
  'bus|van|train|ambulance': ['4 z 4 28 96 28 96 76 4 76', '2 z 12 36 28 36 28 50 12 50', '2 z 36 36 52 36 52 50 36 50', '2 z 60 36 76 36 76 50 60 50', '0 l 4 60 96 60', ...wheels],
  'boat|ship|cruise|canoe|titanic|submarine': ['5 z 8 66 92 66 76 86 24 86', '5 l 50 66 50 14', '1 z 50 16 50 56 82 56', '2 l 0 92 14 88 28 94 42 88 56 94 70 88 86 94 100 88'],
  'plane|airplane|pilot|flying|helicopter': ['2 o 50 50 42 11', '2 z 44 54 30 82 62 56', '2 z 84 44 96 24 92 50', '2 z 46 40 40 22 60 40', '0 o 20 47 3 3', '0 o 34 47 2 2', '0 o 46 47 2 2'],
  'rocket|space ?ship|astronaut': ['0 z 36 70 36 30 50 6 64 30 64 70', '2 o 50 38 7 7', '1 z 36 52 20 78 36 70', '1 z 64 52 80 78 64 70', '4 z 40 72 50 96 60 72'],
  'bike|bicycle|motorcycle|scooter|unicycle': ['0 o 24 68 19 19', '0 o 76 68 19 19', '1 z 24 68 42 40 66 40 50 68', '1 l 76 68 64 32 74 30', '0 l 36 36 48 36'],
  'sandwich|burger|hot dog|toast|bread|taco|burrito': ['5 a 50 44 38 28 180 360', '5 l 12 44 88 44', '3 l 10 50 22 56 34 50 46 56 58 50 70 56 82 50 92 54', '1 l 12 62 88 62', '5 z 12 68 88 68 84 82 16 82'],
  'pizza|cheese|nacho': ['4 z 50 94 12 22 88 22', '5 a 50 24 40 12 180 360', '1 o 38 38 6 6', '1 o 60 40 6 6', '1 o 50 62 6 6', '3 o 50 30 2 2'],
  'cupcake|muffin|ice cream': ['5 z 24 52 76 52 66 92 34 92', '1 a 50 50 32 18 180 360', '1 a 50 34 20 16 180 360', '1 o 50 12 5 5', '5 l 40 52 43 92', '5 l 60 52 57 92'],
  'cake|birthday|pie|pudding|fruitcake': ['5 z 14 50 86 50 86 90 14 90', '1 l 14 60 26 68 38 60 50 68 62 60 74 68 86 60', '2 l 34 50 34 32', '2 l 50 50 50 30', '2 l 66 50 66 32', '4 o 34 27 2 4', '4 o 50 25 2 4', '4 o 66 27 2 4'],
  'egg|omelet': ['4 a 50 58 26 48 180 360', '4 a 50 58 26 34 0 180'],
  banana: ['4 l 20 16 28 48 50 72 84 78 90 86 54 92 22 70 10 30 20 16', '5 l 20 16 14 8'],
  'potato|potatoes|meatloaf|meatball|turd|rock': ['5 o 50 52 36 28', '5 l 26 42 30 44', '5 l 68 66 72 64', '5 l 62 34 66 36', '5 l 34 68 37 70'],
  'spaghetti|noodle|pasta|soup|salad|cereal|meatballs': ['2 a 50 60 40 32 0 180', '2 l 8 60 92 60', '4 l 16 58 28 40 38 56 46 34 56 56 66 36 76 56 84 44', '4 l 22 58 36 46 50 58 64 44 80 58', '1 o 40 40 7 7', '1 o 62 42 7 7'],
  'pumpkin|tomato|apple|orange|donut|onion|watermelon': ['1 o 50 58 34 30', '1 o 50 58 16 30', '3 l 50 28 54 14', '3 l 54 18 68 14 60 24'],
  'cactus|plant|flower|broccoli|pickle|cucumber': ['3 a 50 28 12 16 180 360', '3 l 38 28 38 88', '3 l 62 28 62 88', '3 l 38 62 18 62 18 40', '3 l 62 54 82 54 82 32', '5 z 26 84 74 84 68 98 32 98', '3 l 46 40 46 44', '3 l 54 52 54 56'],
  'volcano|mountain|hill': ['5 l 4 94 38 30 62 30 96 94', '1 l 40 30 44 50 50 40 56 56 60 30', '1 l 50 24 50 4', '4 l 42 24 30 8', '4 l 58 24 70 8', '5 l 4 94 96 94'],
  'toilet|bathroom|plunger|poop': ['2 z 58 8 84 8 84 50 58 50', '2 o 40 56 28 9', '2 l 14 60 28 80 28 96 62 96 62 78 68 58', '0 l 62 16 70 16'],
  'sink|dishes|kitchen|plumb\\w+|faucet': ['2 z 12 44 88 44 78 68 22 68', '2 z 42 68 58 68 58 96 42 96', '0 l 64 44 64 20 46 20 46 30', '2 l 46 34 46 42', '2 l 74 72 78 82', '2 l 30 72 26 84'],
  'tub|hot tub|bath|pool|jacuzzi|shower': ['2 l 4 44 12 84 88 84 96 44 4 44', '2 a 24 32 6 6 90 300', '2 o 44 34 5 5', '2 o 62 30 7 7', '2 o 78 36 4 4', '0 l 20 84 16 94', '0 l 80 84 84 94'],
  'drum|drums|band|concert': ['1 z 16 48 84 48 80 88 20 88', '0 o 50 48 34 9', '4 l 18 58 34 86 50 58 66 86 82 58', '5 l 30 14 48 44', '5 l 74 12 58 42'],
  'guitar|banjo|violin|music|singing|karaoke|opera|rock star': ['5 o 34 70 20 18', '5 o 46 50 13 12', '0 o 38 66 5 5', '5 l 50 44 80 10', '5 l 56 48 86 14', '0 z 78 10 86 2 94 10 86 16'],
  'computer|laptop|email|internet|video game|tv|television|movie': ['0 z 14 14 86 14 86 64 14 64', '2 z 20 20 80 20 80 58 20 58', '0 z 4 84 96 84 86 68 14 68', '0 l 28 30 56 30', '0 l 28 40 64 40'],
  'phone|selfie|texting|cell ?phone': ['0 z 32 6 68 6 68 94 32 94', '2 z 37 16 63 16 63 78 37 78', '0 o 50 86 3 3'],
  'gift|present|box|package|stocking': ['1 z 14 40 86 40 86 92 14 92', '4 l 50 40 50 92', '4 l 14 64 86 64', '4 o 38 30 11 8', '4 o 62 30 11 8'],
  'haircut|hair|barber|scissors|salon|beard': ['0 l 30 8 62 66', '0 l 70 8 38 66', '1 o 28 78 12 12', '1 o 72 78 12 12', '5 l 6 30 10 44 4 54', '5 l 92 30 88 44 96 54'],
  'coffee|tea|mug|cup|cocoa': ['1 z 20 34 72 34 66 90 26 90', '1 a 72 58 14 14 270 450', '0 l 36 26 32 16 38 6', '0 l 54 26 50 16 56 6'],
  'shoe|shoes|sock|boot|sneaker|flip flop': ['1 z 14 26 44 26 48 54 86 64 90 82 14 82', '0 l 14 88 90 88', '0 l 46 44 56 38', '0 l 52 50 62 46'],
  'bed|sleeping|nap|pillow|couch|sofa': ['5 l 6 30 6 92', '5 l 94 52 94 92', '1 z 6 62 94 62 94 80 6 80', '2 o 22 54 13 7', '1 a 60 62 32 14 180 360'],
  'tooth|teeth|dentist|toothbrush': ['0 l 26 20 38 12 50 20 62 12 76 20 74 50 66 88 58 88 50 60 42 88 34 88 26 50 26 20'],
  'bank|robbery|money|cash|rich|treasure|lottery|bank robber': ['3 z 12 30 88 30 88 72 12 72', '3 o 50 51 14 14', '3 l 56 44 46 44 46 51 55 52 55 58 44 58', '3 l 50 40 50 62'],
  'laundry|washing( machine)?|dryer|refrigerator|fridge|oven|microwave|toaster': ['0 z 18 8 82 8 82 94 18 94', '2 o 50 58 23 23', '1 l 36 60 44 52 54 62 64 54', '0 l 18 26 82 26', '0 o 70 17 3 3'],
  'yoga|gym|weights|weightlifting|wrestl\\w+|boxing|exercise|workout': ['0 l 12 50 88 50', '1 o 16 50 7 20', '1 o 84 50 7 20', '0 l 28 36 28 64', '0 l 72 36 72 64'],
  'ballet|dancing|dance|disco|party|balloon': ['1 o 28 28 15 18', '2 o 70 24 15 18', '4 o 50 48 14 17', '0 l 28 46 48 98', '0 l 70 42 52 98', '0 l 50 65 50 98'],
  'race|racing|winning|trophy|olympic\\w*|marathon|champion\\w*': ['4 z 28 10 72 10 66 48 34 48', '4 a 26 24 12 12 90 270', '4 a 74 24 12 12 270 450', '4 l 50 48 50 76', '4 z 30 76 70 76 70 90 30 90'],
  'job|interview|desk|working|meeting|boss|strike|president|vote|election|sign|protest\\w*': ['5 l 50 54 50 98', '0 z 10 10 90 10 90 54 10 54', '1 l 20 24 78 24', '1 l 20 34 70 34', '1 l 20 44 60 44'],
  'ball|soccer|football|basketball|baseball|bowling|tennis|golf': ['1 o 50 52 34 34', '0 a 14 52 28 34 300 420', '0 a 86 52 28 34 120 240', '0 l 16 52 84 52'],
  'book|reading|library|homework|letter|taxes': ['5 z 8 24 50 32 50 88 8 80', '5 z 92 24 50 32 50 88 92 80', '0 l 16 40 42 45', '0 l 16 52 42 57', '0 l 58 45 84 40', '0 l 58 57 84 52'],
  'hat|umbrella|rain': ['1 a 50 46 42 34 180 360', '1 l 8 46 22 40 36 46 50 40 64 46 78 40 92 46', '0 l 50 12 50 84', '0 a 42 84 8 8 0 180'],
  'diaper|underwear|pants': ['2 z 10 24 90 24 84 54 60 82 40 82 16 54', '4 l 12 34 26 34', '4 l 74 34 88 34'],
};
// Behind everything, on the whole sheet
// prettier-ignore
const PLACE = {
  'beach|sand|island|ocean|sea|surf\\w*|desert|vacation|summer|sunny|sun': ['4 o 88 10 8 8', '4 l 76 10 72 10', '4 l 80 20 76 24', '4 l 88 22 88 27', '2 l 0 78 12 75 24 78 36 75 48 78 60 75 72 78 84 75 100 78', '4 l 0 92 100 92'],
  'moon|space|night|dark|star|stars|planet|mars': ['4 a 86 12 10 10 40 320', '4 a 92 12 8 9 90 270', '4 l 10 8 14 8', '4 l 12 6 12 10', '4 l 40 4 44 4', '4 l 42 2 42 6', '0 a 50 108 70 18 180 360'],
  'snow|snowy|winter|christmas|ice|cold|north pole': ['2 l 0 92 30 89 60 93 100 90', ...[10, 32, 55, 78, 94].flatMap((x, i) => [`2 l ${x - 2} ${6 + (i % 3) * 6} ${x + 2} ${6 + (i % 3) * 6}`, `2 l ${x} ${4 + (i % 3) * 6} ${x} ${8 + (i % 3) * 6}`])],
  'farm|field|garden|park|grass|camping|picnic|zoo': ['3 l 0 93 6 88 10 93 30 93 34 87 38 93 62 93 66 88 70 93 90 93 94 87 100 93'],
};
// Small, above their heads
const MOOD = {
  'love|loves|wedding|date|married|marry|romantic|kiss\\w*|hug|valentine\\w*|bride': heart(50, 34, 26),
  'sad|crying|lonely|broken|bad day|heartbroken': ['2 z 50 10 34 46 50 62 66 46', '2 z 84 40 76 62 84 70 92 62'],
  'angry|mad|furious|revenge|plotting|worst|evil|grumpy|fight\\w*': [
    '1 l 10 20 40 60 48 34 60 70 90 12',
    '1 l 20 80 80 84',
  ],
  'sleepy|sleeping|asleep|tired|nap|lazy|day off': ['2 l 6 50 30 50 6 84 32 84', '2 l 50 20 80 20 50 58 82 58'],
  'afraid|scared|scary|escaping|screaming|terrified|loose|panic\\w*|haunted': [
    '1 l 34 6 36 60',
    '1 o 36 76 4 4',
    '1 l 64 6 64 60',
    '1 o 64 76 4 4',
  ],
  'secret|confused|lost|forgot|sneaky|wondering|question|hiding|philosoph\\w*': [
    '2 a 50 28 22 20 180 420',
    '2 l 60 46 50 56 50 68',
    '2 o 50 84 4 4',
  ],
};
const UNKNOWN = MOOD[Object.keys(MOOD).pop()];
const words = table =>
  Object.entries(table).map(([w, shapes]) => ({ re: new RegExp('\\b(?:' + w + ')(?:s|es)?\\b', 'i'), shapes }));
const TABLES = [WHO, THING, PLACE, MOOD].map(words);
// Everything of one kind that is mentioned, in the order it's mentioned.
const mentioned = (table, title) =>
  table
    .map(x => ({ shapes: x.shapes, at: title.search(x.re) }))
    .filter(x => x.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(x => x.shapes);

// One shape as points on the 0-100 square.
function points(shape) {
  const [c, kind, ...rest] = shape.split(' '),
    n = rest.map(Number),
    p = [];
  if (kind === 'o' || kind === 'a') {
    // An oval ends a little past where it began, like a pen does.
    const [x, y, rx, ry, from = -100, to = 275] = n,
      steps = Math.max(8, Math.ceil((Math.max(rx, ry) * (to - from)) / 57 / STEP));
    for (let i = 0; i <= steps; i++) {
      const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
      p.push([x + rx * Math.cos(a), y + ry * Math.sin(a)]);
    }
  } else {
    if (kind === 'z') n.push(n[0], n[1]);
    p.push([n[0], n[1]]);
    for (let i = 2; i < n.length; i += 2) {
      const [x, y] = [n[i - 2], n[i - 1]],
        steps = Math.max(1, Math.round(Math.hypot(n[i] - x, n[i + 1] - y) / STEP));
      for (let k = 1; k <= steps; k++) p.push([x + ((n[i] - x) * k) / steps, y + ((n[i + 1] - y) * k) / steps]);
    }
  }
  return { c: +c, p };
}
// Shapes to the strokes the server takes, put in the box at x, y (0-100) that is size wide.
function strokes(shapes, { x = 0, y = 0, size = 100, mono, wobble = 4 } = {}) {
  const out = [];
  for (const s of shapes.map(points)) {
    // A slow drift instead of separate jumps, so it looks like an unsteady hand.
    const a = Math.random() * 6,
      b = Math.random() * 6,
      f = 0.4 + Math.random() * 0.4;
    const at = (v, from, off) => Math.max(0, Math.min(1000, Math.round((from + (v * size) / 100) * 10 + off)));
    out.push({
      c: mono || s.c,
      p: s.p.flatMap(([px, py], i) => [
        at(px, x, wobble * Math.sin(a + i * f) + (Math.random() - 0.5) * wobble),
        at(py, y, wobble * Math.sin(b + i * f * 1.2) + (Math.random() - 0.5) * wobble),
      ]),
    });
  }
  return out;
}
// A drawing for any title.
function draw(title, options = {}) {
  const [who, things, places, moods] = TABLES.map(t => mentioned(t, title)),
    put = (shapes, x, y, size) => strokes(shapes, { ...options, x, y, size }),
    out = places.length ? put(places[0], 2, 2, 96) : [];
  if (!who.length && !things.length) who.push(person());
  const [first, second] = who;
  if (second) out.push(...put(first, 6, 28, 44), ...put(second, 52, 28, 44));
  else if (first && things.length) out.push(...put(first, 5, 24, 54), ...put(things[0], 58, 46, 38));
  else if (first) out.push(...put(first, 18, 20, 70));
  else {
    out.push(...put(things[0], 16, 24, 66));
    if (things[1]) out.push(...put(things[1], 74, 66, 24));
    else out.push(...put([...eyes(50, 52, 9), ...smile(50, 58, 8)], 16, 24, 66));
  }
  if (moods.length) out.push(...put(moods[0], first && !second ? 58 : 40, 3, 20));
  else if (!TABLES.some(t => mentioned(t, title).length)) out.push(...put(UNKNOWN, 62, 4, 22));
  return out;
}

// Where the ink is, per colour, whatever the size of the drawing: enough to compare two of them.
const CELLS = 5;
function look(drawing) {
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const { p } of drawing)
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]);
      x1 = Math.max(x1, p[i]);
      y0 = Math.min(y0, p[i + 1]);
      y1 = Math.max(y1, p[i + 1]);
    }
  const size = Math.max(x1 - x0, y1 - y0, 1),
    ink = new Array(CELLS * CELLS + 6).fill(0);
  for (const { c, p } of drawing)
    for (let i = 2; i < p.length; i += 2) {
      const cell = v => Math.min(CELLS - 1, Math.floor((v / size) * CELLS)),
        long = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      ink[cell(p[i + 1] - y0) * CELLS + cell(p[i] - x0)] += long;
      ink[CELLS * CELLS + c] += long;
    }
  // Both halves count the same: where, and in which colours.
  const half = (from, to) => {
    const part = ink.slice(from, to),
      l = Math.hypot(...part) || 1;
    return part.map(v => v / l);
  };
  return [...half(0, CELLS * CELLS), ...half(CELLS * CELLS)];
}
// Titles, best match first: which would I have drawn most like this? Good eyes (0-1) make fewer mistakes.
function rank(drawing, titles, eyes = 1) {
  const seen = look(drawing);
  return titles
    .map(title => {
      const mine = look(draw(title));
      return { title, fit: mine.reduce((n, v, i) => n + v * seen[i], 0) / 2 + (1 - eyes) * Math.random() };
    })
    .sort((a, b) => b.fit - a.fit)
    .map(x => x.title);
}
module.exports = { draw, rank, strokes };
