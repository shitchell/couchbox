const labels = require('./labels');
// q: question, a: truth, alts: other wordings refused as fakes, decoys: filler for small groups, label: see labels.js
const f = (q, a, alts, decoys, label) => {
  labels.mark(q, label);
  return { q, a, alts: alts ? alts.split('|') : [], decoys: decoys.split('|') };
};
module.exports = [
  f('The national animal of Scotland is the ____.', 'unicorn', 'unicorns', 'badger|red squirrel|highland cow'),
  f('A group of flamingos is called a ____.', 'flamboyance', '', 'blush|parade|wobble', 'only en'),
  f('A group of porcupines is called a ____.', 'prickle', '', 'cactus|poke|ouch', 'only en'),
  f('A group of pugs is called a ____.', 'grumble', '', 'snort|wrinkle|wheeze', 'only en'),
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
    'thermos|cookie jar|soup can',
    'PG-13'
  ),
  f('The dot over a lowercase "i" is called a ____.', 'tittle', '', 'speckle|jot top|dinkus', 'only en'),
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
    'batteries|cigarettes|hot dogs',
    'PG-13'
  ),
  f(
    'In 1965, astronaut John Young got in trouble for smuggling a ____ into space.',
    'corned beef sandwich',
    'sandwich',
    'harmonica|hamster|bottle of whiskey',
    'PG-13'
  ),
  f('Cap’n Crunch’s full name is Horatio ____ Crunch.', 'Magellan', '', 'Barnacle|Percival|Nelson', 'US'),
  f(
    'In 1386, the French town of Falaise put a ____ on trial for murder.',
    'pig',
    'sow|hog',
    'scarecrow|goose|church bell',
    'PG-13'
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
    'greased pig|barrel of ale|giant egg',
    'PG-13'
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
  f('An octopus has ____ hearts.', 'three', '3', 'two|five|seven'),
  f('Octopuses have ____ blood, because they carry oxygen with copper.', 'blue', '', 'green|purple|orange'),
  f('A cow has no ____ front teeth.', 'upper', 'top', 'lower|baby|golden'),
  f('A giraffe has only ____ bones in its neck, the same as a human.', 'seven', '7', 'twelve|twenty|three'),
  f('Crocodiles cannot stick out their ____.', 'tongue', 'tongues', 'tails|eyebrows|hats'),
  f('Frogs can drink water through their ____.', 'skin', '', 'ears|tails|noses'),
  f('A honeybee has ____ eyes.', 'five', '5', 'three|seven|ten'),
  f('Dolphins sleep with ____ of their brain awake.', 'half', 'one half', 'a quarter|none|all'),
  f("An ostrich's eye is bigger than its ____.", 'brain', '', 'beak|foot|egg'),
  f(
    'Tardigrades survived being exposed to the vacuum of ____ in a 2007 test.',
    'space',
    'outer space',
    'a volcano|a pizza oven|a bathtub'
  ),
  f("A polar bear's skin is actually ____ in color.", 'black', '', 'pink|green|white'),
  f('Flamingos are pink because of what they ____.', 'eat', '', 'wear|sing|dream about'),
  f('Koalas can sleep for up to ____ hours a day.', '22', 'twenty two|twenty-two', 'six|nine|twelve'),
  f('Cats cannot taste ____, a flavor that humans love.', 'sweet', 'sweetness', 'salt|bitter|fish'),
  f('Bats are the only ____ capable of true flight.', 'mammals', 'mammal', 'birds|insects|frogs'),
  f("A goat's pupils are shaped like ____.", 'rectangles', 'rectangle', 'stars|hearts|triangles'),
  f("A camel's hump is mostly ____.", 'fat', 'stored fat', 'water|sand|feathers'),
  f('Starfish can grow back a lost ____.', 'arm', 'arms|limb', 'knee|nose|ear'),
  f('Male seahorses are the ones who give ____.', 'birth', '', 'lectures|milk|haircuts'),
  f('Only ____ mosquitoes bite people.', 'female', '', 'male|sleepy|golden'),
  f('Owls cannot move their ____ in their sockets.', 'eyes', 'eyeballs', 'knees|elbows|eyebrows'),
  f('A group of owls is called a ____.', 'parliament', '', 'gaggle|pod|pride', 'only en'),
  f('A group of ravens is called an ____.', 'unkindness', '', 'parade|knot|wisdom', 'only en'),
  f("A sloth's fur can grow ____ that makes it look green.", 'algae', '', 'moss|mold|ferns'),
  f('Crickets hear through ears on their ____.', 'front legs', 'forelegs', 'antennae|wings|tails'),
  f('Some turtles can breathe through their ____.', 'bottoms', 'butts', 'ears|tails|knees'),
  f('A honeybee has ____ wings.', 'four', '4', 'two|six|eight'),
  f('Giant pandas have a sixth ____ that helps them strip bamboo.', 'finger', 'fingers|digit', 'ear|eyelid|knee'),
  f('Cheetahs can purr, but they cannot ____.', 'roar', '', 'chirp|run|sprint'),
  f('Male platypuses have a venomous ____ on their hind legs.', 'spur', 'spurs', 'claw|tooth|feather'),
  f('Dogs sweat mostly through their ____.', 'paws', 'paw pads|feet', 'ears|tails|tongues'),
  f('Pigs roll in mud partly because they have very few ____.', 'sweat glands', 'sweat gland', 'toes|teeth|feathers'),
  f('Horses can sleep while ____.', 'standing', 'standing up', 'flying|singing|juggling'),
  f('Ants have no ____.', 'lungs', 'lung', 'eyes|legs|antennae'),
  f(
    'A pistol shrimp snaps its claw to make a tiny ____ that cracks loudly.',
    'bubble',
    'bubbles',
    'parachute|rubber duck|pancake'
  ),
  f('Leafcutter ants farm a kind of ____ to eat.', 'fungus', 'fungi', 'moss|bread|seaweed'),
  f('Snails can have hundreds of tiny ____ on a tongue-like organ.', 'teeth', 'tooth', 'hairs|elbows|keys'),
  f(
    'In emperor penguin families, the ____ keeps the egg warm on his feet.',
    'dad',
    'father|male',
    'uncle|pelican|babysitter'
  ),
  f("A narwhal's famous tusk is really a giant ____.", 'tooth', 'teeth', 'horn|bone|straw'),
  f('A honeybee that stings you usually ____.', 'dies', '', 'grows bigger|sings|learns French'),
  f(
    'Nine-banded armadillos almost always give birth to identical ____.',
    'quadruplets',
    'quads|four babies',
    'twins|triplets|quintuplets'
  ),
  f(
    'When frightened, an opossum may ____.',
    'play dead',
    'pretend to be dead|play possum',
    'do yoga|sing opera|knit a scarf'
  ),
  f("A woodpecker's tongue wraps around its ____.", 'skull', 'skulls', 'neck|eyes|beak'),
  f('Rabbits cannot ____.', 'vomit', 'throw up', 'sneeze|sleep|hop'),
  f('Elephants are unable to ____.', 'jump', 'leap', 'sneeze|swim|trumpet'),
  f('Dogs have a third ____ that helps protect their eyes.', 'eyelid', 'eyelids', 'ear|tail|nostril'),
  f('Antarctica is technically the largest ____ on Earth.', 'desert', 'deserts', 'ocean|forest|lake'),
  f('The tallest known living tree is a ____.', 'redwood', 'coast redwood|redwoods', 'maple|palm|pine'),
  f('Bamboo is actually a type of ____.', 'grass', 'a grass', 'fern|cactus|moss'),
  f('A full rainbow is actually a ____.', 'circle', 'circles', 'triangle|square|wiggle'),
  f('Most snowflakes have ____ sides.', 'six', '6', 'five|eight|twelve'),
  f("A sunflower's head is made of hundreds of tiny ____.", 'flowers', 'florets', 'ladybugs|pebbles|buttons'),
  f(
    'The biggest flower in the world, Rafflesia, smells like ____.',
    'rotting meat',
    'rotting flesh|dead meat',
    'vanilla|lemons|bubblegum'
  ),
  f('About ____ percent of an iceberg is hidden underwater.', '90', 'ninety', '10|50|25'),
  f('Saffron threads come from a type of ____.', 'crocus', '', 'lily|tulip|rose'),
  f('Mushrooms are more closely related to ____ than to plants.', 'animals', '', 'rocks|bread|lettuce'),
  f('Lakes freeze from the ____ down.', 'top', 'surface', 'bottom|sides|middle'),
  f('Bananas are slightly ____ because they contain potassium.', 'radioactive', '', 'frozen|invisible|magnetic'),
  f('Apples float because about a quarter of their volume is ____.', 'air', 'air pockets', 'glitter|cheese|feathers'),
  f('Peanuts are not nuts. They are a type of ____.', 'legume', 'legumes', 'grass|mushroom|cereal'),
  f('Vanilla comes from the pod of a type of ____.', 'orchid', 'orchids', 'cactus|palm|fern'),
  f('Watermelon is about ____ percent water.', '92', 'ninety two|ninety-two', '45|67|78'),
  f("Most 'wasabi' served outside Japan is mostly ____.", 'horseradish', 'horseradish root', 'ginger|pickle|cabbage'),
  f('The holes in Swiss cheese are made by ____.', 'bacteria', 'gas bubbles', 'mice|tiny drills|woodpeckers'),
  f('A pineapple takes about ____ to grow from planting.', 'two years', '2 years', 'two months|six weeks|ten days'),
  f('It takes about ____ gallons of maple sap to make one gallon of syrup.', 'forty', '40', 'four|four hundred|ten'),
  f('Almonds are the seeds of a ____, like peaches and cherries.', 'stone fruit', 'drupe', 'berry|vegetable|grain'),
  f('Cashews are in the same plant family as ____.', 'poison ivy', 'poison oak', 'lettuce|cabbage|mint'),
  f('Kiwifruit was originally grown in ____.', 'China', '', 'Peru|Greenland|Ohio'),
  f('Cinnamon is made from the ____ of a tree.', 'inner bark', 'bark', 'roots|petals|pebbles'),
  f('Botanically, an avocado is a giant ____.', 'berry', 'berries', 'nut|pear|cabbage'),
  f('Peppermint is a hybrid of spearmint and ____.', 'watermint', 'water mint', 'basil|oregano|sage'),
  f('Cranberries bounce because they have ____ inside.', 'air pockets', 'air pocket|air', 'jelly|ice cubes|pebbles'),
  f('Eggshells are covered in thousands of tiny ____.', 'pores', 'pore|holes', 'buttons|pockets|zippers'),
  f(
    'Honeybees tell each other where flowers are by ____.',
    'dancing',
    'dance|waggle dance',
    'blinking|sneezing|whistling'
  ),
  f("The banana plant is technically the world's largest ____.", 'herb', 'herbaceous plant', 'tree|cactus|mushroom'),
  f('Your stomach lining is replaced every few ____.', 'days', 'day', 'hours|weeks|years'),
  f(
    'Sweat has almost no smell. The odor comes from ____ on your skin.',
    'bacteria',
    'bacterium|microbes',
    'garlic|cheese|pepper'
  ),
  f('Your ____ lung is a little smaller than the right one.', 'left', '', 'middle|bottom|sleepy'),
  f("Your brain uses about ____ percent of your body's oxygen.", '20', 'twenty', 'five|fifty|two'),
  f('Each of your hands has about ____ bones.', '27', 'twenty seven', '12|40|9'),
  f('You are usually a little ____ in the morning than at night.', 'taller', '', 'shorter|hairier|greener'),
  f('Red blood cells live about ____ days.', '120', 'one hundred twenty', '7|30|365'),
  f('An adult skull is made of ____ bones.', '22', 'twenty two|twenty-two', '8|12|40'),
  f(
    'In Monowi, Nebraska, population 1, the only resident became mayor, bartender and ____.',
    'librarian',
    'the librarian|town librarian',
    'sheriff|school principal|dogcatcher',
    'PG-13'
  ),
  f(
    'In La Paz, Bolivia, people dressed as ____ help pedestrians cross the street.',
    'zebras',
    'zebra|a zebra',
    'superheroes|traffic cones|giant chickens'
  ),
  f(
    'For 20 years, the honorary mayor of Talkeetna, Alaska was a ____ named Stubbs.',
    'cat',
    'cats|orange cat|kitten',
    'moose|snowplow|sled dog'
  ),
  f(
    'In 2007, a struggling Japanese railway gave the job of stationmaster to a ____.',
    'cat',
    'cats|calico cat|kitty',
    'vending machine|six-year-old|tanuki statue'
  ),
  f(
    'In the border town of Baarle, a house belongs to whichever country its ____ is in.',
    'front door',
    'door|main door|entrance|front entrance',
    'bathtub|mailbox|kitchen table'
  ),
  f(
    'In Derby Line, Vermont, the border between the US and Canada runs right through a ____.',
    'library',
    'opera house|theater|public library|library and opera house',
    'bowling alley|pancake house|swimming pool'
  ),
  f(
    'The country of Bhutan measures its success with Gross National ____.',
    'Happiness',
    'Joy|Happyness',
    'Naps|Politeness|Yaks'
  ),
  f(
    'Turkmenistan has a national holiday in August that celebrates ____.',
    'melons',
    'melon|the melon|muskmelons|watermelons',
    'mustaches|carpets with fringe|sand'
  ),
  f(
    'Builders of a road in Iceland had to carefully move a rock said to be a church for ____.',
    'elves',
    'elf|the elves|hidden people|fairies',
    'trolls|puffins|seals'
  ),
  f(
    "Iceland's 13 mischievous Christmas visitors include Spoon-Licker, Window-Peeper and ____-Slammer.",
    'Door',
    'Doors',
    'Piano|Lid|Pancake'
  ),
  f(
    "On Christmas Eve, it's an Icelandic tradition to give each other new ____ to enjoy that night.",
    'books',
    'book|a book',
    'bath salts|jigsaw puzzles|slippers'
  ),
  f(
    'In Catalonia, children get Christmas treats by hitting a smiling ____ with sticks.',
    'log',
    'wooden log|a log|tree log',
    'pumpkin|snowman|mattress'
  ),
  f(
    'Every December 23, artists in Oaxaca, Mexico compete by carving scenes out of ____.',
    'radishes',
    'radish|giant radishes',
    'soap|avocado pits|cheese'
  ),
  f(
    'In Italy, children get treats every January from a kind old ____ called La Befana.',
    'witch',
    'good witch|woman|lady',
    'donkey|mermaid|baker'
  ),
  f(
    "For good luck on New Year's Eve, people in Denmark throw ____ at their friends' front doors.",
    'old dishes',
    'dishes|plates|old plates|china|broken plates|crockery',
    'pickled herring|snowballs|wet mittens'
  ),
  f(
    "In Denmark, friends may cover you in ____ if you turn 25 and aren't married.",
    'cinnamon',
    'cinnamon powder|ground cinnamon',
    'butter|shaving cream|sticky notes'
  ),
  f(
    "At midnight on New Year's Eve, people in Spain eat 12 ____, one for each stroke of the clock.",
    'grapes',
    'grape|green grapes',
    'olives|meatballs|marshmallows'
  ),
  f(
    'Many Filipinos welcome the new year by wearing ____ for good luck.',
    'polka dots',
    'polka dot|dots|polka dot clothes|round shapes|circles',
    'two hats|mismatched shoes|pajamas',
    'US'
  ),
  f(
    "On New Year's Eve in Brazil, people make wishes while jumping over seven ____.",
    'waves',
    'ocean waves|wave',
    'cousins|pineapples|candles'
  ),
  f(
    'In Colombia, people hoping to travel in the new year walk around the block with ____.',
    'an empty suitcase',
    'suitcase|suitcases|empty suitcase|a suitcase|luggage|empty suitcases',
    'a globe|one roller skate|a paper airplane'
  ),
  f(
    'For luck at New Year, many families in Greece smash a ____ on the doorstep.',
    'pomegranate',
    'pomegranates',
    'clay chicken|coconut|loaf of bread'
  ),
  f(
    "The winning numbers in Spain's giant Christmas lottery are ____ by schoolchildren.",
    'sung',
    'sung aloud|sung out loud|chanted|sang',
    'finger-painted|danced|spelled in cookies'
  ),
  f(
    'Every Christmas Eve at 3 p.m., much of Sweden stops to watch ____ on TV.',
    'Donald Duck',
    'Disney|Donald Duck cartoons|Disney cartoons|cartoons|Kalle Anka',
    'a goat parade|ABBA reruns|ski jumping'
  ),
  f(
    "On New Year's Eve, millions of Germans watch an old comedy about a dinner with ____ guests.",
    'imaginary',
    'invisible|pretend|absent|missing|no',
    'identical|very hungry|sleeping'
  ),
  f(
    "In Finland, people tell New Year's fortunes by dropping melted ____ into cold water.",
    'tin',
    'metal|lead',
    'cheese|chocolate|crayons'
  ),
  f(
    "On Finland's National Sleepy Head Day, the last person in bed may get thrown into ____.",
    'a lake',
    'lake|the lake|the sea|sea|water|the water|the ocean',
    'a haystack|a wheelbarrow|a pile of moss'
  ),
  f(
    'The price of a speeding ticket in Finland depends on your ____.',
    'income',
    'salary|pay|wages|earnings|how much you earn|wealth',
    'shoe size|excuse|car color'
  ),
  f(
    'An old Finnish unit of distance is how far a ____ can go before it needs a bathroom break.',
    'reindeer',
    'reindeers|a reindeer',
    'grandfather|sled dog|mailman'
  ),
  f(
    "Finland sends new parents a gift that includes a baby's first bed: a ____.",
    'cardboard box',
    'box|carton|baby box',
    'wooden canoe|giant mitten|laundry basket'
  ),
  f(
    'Finland was home to a world championship in throwing ____.',
    'cell phones',
    'mobile phones|phones|cellphones|cell phone|phone|mobile phone',
    'frozen socks|sauna buckets|accordions'
  ),
  f(
    'Every year in Finland, hundreds of riders compete in jumping and dressage on ____.',
    'hobbyhorses',
    'hobby horses|hobbyhorse|hobby horse|stick horses|toy horses',
    'reindeer|pogo sticks|exercise balls'
  ),
  f(
    'The city of Oulu, Finland hosts the world championships of ____.',
    'air guitar',
    'air guitar playing|playing air guitar',
    'snow angels|competitive yawning|backward skiing'
  ),
  f(
    'In Llanwrtyd Wells, Wales, people race with a snorkel and flippers through a ____.',
    'bog',
    'peat bog|swamp|muddy bog|marsh',
    'car wash|vat of soup|flooded church'
  ),
  f(
    'A fair in Egremont, England has a famous contest for making the best ____.',
    'ugly face',
    'ugly faces|funny face|funny faces|face|faces|silly face|gurn',
    'fake sneeze|sandcastle indoors|excuse'
  ),
  f(
    'In Willaston, England, people compete to charm ____ out of the ground.',
    'worms',
    'worm|earthworms',
    'moles|carrots|snakes'
  ),
  f(
    'In a contest in Ramsbottom, England, people throw sausages to knock down a pile of ____.',
    'Yorkshire puddings',
    'puddings|yorkshire pudding|pudding',
    'teacups|bowler hats|turnips'
  ),
  f(
    'In a yearly battle in Ivrea, Italy, teams throw tons of ____ at each other.',
    'oranges',
    'orange',
    'meatballs|fresh ricotta|bread rolls'
  ),
  f(
    'At a yearly festival in one Spanish village, men in costume jump over rows of ____.',
    'babies',
    'baby|infants|newborns',
    'sleeping sheep|wedding cakes|mayors'
  ),
  f(
    'A festival in Port Lincoln, Australia became famous for its contest in throwing ____.',
    'tuna',
    'fish|a tuna|tunas|frozen tuna',
    'wet towels|pumpkins|surfboards'
  ),
  f(
    'At a festival in Japan, sumo wrestlers hold babies and wait to see which one ____ first.',
    'cries',
    'cry|crying|starts crying|screams|wails',
    'burps|falls asleep|pulls their hair'
  ),
  f(
    'People in Japan traditionally say that a green traffic light is ____.',
    'blue',
    'blue colored',
    'melon|sleepy|gold'
  ),
  f(
    'In a Japanese office, ____ at your desk can be seen as a sign of hard work.',
    'napping',
    'sleeping|falling asleep|taking a nap|nap|sleep|dozing|dozing off',
    'humming|crying quietly|standing on a chair'
  ),
  f(
    'The village of Nagoro, Japan has far more life-size ____ than people.',
    'dolls',
    'scarecrows|doll|scarecrow|puppets',
    'robots|chess pieces|stone frogs'
  ),
  f(
    'An old belief in South Korea warns against sleeping in a closed room with ____ on.',
    'an electric fan',
    'a fan|fan|the fan|electric fan|fans',
    'striped socks|the radio|a wristwatch'
  ),
  f(
    'On the first day of school, German children get a giant ____ filled with treats.',
    'paper cone',
    'cone|cardboard cone|school cone|cones',
    'wooden shoe|pretzel box|stuffed bear'
  ),
  f(
    'In 2009, over a million Norwegians watched a seven-hour TV show of a ____.',
    'train ride',
    'train|train trip|train journey|railway journey',
    'snowman melting|man knitting a tent|moose asleep'
  ),
  f(
    'In 2013, a 12-hour evening of TV in Norway was all about ____.',
    'firewood',
    'wood|logs|chopping wood|fire|a fireplace|a fire',
    'mittens|potato peeling|fog'
  ),
  f(
    'A tunnel in Norway was closed in 2013 after a truckload of ____ burned for days.',
    'cheese',
    'brown cheese|goat cheese',
    'wool sweaters|birthday candles|smoked salmon'
  ),
  f(
    'In 2017, a museum opened in Sweden that was all about ____.',
    'failure',
    'failures|failed products|failed inventions|failing|flops|bad inventions',
    'lost mittens|elevator music|naps'
  ),
  f(
    'In 2016, Sweden set up a phone number that connected callers to a ____.',
    'random Swede',
    'swede|random person|stranger|swedish person|random stranger|random swedish person',
    'talking moose|meatball chef|sleepy choir'
  ),
  f(
    'Zagreb, Croatia has a museum of broken ____.',
    'relationships',
    'relationship|hearts|romances',
    'umbrellas|promises to mom|violins',
    'PG-13'
  ),
  f(
    'New Delhi, India has a museum about the history of the ____.',
    'toilet',
    'toilets|bathroom|loo|restroom',
    'spoon|sneeze|doorbell'
  ),
  f(
    'Leavenworth, Washington has a museum with thousands of ____.',
    'nutcrackers',
    'nutcracker',
    'snow globes|left shoes|garden gnomes'
  ),
  f(
    'Gatlinburg, Tennessee has a museum with more than 20,000 sets of ____.',
    'salt & pepper shakers',
    'salt and pepper shakers|shakers|salt shakers|salt and pepper shaker',
    'false teeth|bunk beds|bagpipes'
  ),
  f(
    'A potter in Avanos, Turkey has a cave covered with ____ given by thousands of visitors.',
    'hair',
    'locks of hair|human hair|hair clippings',
    'single socks|love poems|keychains'
  ),
  f("America's National ____ Museum is in Middleton, Wisconsin.", 'Mustard', 'Mustards', 'Pajama|Doorknob|Gravy'),
  f(
    'A 1986 law in Britain makes it a crime to handle ____ in suspicious circumstances.',
    'salmon',
    'a salmon|fish',
    'cucumbers|trombones|custard'
  ),
  f(
    'Legend says the kingdom will fall if the ____ ever leave the Tower of London.',
    'ravens',
    'raven|crows|birds',
    'candles|cats|teapots'
  ),
  f(
    "By tradition, the new Speaker of Britain's House of Commons is ____ to the chair.",
    'dragged',
    'pulled|hauled|forced|dragged by force',
    'serenaded|carried on a tray|tickled'
  ),
  f(
    'When the king opens Parliament, Buckingham Palace holds one politician as a ____.',
    'hostage',
    'prisoner|captive|pretend hostage',
    'coat rack|food taster|dance partner'
  ),
  f(
    'The cat who lives at 10 Downing Street has the official title Chief ____.',
    'Mouser',
    'Mouser to the Cabinet Office|Mouse Catcher|Mousecatcher',
    'Napper|Whisker|Inspector of Laps'
  ),
  f(
    'In 2011 and 2012, thieves in Quebec stole almost 3,000 tons of ____ from a warehouse.',
    'maple syrup',
    'syrup|maple',
    'hockey pucks|cheese curds|snow shovels'
  ),
  f(
    'Many people in Churchill, Canada leave their ____ unlocked in case a neighbor meets a polar bear.',
    'cars',
    'car|car doors|doors|car door|houses|homes|front doors',
    'refrigerators|sheds full of fish|bicycles'
  ),
  f(
    'Polar bears that wander into Churchill, Canada may be put in a special ____.',
    'jail',
    'prison|bear jail|polar bear jail|holding facility',
    'swimming class|taxi|sweater'
  ),
  f(
    'As a 1961 publicity stunt, Gainesville, Georgia made it illegal to eat fried chicken with ____.',
    'a fork',
    'fork|forks|a knife and fork|knife and fork|utensils|silverware|cutlery',
    'ketchup|your hat on|gloves'
  ),
  f(
    'In 1954, the French town of Châteauneuf-du-Pape passed a law against landing a ____ there.',
    'flying saucer',
    'ufo|spaceship|flying saucers|alien spaceship|ufos|spacecraft',
    'hot-air balloon|flying carpet|seagull'
  ),
  f(
    'To protect the ruins, Greece banned visitors from wearing ____ at some ancient sites.',
    'high heels',
    'heels|high heeled shoes|stilettos|high heel shoes|high heel',
    'togas|roller skates|tap shoes'
  ),
  f(
    'Iceland has an official committee that decides whether a new ____ is allowed.',
    'first name',
    'name|baby name|names|baby names|first names',
    'pizza topping|sweater pattern|snowman'
  ),
  f(
    'Until 2021, the city of Christchurch, New Zealand paid a man to be its official ____.',
    'wizard',
    'wizards|magician|sorcerer',
    'sheep counter|cloud watcher|hugger'
  ),
  f(
    "In 2020, New Zealand's prime minister named the Easter Bunny and ____ as essential workers.",
    'the Tooth Fairy',
    'tooth fairy',
    'Gandalf|the Sandman|Bigfoot'
  ),
  f(
    'In 1969, the country of Tonga issued postage stamps shaped like ____.',
    'bananas',
    'banana|a banana',
    'flip-flops|whales|pineapple rings'
  ),
  f(
    'On the island of Yap, a single piece of traditional ____ can weigh more than a car.',
    'money',
    'currency|stone money|cash|coin|coins',
    'cake|jewelry|underwear'
  ),
  f(
    'A bank in Italy accepts big wheels of ____ as security for loans.',
    'cheese',
    'parmesan|parmesan cheese|parmigiano|parmigiano reggiano',
    'pizza dough|rope|salami'
  ),
  f(
    'Dutch children are told that Sinterklaas arrives every year from ____.',
    'Spain',
    'Madrid',
    'the Moon|Canada|Hawaii'
  ),
  f(
    'In a Dutch summer tradition, kids get left in ____ at night and find their own way back.',
    'the woods',
    'woods|forest|the forest|a forest',
    'a museum|a rowboat|a cheese shop',
    'PG'
  ),
  f(
    'In many Dutch homes, the birthday calendar hangs in the ____.',
    'bathroom',
    'toilet|restroom|loo|wc|washroom',
    'fridge|chicken coop|doghouse'
  ),
  f(
    'At a Christmas Eve dinner in Poland, many families set a place for ____.',
    'an unexpected guest',
    'unexpected guest|a stranger|stranger|guest|a guest|an extra guest|surprise guest',
    "Santa's horse|the family goose|the mayor"
  ),
  f(
    "In an old Czech tradition, the Christmas fish spends a few days in the family's ____.",
    'bathtub',
    'bath|tub|bath tub',
    'piano|teapot|rain boots'
  ),
  f(
    "Young Czech women traditionally toss a ____ at Christmas to see if they'll marry soon.",
    'shoe',
    'shoes|slipper|a shoe',
    'dumpling|pillow|pinecone'
  ),
  f(
    'In the Philippines, the Christmas season starts in ____.',
    'September',
    'early september|sept',
    'July|April|the last week of May',
    'US'
  ),
  f(
    'To greet someone respectfully in Tibet, people traditionally stick out their ____.',
    'tongue',
    'tongues',
    'elbow|left foot|pinky'
  ),
  f('In Bulgaria, a quick upward nod of the head means ____.', 'no', 'nope|not', "dinner's ready|follow me|bless you"),
  f(
    'A cemetery in Săpânța, Romania is famous for its colorful, funny ____.',
    'poems',
    'poem|rhymes|epitaphs|jokes|gravestones|tombstones|crosses|verses',
    'scarecrows|mailboxes|benches'
  ),
  f('The calendar in Ethiopia has 13 ____.', 'months', 'month', 'Mondays|weekends|birthdays'),
  f(
    'In 2011, everybody in the country of Samoa skipped a whole ____.',
    'day',
    'friday|december 30|24 hours',
    'breakfast|winter|birthday'
  ),
  f('After its revolution, France tried out clocks with only ____ hours in a day.', '10', 'ten', '7|3|16'),
  f("In 1712, Sweden's calendar had a February ____.", '30', '30th|thirtieth|thirty|the 30th', '35|0|29 and a half'),
  f(
    'Every August, the town of Killorglin, Ireland crowns a ____ as its king.',
    'goat',
    'wild goat|mountain goat|billy goat',
    'potato|sheepdog|baker'
  ),
  f(
    'In Wales, a traditional gift for your sweetheart is a hand-carved wooden ____.',
    'spoon',
    'love spoon|lovespoon|spoons',
    'sheep|ear|sock'
  ),
  f(
    'In an old English winter tradition, people go outside to sing to ____.',
    'apple trees',
    'trees|apple tree|a tree|an apple tree|orchards',
    'the chickens|haystacks|chimneys'
  ),
  f(
    'The goals in a yearly football game in Ashbourne, England are three ____ apart.',
    'miles',
    'mile',
    'feet|sheep|hedges'
  ),
  f(
    'Once a century, scholars at an Oxford college march around looking for a legendary ____.',
    'duck',
    'mallard|giant duck|ducks',
    'sandwich|ghost horse|left glove'
  ),
  f(
    "Dogs weren't allowed in his Cambridge college, so the poet Lord Byron kept a ____.",
    'bear',
    'tame bear|pet bear|bears',
    'very loud goose|walrus|zebra'
  ),
  f('The German word for glove literally means "hand ____".', 'shoe', 'shoes', 'blanket|pajamas|hat'),
  f('The German word for slug literally means "naked ____".', 'snail', 'snails', 'pickle|noodle|uncle', 'PG'),
  f(
    'The German word for weight gained from eating when you\'re sad literally means "grief ____".',
    'bacon',
    'fat|lard',
    'pudding|pillow|balloon'
  ),
  f(
    'A German who can\'t follow what you\'re saying may tell you, "I only understand ____."',
    'train station',
    'station|railway station|trainstation',
    'cabbage|my dog|Tuesday'
  ),
  f('In Sweden, "There\'s no cow on the ____" means there\'s no need to worry.', 'ice', 'frozen lake', 'roof|sofa|bus'),
  f(
    'In French, you can say it\'s all over by saying, "The ____ are cooked."',
    'carrots',
    'carrot',
    'snails|socks|pigeons'
  ),
  f('The French word for bat, the animal, literally means "bald ____".', 'mouse', 'mice', 'butterfly|vampire|owl'),
  f('The Dutch word for peanut butter literally means "peanut ____".', 'cheese', '', 'mud|glue|jam'),
  f(
    'In Spanish, turning down somebody who likes you is called giving them ____.',
    'pumpkins',
    'pumpkin|squash|squashes|a pumpkin|gourds',
    'cold soup|wet shoes|the broom',
    'PG'
  ),
  f('To wish you luck, Italians say, "Into the mouth of the ____!"', 'wolf', 'wolves', 'volcano|shark|grandmother'),
  f(
    'In Brazil, somebody who takes the blame for others is said to "pay the ____".',
    'duck',
    'ducks',
    'plumber|piano|bus driver'
  ),
  f(
    'In Russian, fooling somebody is called hanging ____ on their ears.',
    'noodles',
    'noodle|pasta|spaghetti',
    'pickles|socks|tiny bells'
  ),
  f(
    'A Japanese proverb says that everybody makes mistakes: "Even ____ fall from trees."',
    'monkeys',
    'monkey',
    'emperors|owls|ninjas'
  ),
  f('The Chinese word for giraffe literally means "long-neck ____".', 'deer', 'deers', 'horse|tree|aunt', 'not zh'),
  f(
    'The Icelandic word for computer mixes the words for "number" and "____".',
    'prophetess',
    'fortune teller|seeress|witch|prophet|psychic|oracle|seer',
    'toaster|troll|lightning'
  ),
  f('The Welsh name for a ladybug means "little red ____".', 'cow', 'cows', 'button|teapot|queen'),
  f(
    'Hundreds of years ago, calling somebody "nice" meant they were ____.',
    'foolish',
    'stupid|silly|ignorant|dumb|a fool|simple',
    'left-handed|very tall|damp',
    'only en'
  ),
  f('The word "muscle" comes from Latin for "little ____".', 'mouse', 'mice', 'mountain|pillow|melon'),
  f(
    'The word "daisy" comes from an Old English name meaning "day\'s ____".',
    'eye',
    'eyes',
    'hat|breakfast|button',
    'only en'
  ),
  f(
    'Long before detectives used it, the word "clue" meant a ball of ____.',
    'yarn',
    'thread|string|wool',
    'wax|dough|mud',
    'only en'
  ),
  f('The word "vaccine" comes from the Latin word for ____.', 'cow', 'cows|a cow', 'needle|brave|ouch'),
  f(
    'The Canary Islands were probably named not after birds, but after ____.',
    'dogs',
    'dog',
    "a pirate's wife|lemons|sailboats"
  ),
  f(
    'The very long medical name "sphenopalatine ganglioneuralgia" just means ____.',
    'brain freeze',
    'ice cream headache|brainfreeze|an ice cream headache|cold headache',
    'hiccups|a stubbed toe|bed head'
  ),
  f(
    'The Japanese word "tsundoku" means buying ____ and letting them pile up.',
    'books',
    'book|unread books',
    'vegetables|umbrellas|exercise machines'
  ),
  f(
    'In the 1800s, many schoolchildren learned a 27th letter of the alphabet: the ____.',
    'ampersand',
    'and sign|and symbol|and',
    'double Q|silent sneeze|question mark'
  ),
  f(
    "If you suffer from pogonophobia, you're afraid of ____.",
    'beards',
    'beard|facial hair',
    'pogo sticks|puppets|ponies'
  ),
  f(
    "In 1934, a big Webster's dictionary printed a word that didn't exist: ____.",
    'dord',
    '',
    'flumpish|snorple|quibbet'
  ),
  f('The cardboard sleeve on a hot cup of coffee can be called a ____.', 'zarf', 'zarfs', 'cupkin|mugger|scaldie'),
  f(
    'On the island of La Gomera, people can hold a conversation across a valley by ____.',
    'whistling',
    'whistle|whistles',
    'drumming on goats|waving laundry|yodeling'
  ),
  f(
    'An old Scottish word, "groak", means to stare silently at someone who is ____.',
    'eating',
    'having dinner|eating food|having a meal',
    'dancing badly|asleep|digging a hole'
  ),
  f('Sunsets on Mars look ____.', 'blue', 'bluish|light blue', 'green|striped|purple'),
  f(
    'Apollo astronauts said that Moon dust smells like ____.',
    'gunpowder',
    'burnt gunpowder|spent gunpowder|fireworks|gun powder',
    'old cheese|wet dog|pencil shavings'
  ),
  f(
    'The astronomer who discovered Uranus wanted to name it after ____.',
    'King George III',
    'king george|the king|george|the king of england|george iii',
    "his sister's cat|Shakespeare|his landlord"
  ),
  f(
    'In 2013, the Curiosity rover, all alone on Mars, played ____ to itself.',
    'Happy Birthday',
    'the birthday song|happy birthday to you|birthday song',
    'Jingle Bells|checkers|the bagpipes'
  ),
  f(
    'When Apollo 10 flew to the Moon in 1969, its two ships were named Charlie Brown and ____.',
    'Snoopy',
    'snoopy the dog',
    'Garfield|Mickey|Big Bird'
  ),
  f(
    'In 1965, two astronauts surprised Mission Control by playing ____ in space.',
    'Jingle Bells',
    'harmonica|a harmonica|the harmonica|bells|a christmas song|music',
    'hide-and-seek|the tuba|Yankee Doodle'
  ),
  f(
    'Astronaut Charlie Duke left a ____ on the Moon in 1972.',
    'family photo',
    'photo|picture|photograph|picture of his family|photo of his family|family picture|family portrait',
    'pair of slippers|birthday cake|parking ticket'
  ),
  f(
    "Asteroid 2309 is named Mr. Spock, after the discoverer's ____.",
    'cat',
    'pet cat|cats|pet',
    'mailman|rowboat|grandfather'
  ),
  f('On Neptune, scientists think it may rain ____.', 'diamonds', 'diamond', 'glue|hot soup|ping pong balls'),
  f(
    'In 2016, astronaut Scott Kelly chased a crewmate around the Space Station in a ____.',
    'gorilla suit',
    'gorilla costume|monkey suit|ape suit|ape costume|monkey costume|costume',
    'sleeping bag|ball gown|shark cage'
  ),
  f(
    'When pieces of a US space station fell on Australia in 1979, a local council fined NASA for ____.',
    'littering',
    'litter|dumping trash|dumping|trash',
    'trespassing|scaring sheep|parking'
  ),
  f(
    'For good luck during big space missions, NASA scientists in California eat ____.',
    'peanuts',
    'peanut|nuts',
    'blue gelatin|Moon pies|pancakes'
  ),
  f(
    'Crews on Russian spaceships hang up a ____ that floats when they reach space.',
    'stuffed toy',
    'toy|stuffed animal|doll|plush toy|teddy bear|teddy|small toy',
    'pickle|house key|sock'
  ),
  f(
    'The first helicopter on Mars carried a tiny piece of ____.',
    'the Wright Flyer',
    'the wright brothers plane|wright brothers plane|wright flyer|the first airplane|first airplane|an airplane|airplane|the first plane|a plane',
    "the Titanic|Santa's sleigh|birthday cake"
  ),
  f(
    'In 1997, scientists used very strong magnets to make a live ____ float in the air.',
    'frog',
    'frogs|small frog',
    'hamster|lobster|chicken'
  ),
  f(
    'Two scientists won a Nobel Prize for work they began by playing with ____ and pencil lead.',
    'sticky tape',
    'tape|scotch tape|clear tape|adhesive tape',
    'bubble gum|shoelaces|mashed potatoes'
  ),
  f(
    "The world's first webcam was used to watch a ____.",
    'coffee pot',
    'coffeepot|coffee maker|coffee machine|pot of coffee',
    'goldfish|parking spot|sleeping professor'
  ),
  f(
    'In 2016, the British public voted to name a new science ship ____.',
    'Boaty McBoatface',
    'boaty mcboat face|boaty',
    'Shippy Longstocking|Floaty McFloat|Sir Sinks-a-Lot'
  ),
  f(
    'The astronomer Tycho Brahe had a metal ____.',
    'nose',
    'false nose|fake nose|brass nose',
    'mustache|bathrobe|ear trumpet'
  ),
  f(
    'To find out if they could hear, Charles Darwin had a bassoon played to his ____.',
    'earthworms',
    'worms|earthworm|worm',
    'tomatoes|tortoises|mailmen'
  ),
  f(
    'Many farmers get their cows to swallow a ____, to keep them healthy.',
    'magnet',
    'magnets',
    'marble|whole onion|tiny bell'
  ),
  f(
    'Yoro, Honduras holds a yearly festival for a storm said to rain ____.',
    'fish',
    'fishes|sardines',
    'frogs|coconuts|warm soup'
  ),
  f(
    'Early visitors to Yellowstone used the Old Faithful geyser to ____.',
    'wash their clothes',
    'wash clothes|do laundry|do their laundry|clean clothes|laundry',
    'boil lobsters|launch hats|shave'
  ),
  f(
    "Big Ben's clock is kept on time by adding or removing old ____.",
    'pennies',
    'penny|coins|pence',
    'teaspoons|bricks|biscuits'
  ),
  f(
    'Among the stone carvings on Washington National Cathedral is the head of ____.',
    'Darth Vader',
    'vader',
    'Bugs Bunny|Elvis|the Cookie Monster'
  ),
  f(
    'The city of Truth or Consequences, New Mexico was named after a ____.',
    'radio show',
    'game show|quiz show|radio program|radio quiz show|show|radio game show',
    'lost bet|racehorse|board game'
  ),
  f(
    'The town of Boring, Oregon has a special friendship with a Scottish village named ____.',
    'Dull',
    '',
    'Yawn|Beige|Meh'
  ),
  f('The official state sport of Maryland is ____.', 'jousting', 'joust|jousts', 'crab racing|croquet|thumb wrestling'),
  f(
    'In 2007, Oklahoma chose ____ as its official state vegetable.',
    'watermelon',
    'the watermelon|watermelons',
    'popcorn|the pickle|ketchup'
  ),
  f(
    'Dozens of camels were kicked out of a 2021 beauty contest in Saudi Arabia for using ____.',
    'Botox',
    'botox injections|fillers|plastic surgery|cosmetic surgery',
    'fake eyelashes|hair spray|high heels'
  ),
  f(
    'In Meghalaya, India, people build living ____ out of tree roots.',
    'bridges',
    'bridge|root bridges',
    'bathtubs|ladders to the Moon|soccer goals'
  ),
  f(
    'In 1982, Key West jokingly declared war on the US and attacked with stale ____.',
    'bread',
    'cuban bread|bread loaves|loaf of bread',
    'popcorn|donuts|key lime pie'
  ),
  f(
    'In Windsor, Nova Scotia, people have raced across a lake in giant hollow ____.',
    'pumpkins',
    'pumpkin',
    'cheeses|wedding cakes|rubber boots'
  ),
  f(
    'In one real sport, players switch back and forth between boxing and ____.',
    'chess',
    'playing chess',
    'knitting|ballet|baking'
  ),
  f(
    'Kiiking is an Estonian sport where people try to go all the way around on a giant ____.',
    'swing',
    'swings|swing set',
    'pancake|spoon|clock hand'
  ),
  f(
    'In 2019, an artwork at a Miami art fair made headlines: a ____ taped to a wall.',
    'banana',
    'bananas|real banana',
    'fried egg|flip-flop|sleeping artist'
  ),
  f(
    'In 1961, a New York museum showed a Matisse artwork for 47 days before anyone saw it was ____.',
    'upside down',
    'upside-down|the wrong way up|hung upside down',
    'still wet|a napkin|a photocopy'
  ),
  f(
    'In 1955, artist Salvador Dalí arrived for a talk in a Rolls-Royce full of ____.',
    'cauliflower',
    'cauliflowers',
    'melting clocks|live penguins|whipped cream'
  ),
  f(
    'In 1494, the ruler of Florence asked Michelangelo to make him a ____.',
    'snowman',
    'snow man|snow sculpture|snow statue',
    'birthday card|chocolate horse|new hat'
  ),
  f(
    'The famous painter Pablo Picasso owned a painting made by a ____.',
    'chimpanzee',
    'chimp|monkey|ape|chimps',
    'parrot|ghost|very young elephant'
  ),
  f(
    'The farmer in the painting "American Gothic" was really the artist\'s ____.',
    'dentist',
    'the dentist',
    'barber|piano teacher|boss'
  ),
  f(
    'An orchestra in Vienna plays instruments made of fresh ____.',
    'vegetables',
    'vegetable|veggies|carrots|produce',
    'bread|ice|pasta'
  ),
  f('An organ concert in Halberstadt, Germany is planned to last 639 ____.', 'years', 'year', 'hours|sneezes|Tuesdays'),
  f(
    'The French composer Erik Satie wrote that he only ate foods that were ____.',
    'white',
    'the color white|colored white',
    'round|crunchy|older than him'
  ),
  f(
    'Mozart wrote a poem and held a funeral for his pet ____.',
    'starling',
    'bird|pet bird',
    'snail|poodle|goldfish',
    'PG-13'
  ),
  f(
    'One comic concert piece from 1956 has solo parts for a floor polisher and three ____.',
    'vacuum cleaners',
    'vacuums|vacuum cleaner|hoovers|vacuum',
    'alarm clocks|blenders|crying babies'
  ),
  f(
    'Composer Karlheinz Stockhausen wrote a piece for four musicians, each in their own ____.',
    'helicopter',
    'helicopters|a helicopter',
    'bathtub|igloo|elevator'
  ),
  f('A city in Turkey has the same name as ____.', 'Batman', 'bat man|a superhero|superhero', 'Shrek|Chewbacca|Popeye'),
  f(
    'Play-Doh was first sold as a product for cleaning ____.',
    'wallpaper',
    'wall paper|walls',
    'pianos|bowling balls|car seats'
  ),
  f(
    'After flopping as wallpaper, Bubble Wrap was next pitched as insulation for ____.',
    'greenhouses',
    'greenhouse|green houses',
    'igloos|doghouses|submarines'
  ),
  f(
    'The name "Slinky" was picked out of a dictionary by the inventor\'s ____.',
    'wife',
    'betty|betty james|his wife',
    'mailman|parrot|dentist'
  ),
  f(
    'The toy name LEGO comes from two Danish words that mean ____.',
    'play well',
    'play good|to play well',
    'snap tight|tiny house|small brick'
  ),
  f(
    'The first toy ever advertised on television was ____.',
    'Mr. Potato Head',
    'potato head|mister potato head|mr potatohead',
    'the yo-yo|Slinky|Raggedy Ann'
  ),
  f('The full name of the Barbie doll is Barbara Millicent ____.', 'Roberts', '', 'Sunshine|Peterson|Dreamhouse'),
  f("Barbie's boyfriend Ken has a last name: it's ____.", 'Carson', '', 'Dollface|Jenkins|Malibu'),
  f(
    'Silly Putty was discovered while scientists were trying to make a substitute for ____.',
    'rubber',
    'synthetic rubber|fake rubber',
    'cheese|leather|chewing gum'
  ),
  f("In the board game Operation, the patient's name is Cavity ____.", 'Sam', '', 'Bob|Joe|Larry'),
  f(
    'Erno Rubik, inventor of the famous cube, was a college teacher of ____.',
    'architecture',
    'design|interior design',
    'mathematics|magic|gym'
  ),
  f(
    'The Frisbee got its name from a company whose empty tins students tossed around. The company made ____.',
    'pies',
    'pie',
    'cookies|sardines|popcorn'
  ),
  f(
    'In 1903, a box of eight Crayola crayons cost just a ____.',
    'nickel',
    '5 cents|five cents',
    'penny|dime|quarter',
    'US'
  ),
  f('The "cray" in Crayola comes from the French word for ____.', 'chalk', '', 'color|wax|rainbow'),
  f('A Magic 8 Ball has exactly ____ possible answers inside.', '20', 'twenty', '8|12|64'),
  f(
    'The gray stuff you scrape away to draw on an Etch A Sketch is ____ powder.',
    'aluminum',
    'aluminium|aluminum powder',
    'charcoal|pencil|moon'
  ),
  f(
    'The game Twister took off after Johnny Carson played it on TV with actress ____.',
    'Eva Gabor',
    'gabor|eva',
    'Lucille Ball|Betty White|Doris Day',
    'US'
  ),
  f(
    'The board game Candy Land was designed by a woman who was recovering from ____.',
    'polio',
    '',
    'a broken leg|hiccups|chicken pox'
  ),
  f(
    'The inventor of Lincoln Logs was the son of a famous ____.',
    'architect',
    'frank lloyd wright|architecture designer',
    'lumberjack|president|magician',
    'US'
  ),
  f(
    'Before it was named Scrabble, the word game was called ____.',
    'Criss-Crosswords',
    'criss cross words|crisscrosswords|lexiko|criss crosswords',
    'Spell-o-Rama|Letter Soup|Word Salad'
  ),
  f(
    "Nintendo's hero Mario was named after the company's American warehouse ____.",
    'landlord',
    'land lord|owner|building owner',
    'janitor|forklift|cat'
  ),
  f(
    "In the arcade game Donkey Kong, Mario's job was not plumber. He was a ____.",
    'carpenter',
    'a carpenter',
    'zookeeper|banana farmer|firefighter'
  ),
  f(
    "Pac-Man's creator said a ____ with a slice missing helped inspire the shape.",
    'pizza',
    'pizza pie',
    'birthday cake|cheese wheel|cookie'
  ),
  f('In Japan, the game Pac-Man was first released under the name ____ Man.', 'Puck', 'puckman', 'Munch|Chomp|Dot'),
  f('Sonic the Hedgehog is blue to match the logo of ____.', 'Sega', 'sega logo', 'Sony|Blockbuster|the Smurfs'),
  f(
    'Cabbage Patch Kids dolls each came with official ____ papers.',
    'adoption',
    'adoptive',
    'passport|vaccination|diploma'
  ),
  f(
    'The inventor of the Super Soaker water gun was an engineer who had worked for ____.',
    'NASA',
    'the space agency|jet propulsion lab',
    'the Coast Guard|SeaWorld|a fire department'
  ),
  f(
    'The card game Uno was invented by an Ohio ____.',
    'barber',
    'barbershop owner|hairdresser',
    'farmer|dentist|bus driver'
  ),
  f(
    'The first Nerf ball was sold as a ball you could safely throw ____.',
    'indoors',
    'inside|in the house',
    'underwater|at grandma|at windows'
  ),
  f(
    'One of the first products from the company that became Sony was an electric ____ cooker.',
    'rice',
    '',
    'egg|hot dog|noodle'
  ),
  f(
    'In 1938, Samsung started out as a business that traded noodles and ____.',
    'dried fish',
    'fish|dry fish',
    'umbrellas|silk socks|firewood'
  ),
  f(
    'The phone maker Nokia began in 1865 as a ____ mill.',
    'paper',
    'pulp|wood pulp|paper pulp',
    'flour|cotton|chocolate'
  ),
  f(
    'Before it built fancy sports cars, Lamborghini made ____.',
    'tractors',
    'tractor|farm tractors',
    'pasta makers|accordions|wheelbarrows'
  ),
  f(
    'Long before cars, the Peugeot company made kitchen ____ that are still sold today.',
    'pepper grinders',
    'pepper mills|coffee grinders|coffee mills|grinders|mills',
    'egg timers|cheese graters|toasters'
  ),
  f(
    'Carmaker Toyota grew out of a company that made automatic ____.',
    'looms',
    'loom|weaving looms|weaving machines',
    'pianos|doors|noodle makers'
  ),
  f(
    'Jeff Bezos first registered his online store under a magical name: ____.',
    'Cadabra',
    'abracadabra',
    'Presto|Alakazam|Wizzle'
  ),
  f('Before it was Google, the search engine was nicknamed ____.', 'BackRub', 'back rub', 'FootMassage|Snoop|Digger'),
  f(
    'The first item ever sold on eBay was a broken ____.',
    'laser pointer',
    'laser|pointer',
    'toaster|lava lamp|accordion'
  ),
  f(
    'The student who designed the Nike swoosh was first paid just $____.',
    '35',
    'thirty five|thirty-five',
    '2|500|10,000'
  ),
  f("Pepsi was originally sold under the name ____'s Drink.", 'Brad', 'brads|brad s', 'Pop|Doc|Fizzy Fred'),
  f(
    'The Seattle coffee chain Starbucks took its name from a character in the book ____.',
    'Moby Dick',
    'moby-dick',
    'Treasure Island|Peter Pan|Oliver Twist'
  ),
  f('The puffy white Michelin Man has a real name: ____.', 'Bibendum', 'bib', 'Marshmallow Mike|Tubby Tom|Pierre Puff'),
  f(
    "The Pillsbury Doughboy's official name is ____.",
    "Poppin' Fresh",
    'poppin fresh|popping fresh|poppie fresh',
    'Doughy Joe|Biscuit Bill|Sir Rise-a-Lot',
    'US'
  ),
  f("Mr. Peanut's full name is Bartholomew Richard Fitzgerald-____.", 'Smythe', 'smith', 'Nutley|Shelby|Crunch', 'US'),
  f(
    'Kleenex tissues were first marketed for wiping off ____.',
    'makeup',
    'make up|cold cream|cosmetics',
    'eyeglasses|car windows|fingerprints'
  ),
  f(
    'Listerine, now a mouthwash, was once also sold as a cleaner for ____.',
    'floors',
    'floor|the floor',
    'saddles|tubas|windows'
  ),
  f(
    'Before chocolate, Milton Hershey found success making ____.',
    'caramels',
    'caramel|caramel candy',
    'pretzels|lollipops|fudge'
  ),
  f('The founders of toy giant Mattel started out making picture ____.', 'frames', 'frame', 'books|postcards|hooks'),
  f(
    'Yamaha, now famous for motorcycles and pianos, got its start with reed ____.',
    'organs',
    'organ',
    'baskets|fishing rods|whistles'
  ),
  f("Before Ronald, the McDonald's mascot was a little chef named ____.", 'Speedee', 'speedy', 'Patty|Flip|Chuckles'),
  f(
    'The first actor to play Ronald McDonald, Willard Scott, became a famous TV ____.',
    'weatherman',
    'weather man|weather forecaster|meteorologist',
    'chef|judge|magician'
  ),
  f(
    "A Snickers candy bar was named after the Mars family's favorite ____.",
    'horse',
    'family horse|pony',
    'uncle|dog|comedian'
  ),
  f(
    'The first 3 Musketeers packs had three pieces: chocolate, vanilla and ____.',
    'strawberry',
    '',
    'banana|peanut butter|mint'
  ),
  f(
    'Life Savers candy was invented as a summer treat that would not ____.',
    'melt',
    'melt in the heat',
    'stick|sink|crumble'
  ),
  f("On Cracker Jack boxes, the sailor boy's dog is named ____.", 'Bingo', '', 'Popper|Skipper|Peanut', 'US'),
  f(
    'The man who founded Avon started out selling ____ door to door.',
    'books',
    'book|encyclopedias',
    'brooms|ladders|pickles'
  ),
  f(
    'Gatorade was invented to help the football team at the University of ____.',
    'Florida',
    'florida gators',
    'Texas|Alabama|Alaska',
    'US'
  ),
  f(
    "In the 1800s, Colgate's toothpaste didn't come in a tube. It came in a ____.",
    'jar',
    'glass jar',
    'shoebox|teapot|paper bag'
  ),
  f(
    "The K in the furniture store name IKEA stands for the founder's last name, ____.",
    'Kamprad',
    '',
    'Knutson|Kringle|Karlsson'
  ),
  f(
    'An engineer got the idea for the microwave oven when a ____ melted in his pocket.',
    'candy bar',
    'chocolate bar|chocolate|peanut cluster bar|candy',
    'popsicle|stick of butter|crayon'
  ),
  f(
    'Post-it Notes were first yellow because the lab next door only had yellow ____.',
    'scrap paper',
    'paper|scraps',
    'paint|napkins|folders'
  ),
  f(
    "The idea for Velcro came from the prickly ____ stuck to a man's dog after a walk.",
    'burrs',
    'burs|burr|burdock burrs|burdock',
    'pine needles|caterpillars|thistle fluff'
  ),
  f(
    'The inventor of the machine that slices bread had trained as a ____.',
    'jeweler',
    'jeweller|a jeweler',
    'barber|blacksmith|baker'
  ),
  f(
    'In 1943, the US government briefly banned ____ bread to save supplies.',
    'sliced',
    'presliced|pre sliced',
    'raisin|toasted|banana'
  ),
  f(
    'The word "zipper" caught on after B.F. Goodrich used the fastener on its ____.',
    'boots',
    'galoshes|rubber boots|overshoes|boot',
    'tents|suitcases|pajamas'
  ),
  f(
    'At age 15, a chilly Maine boy named Chester Greenwood invented ____.',
    'earmuffs',
    'ear muffs|earmuff',
    'mittens|snowshoes|long johns'
  ),
  f(
    'The Band-Aid was invented by a man whose ____ kept cutting herself in the kitchen.',
    'wife',
    'his wife',
    'daughter|grandma|chef'
  ),
  f(
    'Mary Anderson thought up the windshield wiper while riding a ____ in New York.',
    'streetcar',
    'trolley|street car|tram|trolley car',
    'ferry|elephant|bicycle'
  ),
  f(
    'The woman who invented Liquid Paper was the mom of a singer in the band ____.',
    'The Monkees',
    'monkees|the monkeys|monkeys',
    'The Beach Boys|The Eagles|The Carpenters'
  ),
  f(
    'Josephine Cochrane invented a dishwasher because she was tired of her fine ____ getting chipped.',
    'china',
    'dishes|plates|china dishes',
    'fingernails|teeth|countertops'
  ),
  f(
    'Alexander Graham Bell thought people should answer the telephone by saying "____."',
    'ahoy',
    'ahoy hoy|ahoy-hoy',
    'howdy|greetings|yoo-hoo'
  ),
  f(
    'In 1947, computer workers taped an actual ____ into a logbook as the "bug" causing trouble.',
    'moth',
    'a moth',
    'beetle|cockroach|spider'
  ),
  f(
    'The very first video uploaded to YouTube shows a young man at the ____.',
    'zoo',
    'san diego zoo',
    'beach|mall|dentist'
  ),
  f(
    'The first text message ever sent, in 1992, said "____."',
    'Merry Christmas',
    'happy christmas|merry xmas',
    'Can you hear me?|Testing testing|Hello, world'
  ),
  f(
    "An early American alarm clock, built in 1787, could only ring at ____ o'clock in the morning.",
    '4',
    'four',
    '6|9|11'
  ),
  f('The first computer mouse was a small box made of ____.', 'wood', 'wooden', 'brass|soap|cardboard'),
  f(
    'Before the stethoscope was built, its inventor listened to a chest through rolled-up ____.',
    'paper',
    'sheets of paper|a sheet of paper',
    'socks|leather|lettuce'
  ),
  f(
    "To promote his invention, the trampoline's creator was photographed bouncing with a ____.",
    'kangaroo',
    'kangeroo',
    'circus bear|poodle|penguin'
  ),
  f('Cotton candy was co-invented by a man who worked as a ____.', 'dentist', 'a dentist', 'farmer|clown|mailman'),
  f(
    'High-heeled shoes were first worn by men to help with ____.',
    'horseback riding',
    'riding horses|riding|horse riding',
    'picking apples|dancing|wading'
  ),
  f(
    'Jonas Hanway got laughed at in 1700s London just for carrying an ____.',
    'umbrella',
    '',
    'ostrich egg|alarm clock|accordion'
  ),
  f(
    'President Calvin Coolidge kept a pet ____ named Rebecca at the White House.',
    'raccoon',
    'racoon',
    'ostrich|goat|otter'
  ),
  f(
    "President Theodore Roosevelt's kids once sneaked a ____ into the White House elevator.",
    'pony',
    'horse|shetland pony',
    'goat|piglet|moose'
  ),
  f(
    'President Taft let a ____ named Pauline graze on the White House lawn.',
    'cow',
    'dairy cow|milk cow',
    'zebra|llama|goose'
  ),
  f('Woodrow Wilson had a flock of ____ trim the White House lawn.', 'sheep', 'lambs', 'geese|goats|rabbits'),
  f('Abraham Lincoln is honored in the National ____ Hall of Fame.', 'wrestling', '', 'pie baking|checkers|whistling'),
  f(
    'Benjamin Franklin is honored in the International ____ Hall of Fame.',
    'swimming',
    'swim',
    'juggling|kite flying|bowling'
  ),
  f('In Victorian London, mail could be delivered up to ____ times a day.', '12', 'twelve|a dozen', '2|30|100'),
  f(
    'In 1913, a few American families actually sent their ____ through the mail.',
    'children',
    'kids|babies|child|baby',
    'pianos|false teeth|grandfathers'
  ),
  f('The famous Pony Express lasted only about ____ months.', '18', 'eighteen', '3|60|120', 'US'),
  f(
    'As a young man, Julius Caesar was kidnapped by ____ and joked that their ransom was too low.',
    'pirates',
    'pirate',
    'farmers|monkeys|actors'
  ),
  f(
    'Before the Statue of Liberty was finished, her torch arm was shown off in ____.',
    'Philadelphia',
    'philly',
    'Boston|Chicago|London'
  ),
  f(
    'In 1859, a San Francisco man declared himself ____ of the United States, and locals played along.',
    'Emperor',
    'the emperor',
    'Pharaoh|Wizard|Duke'
  ),
  f('Winners at the 1896 Olympics got a silver medal and a branch from an ____ tree.', 'olive', '', 'oak|orange|apple'),
  f("Britain's first postage stamp, issued in 1840, was called the Penny ____.", 'Black', '', 'Queen|Lick|Flyer'),
  f(
    'Until 1920, ____ was an official Olympic sport.',
    'tug of war',
    'tug-of-war|tug o war',
    'hopscotch|leapfrog|sack racing'
  ),
  f(
    'The first man across the line in the 1904 Olympic marathon had ridden part of the way in a ____.',
    'car',
    'automobile|a car',
    'wagon|rowboat|wheelbarrow'
  ),
  f(
    'During the 1904 Olympic marathon, a Cuban runner stopped to snack on ____ and got a stomachache.',
    'apples',
    'rotten apples|apple',
    'pickles|hot dogs|peanuts'
  ),
  f('The first basketball games used ____ baskets as hoops.', 'peach', 'peaches', 'laundry|picnic|bread'),
  f('Volleyball was originally called ____.', 'mintonette', 'mintonet', 'netsmack|bopball|slapdash'),
  f(
    'The first Wimbledon tennis tournament was held partly to raise money to fix a lawn ____.',
    'roller',
    'pony roller|lawn roller',
    'mower|sprinkler|gnome'
  ),
  f('In 1971, astronaut Alan Shepard played a little ____ on the moon.', 'golf', '', 'baseball|hopscotch|tennis'),
  f(
    'Footballs are nicknamed "pigskins," but NFL balls are actually made from ____ leather.',
    'cow',
    'cowhide|cows|cattle',
    'goat|buffalo|alligator',
    'US'
  ),
  f(
    'Before a big league game, every new baseball gets rubbed with special ____.',
    'mud',
    'river mud',
    'butter|sand|wax'
  ),
  f(
    'Despite their name, the Harlem Globetrotters got their start in ____.',
    'Chicago',
    'illinois',
    'Boston|Paris|Kansas'
  ),
  f(
    'Table tennis has had several nicknames, including ping pong and ____.',
    'wiff-waff',
    'wiff waff|whiff whaff|whiff waff',
    'tick-tack|bip-bop|plink-plonk'
  ),
  f(
    'The winner of the Indianapolis 500 traditionally celebrates by drinking ____.',
    'milk',
    'a bottle of milk|whole milk',
    'lemonade|orange juice|maple syrup'
  ),
  f('Before a bout, sumo wrestlers toss a handful of ____ into the ring.', 'salt', '', 'rice|flower petals|sand'),
  f(
    'Many Olympic curling stones are made of granite from a tiny Scottish ____.',
    'island',
    'isle|ailsa craig',
    'castle|village|sheep farm'
  ),
  f(
    'The makers of "E.T." used Reese\'s Pieces after the company behind ____ passed.',
    "M&M's",
    'mms|m and ms|m&ms|mars',
    'Skittles|Oreos|Jell-O'
  ),
  f(
    'The T. rex roar in "Jurassic Park" was made partly from the squeal of a baby ____.',
    'elephant',
    '',
    'pig|walrus|donkey'
  ),
  f(
    'Chewbacca\'s growls in "Star Wars" were built mostly from recordings of ____.',
    'bears',
    'bear',
    'camels|seals|bulldogs'
  ),
  f(
    "Darth Vader's famous breathing was recorded using ____ gear.",
    'scuba',
    'scuba diving|diving',
    'vacuum cleaner|hospital|beekeeping'
  ),
  f(
    'The hum of a lightsaber came partly from an old movie ____.',
    'projector',
    'film projector|projector motor',
    'popcorn machine|organ|fan'
  ),
  f('In "The Wizard of Oz," Toto was played by a female dog named ____.', 'Terry', '', 'Lassie|Peaches|Dolly'),
  f('While filming "Jaws," the crew gave the mechanical shark the nickname ____.', 'Bruce', '', 'Harold|Chompy|Steve'),
  f('In the "Toy Story" films, Woody the cowboy\'s last name is ____.', 'Pride', '', 'Boots|Roundup|Sheriff'),
  f(
    'Walt Disney nearly called Mickey Mouse ____, until his wife objected.',
    'Mortimer',
    'mortimer mouse',
    'Melvin|Cheddar|Murray'
  ),
  f('The very first Academy Awards ceremony handed out its prizes in about ____ minutes.', '15', 'fifteen', '3|90|240'),
  f(
    'During World War II, Oscar statues were made of painted ____ to save metal.',
    'plaster',
    '',
    'wood|soap|cardboard'
  ),
  f(
    'For "Snow White," Walt Disney got a special award: one regular Oscar and seven ____.',
    'little Oscars',
    'mini oscars|small oscars|miniature oscars|tiny oscars',
    'pickaxes|apples|tiny hats'
  ),
  f(
    'Before creating "SpongeBob," Stephen Hillenburg taught ____.',
    'marine biology',
    'marine science|ocean science|biology',
    'cooking|swimming|art history'
  ),
  f(
    'Harrison Ford was working as a ____ when he landed the role of Han Solo.',
    'carpenter',
    'woodworker',
    'pizza driver|pilot|lifeguard'
  ),
  f(
    'A studio boss wanted to retitle "Back to the Future" as "Spaceman from ____."',
    'Pluto',
    'planet pluto',
    'Mars|Ohio|Tomorrow'
  ),
  f(
    'In early scripts of "Back to the Future," the time machine wasn\'t a car but a ____.',
    'refrigerator',
    'fridge|icebox',
    'phone booth|bathtub|lawn mower'
  ),
  f(
    'Pixar started out as the computer division of the company ____.',
    'Lucasfilm',
    'lucas film|lucasfilms',
    'IBM|Hanna-Barbera|Kodak'
  ),
  f(
    "The Muppets' creator, Jim Henson, made the first Kermit partly from his mother's old ____.",
    'coat',
    'spring coat|jacket',
    'curtains|bathrobe|slippers'
  ),
  f(
    "The halves of a ____ ball were used to make Kermit's first eyes.",
    'ping pong',
    'ping-pong|table tennis|pingpong',
    'golf|tennis|gum'
  ),
  f(
    'Paul McCartney\'s placeholder title for the song "Yesterday" was "Scrambled ____."',
    'Eggs',
    'egg',
    'Brains|Words|Socks'
  ),
  f(
    'The tune of "Happy Birthday to You" was first a classroom song called "Good ____ to All."',
    'Morning',
    '',
    'Night|Luck|Manners'
  ),
  f(
    "Before they were The Beatles, John Lennon's band was called The ____.",
    'Quarrymen',
    'quarry men',
    'Mop Tops|Silver Spoons|Liverpool Lads'
  ),
  f(
    'Elvis Presley had a mischievous pet ____ named Scatter.',
    'chimpanzee',
    'chimp|monkey|ape',
    'skunk|parrot|alligator'
  ),
  f(
    "The rock band Lynyrd Skynyrd named itself after the members' high school ____ teacher.",
    'gym',
    'pe|p e|phys ed|physical education|sports',
    'math|shop|music'
  ),
  f(
    'Some of the oldest known musical instruments are ____ carved from bird bones.',
    'flutes',
    'flute|whistles',
    'drums|kazoos|harps'
  ),
  f('Beethoven was said to count out exactly ____ coffee beans for each cup.', '60', 'sixty', '13|200|7'),
  f(
    "The band name ABBA comes from the four members' ____.",
    'initials',
    'first initials|first letters|first names',
    'pets|hometowns|birthdays'
  ),
  f(
    'Brian May, the guitarist of Queen, has a PhD in ____.',
    'astrophysics',
    'astronomy|physics|space science',
    'dentistry|zoology|poetry'
  ),
  f(
    "Ringo Starr was the first narrator of the children's TV show ____.",
    'Thomas and Friends',
    'thomas the tank engine|thomas|thomas friends',
    'Bob the Builder|Postman Pat|Paddington'
  ),
  f('The theremin is an instrument you play without ____ it.', 'touching', '', 'seeing|hearing|plugging in'),
  f('Mozart was composing his own little pieces by the age of ____.', '5', 'five', '2|12|17'),
  f(
    'The first Monopoly-style board game, patented by Lizzie Magie, was called The ____ Game.',
    "Landlord's",
    'landlords|landlord|landlord s',
    "Banker's|Mayor's|Railroad"
  ),
  f(
    'The first product Amazon ever sold to a customer online was a ____.',
    'book',
    'science book',
    'toaster|compact disc|stapler'
  ),
  f(
    'Basketball inventor James Naismith coached at Kansas and is its only coach with a ____ record.',
    'losing',
    'losing record',
    'perfect|tied|blank'
  ),
  f(
    "The first Ferris wheel was built to rival France's ____.",
    'Eiffel Tower',
    'the eiffel tower',
    'Louvre|Arc de Triomphe|Notre Dame'
  ),
  f(
    "A Hershey's Kiss has a little paper flag on top, which the company calls a ____.",
    'plume',
    '',
    'tassel|pennant|wick'
  ),
  f(
    "Play-Doh's smell is so famous that Hasbro registered it as a ____.",
    'trademark',
    'trade mark|scent trademark',
    'perfume|candle|national treasure'
  ),
  f(
    "Slinky's inventor was trying to make springs to steady instruments on ____.",
    'ships',
    'ship|boats|navy ships|battleships',
    'elephants|ice cream trucks|church organs'
  ),
  f(
    'Author Ian Fleming borrowed the name James Bond from an expert who wrote a book about ____.',
    'birds',
    'bird|ornithology',
    'gardening|stamps|mushrooms'
  ),
  f(
    'Before building airplanes, the Wright brothers ran a shop that sold and fixed ____.',
    'bicycles',
    'bikes|bicycle|bike',
    'clocks|sewing machines|kites'
  ),
  f(
    'Galing sa Spanish ang salitang "kubeta". Sa kanila, ____ ang ibig sabihin ng "cubeta".',
    'timba',
    'balde|bucket|pail|mga timba|mga balde',
    'trono|bintana|bahay ng lamok',
    'only tl'
  ),
  f(
    'Galing sa Spanish na "siempre" ang "siyempre". Pero sa Spanish, ____ ang ibig sabihin nito.',
    'lagi',
    'palagi|always|parati|laging|palaging|lagi na lang|palagi na lang',
    'bukas|bahala na|busog',
    'only tl'
  ),
  f(
    'Galing ang "palengke" sa Spanish na "palenque". ____ ang isang ibig sabihin nito noon.',
    'bakod',
    'fence|fences|mga bakod|bakod na kahoy|kahoy na bakod|palisade|wooden fence',
    'tawad|maingay|sariwang isda',
    'only tl'
  ),
  f(
    'Hindi purong Tagalog ang "ate" at "kuya". Galing ang dalawang \'yan sa wikang ____.',
    'Chinese',
    'hokkien|intsik|tsino|chinese hokkien|hokkien chinese|fookien|fukien|instik',
    'Spanish|Japanese|Arabic',
    'only tl'
  ),
  f(
    'Galing sa Latin ang "lababo". Ang ibig sabihin ng "lavabo" sa Latin: "____ ako."',
    'maghuhugas',
    'hugas|maghugas|naghuhugas|maghuhugas ng kamay|maghugas ng kamay|wash|i will wash',
    'matutulog|nagugutom|madulas',
    'only tl'
  ),
  f(
    'May malalim na Tagalog na salita para sa subject na ____: "sipnayan".',
    'math',
    'mathematics|maths|matematika|matimatika|mathematika|matematiks',
    'recess|music|P.E.',
    'only tl'
  ),
  f(
    'May nag-imbento ng Tagalog na salita para sa ____: "hatinig", galing sa "hatid" at "tinig".',
    'telepono',
    'telephone|phone|cellphone|cell phone|mga telepono|telefono|selpon',
    'videoke|tilaok ng manok|tsismosa',
    'only tl'
  ),
  f(
    '\'Wag magtaka kung may lumilipad na langgam sa Cebu. Sa Bisaya, ____ ang "langgam".',
    'ibon',
    'bird|birds|mga ibon',
    'eroplano|saranggola|paniki',
    'only tl'
  ),
  f(
    'Sa Bisaya, hindi lang hayop sa gubat ang "usa". ____ din ang ibig sabihin nito.',
    'isa',
    'one|1|number one|numero uno|uno|number 1',
    'Amerika|inaantok|kapitbahay',
    'only tl'
  ),
  f(
    'Kapag may "aso" sa kusina ng Bisaya, hindi \'yon tumatahol. ____ ang ibig sabihin niyan.',
    'usok',
    'smoke|may usok|mausok|mga usok',
    'sunog na kanin|biyenan|kaldero',
    'only tl'
  ),
  f(
    'Sa Ilokano, "init" ang tawag sa ____.',
    'araw',
    'sun|the sun|ang araw|haring araw|sikat ng araw|sunshine',
    'sili|kape|galit na nanay',
    'only tl'
  ),
  f(
    'Bugtong: "Nagbibigay na, sinasakal pa." Ang sagot: ____.',
    'bote',
    'bottle|mga bote|bottles|botelya|bote ng tubig|bote ng softdrinks',
    'ninong tuwing Pasko|kurbata|ATM',
    'only tl; PG'
  ),
  f(
    'Bugtong: "Kung kailan mo pinatay, saka pa humaba ang buhay." Ang sagot: ____.',
    'kandila',
    'candle|candles|mga kandila|kandela',
    'zombie|ipis|teleserye',
    'only tl'
  ),
  f(
    'Before Chickenjoy, Jollibee started in 1975 as a shop selling ____.',
    'ice cream',
    'icecream|ice cream cones|sorbetes|an ice cream parlor',
    'school shoes|umbrellas|live chicks',
    'PH'
  ),
  f(
    "Before Mars Ravelo's superheroine was called Darna, an earlier version of her was named ____.",
    'Varga',
    'vargas|barga',
    'Lastika|Super Inday|Agimata',
    'PH'
  ),
  f(
    'In 2012, "Eat Bulaga!" got its own version in another country: ____.',
    'Indonesia',
    'indonesian|jakarta',
    'Mexico|Japan|Italy',
    'PH'
  ),
  f(
    'Richard Kissling made the Rizal Monument in Luneta, but in the design contest he only came in ____.',
    'second',
    'second place|2nd|2nd place|runner up|silver',
    'last|ninth|late',
    'PH'
  ),
  f(
    'While he was exiled in Dapitan in 1892, José Rizal won the ____.',
    'lottery',
    'lotto|a lottery|the lottery|manila lottery|sweepstakes|jackpot',
    'town singing contest|cockfight|arm wrestling title',
    'PH; PG'
  ),
  f(
    'Draco rizali, an animal named after José Rizal, is a kind of flying ____.',
    'lizard',
    'lizards|reptile|dragon|flying dragon|flying lizard',
    'squirrel|cockroach|fish',
    'PH'
  ),
  f(
    "In the 1990s, the PBA's Purefoods team was once called the Corned Beef ____.",
    'Cowboys',
    'cowboy|cow boys',
    'Crushers|Can Openers|Carabaos',
    'PH'
  ),
  f('If you count every plant in the song "Bahay Kubo," you get ____.', '18', 'eighteen|18 plants', '9|12|31', 'PH'),
  f(
    "The two-peso coin first made in 1983, with a coconut tree on it, wasn't round. It had ____ sides.",
    '10',
    'ten',
    '6|7|13',
    'PH'
  ),
  f(
    'Oops! Some 50-sentimo coins from 1983 misspelled the scientific name of the ____.',
    'Philippine eagle',
    'eagle|eagles|monkey eating eagle|haribon|agila',
    'carabao|tamaraw|milkfish',
    'PH'
  ),
  f(
    'Before "Batibot," Filipino kids in 1983 watched the Philippine version of ____.',
    'Sesame Street',
    'sesame|sesame st',
    'The Muppet Show|Barney|Doraemon',
    'PH'
  ),
  f(
    'Traffic on Session Road, explained: in the early 1900s, Baguio was planned for only about ____ people.',
    '25,000',
    '25000|25k|25 thousand|twenty five thousand|twenty-five thousand',
    '500|3,000|1 million',
    'PH'
  ),
  f(
    "Manila's Luneta gets its name from an old fort shaped like a ____.",
    'half moon',
    'moon|crescent|crescent moon|little moon|small moon|half-moon|lunette',
    'star|turtle|slipper',
    'PH'
  ),
  f(
    'The moat that once protected Intramuros from invaders was later turned into a ____.',
    'golf course',
    'golf club|golf|golf range|golfcourse|golf field',
    'fish pond|bus terminal|flea market',
    'PH'
  ),
  f(
    "Before it was called EDSA, Metro Manila's most famous road was Highway ____.",
    '54',
    'fifty four|fifty-four|54th',
    '1|88|101',
    'PH'
  ),
  f(
    'The Taal volcano in the Philippines became famous for a tiny island in a lake on an island in a lake on ____.',
    'an island',
    'island|a bigger island|another island|luzon|a big island',
    'a boat|a mountain|a giant turtle'
  ),
  f(
    "The Philippine tarsier can scream, but its voice is so high that people can't ____ it.",
    'hear',
    'hear it',
    'stand|record|forgive'
  ),
  f(
    'The binturong, a furry animal found in Palawan, Philippines, smells like ____.',
    'popcorn',
    'buttered popcorn|butter popcorn|pop corn|movie popcorn',
    'old socks|bananas|fried fish'
  ),
  f(
    'In the Philippines, one very expensive coffee is made with beans picked out of the ____ of the civet, a catlike animal.',
    'poop',
    'poo|droppings|dung|feces|waste|poops',
    'nests|pockets|whiskers'
  ),
  f(
    'A fisherman in Palawan, Philippines, kept a giant 75-pound pearl for about 10 years under his ____.',
    'bed',
    'beds|mattress|wooden bed',
    'hat|boat|rice cooker'
  ),
  f(
    'Every May, homes in Lucban, Philippines, are decorated with colorful leaf shapes made of ____.',
    'rice',
    'rice wafers|rice paste|kiping|rice flour|rice dough|ground rice|wafers',
    'soap|candle wax|old jeans'
  ),
  f(
    'Every June 24, the stars of a parade in Balayan, Philippines, wear costumes. The stars are ____.',
    'roast pigs',
    'roasted pigs|pigs|lechon|roast pig|pig|roasted pig|lechons',
    'street dogs|giant squid|grandmas on skates'
  ),
  f(
    'Every June 24, people in the village of Bibiclat, Philippines, honor Saint John by smearing themselves with ____.',
    'mud',
    'muds|mud and leaves|wet mud|dirt|mud and banana leaves',
    'glitter|honey|toothpaste'
  ),
  f(
    'At a festival in Pulilan, Philippines, water buffaloes stop in front of the church and ____.',
    'kneel',
    'kneel down|bow|bow down|go down on their knees|genuflect',
    'sneeze|dance|trade hats'
  ),
  f(
    'The dark Filipino pork stew dinuguan has a funny English nickname: "____ meat."',
    'chocolate',
    'choco|chocolates|choc',
    'midnight|dragon|shadow'
  ),
  f(
    "In the Philippines, grilled pig's ears on a stick were named after a 1980s gadget: the ____.",
    'Walkman',
    'walkmans|sony walkman|walk man',
    'Game Boy|pager|camcorder'
  ),
  f(
    'The antibiotic erythromycin was discovered in a sample of ____ from the Philippines.',
    'soil',
    'dirt|earth|ground|soils|garden soil',
    'fish sauce|coconut milk|bat hair'
  ),
  f(
    'Hundreds of years ago, Filipino sailors taught people in Mexico to make a drink from the sap of the ____.',
    'coconut tree',
    'coconut|coconut palm|coconuts|coconut trees|palm tree|palm|coco tree',
    'cactus|rubber tree|banana plant'
  ),
  f(
    'One of the most popular kinds of mango in Mexico is named after a faraway city: ____.',
    'Manila',
    'manila philippines|manilla|maynila',
    'Tokyo|Paris|Cairo'
  ),
  f(
    'Spain\'s famous silk "Manila shawls" were first made not in Manila but in ____.',
    'China',
    'canton|guangzhou|south china',
    'Portugal|a prison|Peru'
  ),
  f(
    'Manila envelopes were first made from abaca, a Philippine plant that is a close relative of the ____.',
    'banana',
    'bananas|banana plant|banana tree',
    'pineapple|onion|sunflower'
  ),
  f(
    'The Philippine eagle used to be known by a scarier name: the ____-eating eagle.',
    'monkey',
    'monkeys|ape',
    'snake|child|ghost',
    'PG'
  ),
  f(
    'At the 1988 Olympics, a Filipina won gold in a sport that was only there as a demonstration: ____.',
    'bowling',
    'ten pin bowling|tenpin bowling|ten-pin bowling|bowl',
    'darts|jump rope|roller skating'
  ),
  f(
    'The giant Christmas lanterns of San Fernando, Philippines, flash to music with the help of a barrel, tape and ____.',
    'hairpins',
    'hair pins|hairpin|hair pin|bobby pins|bobby pin|hair clips',
    'forks|fishing rods|chopsticks'
  ),
  f(
    'The small Philippine island of Camiguin has more ____ than towns.',
    'volcanoes',
    'volcano|volcanos',
    'airports|elephants|shopping malls'
  ),
  f(
    'In 2010, scientists announced a new giant lizard from the Philippines, as long as a man is tall. It mostly eats ____.',
    'fruit',
    'fruits|fresh fruit|pandan fruit',
    'pigs|eggs|other lizards'
  ),
  f(
    'A famous little coffee shop in Batanes, Philippines, trusts its customers so much that it has no ____.',
    'cashier',
    'cashiers|staff|workers|employees|seller|shopkeeper|barista|waiters|waiter|clerk|people working',
    'roof|prices|coffee'
  ),
  f(
    'A beach on Great Santa Cruz Island in the Philippines is pink because of tiny bits of red ____.',
    'coral',
    'corals|crushed coral|organ pipe coral|coral pieces',
    'brick|crab|candy'
  ),
  f(
    'When Mount Pinatubo in the Philippines erupted in 1991, it made the whole Earth a little ____ for a while.',
    'cooler',
    'colder|cool|cold|chillier|less hot',
    'louder|rounder|slower'
  ),
  f(
    'Until 1962, the Philippines celebrated its Independence Day on the same date as ____.',
    'the United States',
    'united states|usa|america|us|the us|the usa|united states of america|american independence day',
    'France|Mexico|Christmas'
  ),
];
