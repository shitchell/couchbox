// What people answer to the questions in Odd One Out, so a bot can answer sensibly and notice answers that don't belong.
// The first line whose pattern fits the question counts, so special ones come before general ones. [least, most] for numbers.
const { norm } = require('../games/lib');
const NUMBERS = [
  [/slices of pizza/i, [3, 9]],
  [/cookies/i, [4, 20]],
  [/hours of sleep/i, [6, 9]],
  [/hours .*phone/i, [1, 12]],
  [/first crush/i, [7, 14]],
  [/too old/i, [12, 25]],
  [/minutes .*shower/i, [5, 20]],
  [/minutes late/i, [10, 30]],
  [/pairs of shoes/i, [3, 12]],
  [/pillows/i, [2, 5]],
  [/how old|what age/i, [8, 40]],
  [/minutes/i, [5, 30]],
  [/hours/i, [2, 10]],
  [/how (many|much|often|long)/i, [2, 12]],
];
const LISTS = [
  [/house was on fire/i, 'my phone|the photos|my dog|the cat|my wallet|the kids|my laptop'],
  [/desert island/i, 'a knife|a boat|sunscreen|matches|my dog|a fishing rod|lots of water|a good book'],
  [/gift for a grand/i, 'slippers|a photo album|a warm blanket|chocolates|a cardigan|a nice mug|flowers'],
  [/gift for a teen/i, 'money|headphones|a gift card|sneakers|a video game|a hoodie|a phone case'],
  [/find in a kitchen/i, 'a frying pan|spoons|a toaster|old bananas|a dish towel|knives|a junk drawer'],
  [/find in a garage/i, 'a ladder|old paint|a rake|a broken bike|spiders|boxes of junk|tools'],
  [/pizza topping/i, 'pepperoni|mushrooms|extra cheese|pineapple|olives|sausage|onions'],
  [/in a salad/i, 'tomatoes|croutons|cucumber|olives|cheese|avocado|onions|bacon bits'],
  [/terrible pet/i, 'a skunk|a crocodile|a moose|a hippo|a porcupine|a shark|a goose'],
  [/as a pet/i, 'a red panda|a penguin|an otter|a fox|a monkey|a baby elephant|a koala'],
  [/chore you hate/i, 'dishes|cleaning the toilet|ironing|folding laundry|taking out the trash|mopping'],
  [/chore .*mind/i, 'vacuuming|dishes|watering plants|folding laundry|sweeping|mowing the lawn'],
  [/to dinner/i, 'Tom Hanks|Dolly Parton|Gordon Ramsay|Beyoncé|Oprah|Keanu Reeves'],
  [/as president/i, 'Oprah|Tom Hanks|Dolly Parton|The Rock|Morgan Freeman|Keanu Reeves'],
  [/say to a dog/i, 'who’s a good boy?|sit!|drop it!|want to go for a walk?|no licking!|off the couch!'],
  [/say to a baby/i, 'peekaboo!|who’s so cute?|time for a nap|don’t eat that|goo goo ga ga|open wide!'],
  [/at christmas/i, 'open presents|sing carols|eat too much|decorate a tree|argue with family|bake cookies'],
  [/on a birthday/i, 'blow out candles|eat cake|open presents|sing off key|have a party|eat too much'],
  [/name for a cat/i, 'Whiskers|Mr. Mittens|Shadow|Biscuit|Captain Fluff|Pickles|Luna'],
  [/name for a boat/i, 'Sea Biscuit|The Salty Dog|The Leaky Cauldron|Knot Working|Captain Fluff|Sinky|Miss Behavin'],
  [/to the beach/i, 'sunscreen|a towel|a cooler|flip flops|an umbrella|snacks|a good book'],
  [/bring camping/i, 'a tent|bug spray|marshmallows|a flashlight|a sleeping bag|snacks|matches'],
  [/step on/i, 'a Lego|a snail|a tack|cat vomit|a wet sock|a plug|broken glass'],
  [/sit on/i, 'a cactus|a tack|wet paint|gum|a fork|someone’s lunch|a hot car seat'],
  [/every day/i, 'pizza|tacos|cheese|pasta|bread|ice cream|sushi'],
  [/hated as a kid/i, 'broccoli|brussels sprouts|liver|peas|mushrooms|meatloaf|spinach'],
  [/lottery/i, 'a house|a boat|a sports car|an island|a trip around the world|a new car'],
  [/surprise/i, 'a new TV|plane tickets|a fancy dinner|new tires|a couch|a new phone|shoes'],
  [/always sticky/i, 'honey|toddlers|movie theater floors|syrup|the kitchen table|glue|gum'],
  [/smells bad/i, 'gym socks|the trash|diapers|old cheese|fish|wet dog|my shoes'],
  [/terrible at/i, 'surgeon|air traffic controller|tightrope walker|accountant|singer|chef|dentist'],
  [/dreamed of/i, 'astronaut|firefighter|singer|vet|race car driver|ballerina|chef'],
  [/love to visit/i, 'Japan|Hawaii|Iceland|Paris|New Zealand|the Alps|Egypt'],
  [/hide from/i, 'my mom’s basement|Mexico|the woods|an attic|Iceland|a storage unit|a cave'],
  [/can.t sleep/i, 'watch videos|count sheep|stare at the ceiling|eat a snack|read|scroll on my phone'],
  [/bored/i, 'scroll on my phone|eat a snack|watch videos|bother the cat|take a nap|clean something'],
  [/in a purse/i, 'lipstick|old receipts|gum|keys|tissues|loose change|hand sanitizer'],
  [/couch cushion/i, 'loose change|popcorn|the remote|crumbs|a lost sock|a pen|old candy'],
  [/movie .*over and over/i, 'Shrek|The Princess Bride|Home Alone|Jurassic Park|Star Wars|Elf|Toy Story'],
  [/movie .*cry/i, 'Up|Titanic|The Lion King|Coco|Toy Story 3|Marley & Me|Bambi'],
  [/at a wedding/i, 'wear white|propose|get drunk|object|cry loudly|fall asleep|insult the cake'],
  [/at work/i, 'fall asleep|get drunk|microwave fish|reply all|cry loudly|steal lunches|take off your shoes'],
  [/childhood|smell/i, 'fresh bread|cut grass|crayons|cookies|rain|sunscreen|coffee|pine trees'],
  [/afraid of as a kid/i, 'the dark|clowns|the basement|spiders|thunder|monsters under the bed|the vacuum'],
  [/scary/i, 'a creaking door|the dark|the basement|shadows|footsteps|owls|clowns'],
  [/superpower/i, 'flying|reading minds|being invisible|super hearing|time travel|super speed|talking to animals'],
  [/wakes you up/i, 'my alarm|the dog barking|garbage trucks|snoring|a crying baby|birds|thunder'],
  [/sound|noise/i, 'loud chewing|snoring|car alarms|a dripping tap|squeaky shoes|nails on a chalkboard'],
  [/on toast/i, 'butter|jam|peanut butter|avocado|honey|cinnamon|eggs'],
  [/ice cream/i, 'sprinkles|hot fudge|whipped cream|nuts|honey|peanut butter|a cherry'],
  [/lie about/i, 'their age|their weight|being busy|reading the rules|their height|money|liking a gift'],
  [/brag about/i, 'their kids|their car|money|their job|how busy they are|their vacation|the gym'],
  [/forget/i, 'names|my keys|passwords|birthdays|why I came in here|the milk|my umbrella'],
  [/always lose/i, 'my keys|socks|the remote|pens|my phone|my umbrella|board games'],
  [/leave a party/i, 'I’m tired|the babysitter called|bad music|no more snacks|early meeting|a stomach ache'],
  [/missing work|late/i, 'a stomach ache|car trouble|a sick kid|food poisoning|a dentist appointment|a flood'],
  [/zoo/i, 'a giraffe|monkeys|a sleepy lion|penguins|goats|elephants|an overpriced hot dog'],
  [/farm/i, 'a tractor|cows|goats|chickens|hay|pigs|a scarecrow'],
  [/it.s cold/i, 'lemonade|beer|watermelon|pizza|ice cream|my side of the pillow|soda'],
  [/next day/i, 'pizza|chili|lasagna|soup|curry|leftover turkey|stew'],
  [/ghost/i, 'slam doors|hide my keys|get bored|watch TV with us|flicker the lights|scare the cat'],
  [/raccoon/i, 'eat the trash|open the fridge|wash its hands|scare the cat|steal cookies|make a nest'],
  [/steal from hotel/i, 'towels|tiny shampoos|robes|slippers|pens|pillows|coffee pods'],
  [/hotel/i, 'tiny shampoos|a Bible|towels|an iron|a mini fridge|a bad painting|slippers'],
  [/winter/i, 'snow days|hot chocolate|no bugs|Christmas|cozy sweaters|skiing|soup'],
  [/being a kid/i, 'no bills|summer vacation|snow days|nap time|recess|cartoons|Christmas'],
  [/whisper/i, 'a secret|I love you|don’t turn around|he’s right behind you|is she asleep?|surprise party plans'],
  [/yell/i, 'fire!|dinner’s ready!|look out!|goal!|get off my lawn!|surprise!|bingo!'],
  // Kinds of question, for ones that aren't listed above
  [/animal|pet/i, 'a dog|a goat|an owl|a hamster|a horse|a parrot|a hedgehog'],
  [/food|eat|snack|breakfast|dinner|lunch|dessert|topping|cook/i, 'pizza|tacos|pancakes|soup|cheese|grapes|a sandwich'],
  [/drink/i, 'coffee|orange juice|water|lemonade|root beer|tea|hot chocolate'],
  [/job|career/i, 'teacher|plumber|dentist|chef|pilot|mail carrier|clown'],
  [/movie|show|film/i, 'Shrek|Star Wars|Frozen|Jaws|Home Alone|The Lion King|Grease'],
  [/song|music|band|singer/i, 'Bohemian Rhapsody|Dancing Queen|Dolly Parton|the Beatles|Baby Shark|Queen'],
  [/where|place|city|country|vacation/i, 'the beach|Paris|the mall|Canada|my backyard|Florida|the mountains'],
  [/famous|celebrity|who/i, 'Tom Hanks|Oprah|Santa|my mom|Dolly Parton|Batman|Taylor Swift'],
  [/color/i, 'blue|green|purple|orange|yellow|red|brown'],
  [/gift|present|buy/i, 'socks|a candle|chocolate|a gift card|a puzzle|a nice pen|flowers'],
  [/wear|clothes/i, 'a hat|sweatpants|a bathrobe|flip flops|a tie|wool socks|a raincoat'],
  [/say|hear/i, 'I’m fine|just kidding|oops|you too!|are we there yet?|excuse me|good morning'],
  [/name something|thing|find|bring|carry/i, 'keys|a spoon|old socks|a towel|a flashlight|some string|a pen'],
  [/do|does/i, 'take a nap|call my mom|eat a snack|go for a walk|nothing at all|clean something'],
  [/./, 'my phone|my family|pizza|socks|Mondays|the dog|coffee'],
].map(([re, s]) => [re, s.split('|')]);

