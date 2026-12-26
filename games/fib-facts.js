// q: question, a: truth, alts: other wordings refused as fakes, decoys: filler for small groups
const f = (q, a, alts, decoys) => ({ q, a, alts: alts ? alts.split('|') : [], decoys: decoys.split('|') });
module.exports = [
  f('The national animal of Scotland is the ____.', 'unicorn', 'unicorns', 'badger|red squirrel|highland cow'),
  f('A group of flamingos is called a ____.', 'flamboyance', '', 'blush|parade|wobble'),
  f('A group of porcupines is called a ____.', 'prickle', '', 'cactus|poke|ouch'),
  f('A group of pugs is called a ____.', 'grumble', '', 'snort|wrinkle|wheeze'),
  f(
    'In Switzerland, animal welfare rules forbid keeping just one ____.',
    'guinea pig',
    'guinea pigs',
    'goldfish cracker|goat|cuckoo'
  ),
  f(
    'Nintendo was founded in 1889 to make ____.',
    'playing cards',
    'cards|hanafuda|hanafuda cards|card games',
    'paper umbrellas|soy sauce|wooden sandals'
  ),
  f(
    'Some of the ashes of Fredric Baur were buried in the container he designed: a ____.',
    'pringles can',
    'pringles|pringles tube|pringle can',
    'thermos|cookie jar|soup can'
  ),
  f('The dot over a lowercase "i" is called a ____.', 'tittle', '', 'speckle|jot top|dinkus'),
  f(
    'Wombats are famous for producing poop in the shape of ____.',
    'cubes',
    'cube|squares|square|blocks',
    'stars|tiny donuts|pyramids'
  ),
  f(
    'In 1932, the Australian military fought, and failed to defeat, an army of ____.',
    'emus',
    'emu',
    'kangaroos|rabbits|very large spiders'
  ),
  f(
    'From 1912 to 1948, you could win an Olympic medal for ____.',
    'poetry',
    'art|painting|music|sculpture|literature|architecture|writing|poems',
    'whistling|pie eating|synchronized napping'
  ),
  f(
    'Thanks to a 1970s ad campaign, a popular Christmas dinner in Japan is ____.',
    'KFC',
    'fried chicken|kentucky fried chicken|chicken',
    'pizza hut|spam|hot dogs'
  ),
  f(
    'In Caracas, Venezuela, people traditionally travel to early Christmas church services on ____.',
    'roller skates',
    'rollerskates|skates|roller skating|rollerblades',
    'donkeys|stilts|tandem bicycles'
  ),
  f(
    'In Ukraine, Christmas trees are traditionally decorated with fake ____.',
    'spider webs',
    'spiderwebs|spiders|webs|cobwebs|spider web',
    'pickles|mustaches|potatoes'
  ),
  f(
    'Every Christmas, the Swedish town of Gävle builds a giant straw ____, and people keep burning it down.',
    'goat',
    'goats',
    'santa|horse|meatball'
  ),
  f('In Italian, a single strand of spaghetti is called a ____.', 'spaghetto', '', 'spaghettina|noodlino|spago'),
  f(
    'The first item ever sold by scanning a UPC barcode, in 1974, was a pack of ____.',
    'chewing gum',
    'gum|wrigleys gum|juicy fruit|wrigley s gum',
    'batteries|cigarettes|hot dogs'
  ),
  f(
    'In 1965, astronaut John Young got in trouble for smuggling a ____ into space.',
    'corned beef sandwich',
    'sandwich',
    'harmonica|hamster|bottle of whiskey'
  ),
  f('Cap’n Crunch’s full name is Horatio ____ Crunch.', 'Magellan', '', 'Barnacle|Percival|Nelson'),
  f(
    'In 1386, the French town of Falaise put a ____ on trial for murder.',
    'pig',
    'sow|hog',
    'scarecrow|goose|church bell'
  ),
  f('The town of Rabbit Hash, Kentucky keeps electing a ____ as its mayor.', 'dog', 'dogs', 'rabbit|scarecrow|mule'),
  f(
    'Sir Nils Olav, a high-ranking honorary member of the Norwegian King’s Guard, is a ____.',
    'penguin',
    'king penguin',
    'polar bear|moose|cardboard cutout'
  ),
  f(
    'Before rubber erasers, people rubbed out pencil marks with ____.',
    'bread',
    'bread crumbs|breadcrumbs|white bread',
    'cheese|a cat’s paw|candle wax'
  ),
  f(
    'In the 1830s, an Ohio doctor promoted tomato ketchup as ____.',
    'medicine',
    'a medicine|a cure|a drug',
    'shampoo|paint|horse food'
  ),
  f(
    'In 1959, Volvo introduced the modern ____ and let every other company use the patent.',
    'seat belt',
    'seatbelt|three point seat belt|three point seatbelt|seat belts|seatbelts|safety belt',
    'cup holder|windshield wiper|car horn'
  ),
  f('Butterflies can taste with their ____.', 'feet', 'foot|legs|toes', 'wings|eyelids|belly buttons'),
  f(
    'In 1986, the city of Cleveland caused chaos by releasing nearly 1.5 million ____ at once.',
    'balloons',
    'balloon',
    'ladybugs|ping pong balls|doves'
  ),
  f(
    'Every year near Gloucester, England, people throw themselves down a steep hill chasing a ____.',
    'wheel of cheese',
    'cheese|cheese wheel|round of cheese|cheese roll',
    'greased pig|barrel of ale|giant egg'
  ),
  f('Finland hosts the world championships of ____ carrying.', 'wife', 'wives|wife', 'moose|canoe|grandmother'),
  f(
    'Every August, thousands of people in Buñol, Spain gather to throw ____ at each other.',
    'tomatoes',
    'tomato',
    'fish|wet socks|pancakes'
  ),
  f('The technical name for the # symbol is an ____.', 'octothorpe', '', 'interhatch|umbergrid|ampergrate'),
  f('Buzz Aldrin’s mother’s maiden name was ____.', 'Moon', '', 'Rocket|Starr|Armstrong'),
  f(
    'Dr. Seuss wrote "Green Eggs and Ham" to win a bet that he couldn’t write a book using only ____ different words.',
    '50',
    'fifty',
    '12|100|37'
  ),
  f(
    'Dolly Parton once entered, and lost, a look-alike contest for ____.',
    'Dolly Parton',
    'herself|dolly',
    'Marilyn Monroe|Elvis|Miss Piggy'
  ),
];