const find = (table, question) => (table.find(([re]) => re.test(question)) || [])[1];
const range = question => find(NUMBERS, question);
const list = question => find(LISTS, question);
function answer(b, question) {
  const r = range(question);
  return r ? String(r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1))) : b.pick(list(question));
}
const words = s =>
  norm(s)
    .split(' ')
    .filter(w => w.length > 2 && !/^(the|and|you|for|with|some|that)$/.test(w))
    .map(w => w.replace(/s$/, ''));
// How well an answer suits a question: 1 it's just what people say, 0 it's something else, or in between.
function fit(text, question) {
  const r = range(question),
    n = parseFloat(String(text).replace(/,/g, ''));
  if (r) {
    if (Number.isNaN(n)) return 0;
    return n >= r[0] && n <= r[1]
      ? 1
      : Math.max(0, 0.7 - Math.abs(Math.log((n + 1) / (n < r[0] ? r[0] + 1 : r[1] + 1))));
  }
  if (!Number.isNaN(n) && /^\W*\d+\W*$/.test(text)) return 0;
  const known = list(question).map(words),
    mine = words(text);
  if (known.some(k => k.join(' ') === mine.join(' '))) return 1;
  return known.some(k => k.some(w => mine.includes(w))) ? 0.7 : 0.3;
}
module.exports = { answer, fit };
