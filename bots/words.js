// Canned lines for the bots that write without Claude. {x} is somebody or something mentioned in the prompt.
const { norm } = require('../games/lib');
const lines = s => s.trim().split('\n');
// The first kind whose pattern fits the prompt is used most of the time. Every line should work for most prompts of its kind.
const COMEBACK = [
  {
    when: /\b(name|title|called|autobiography|slogan|label|theme|rap name)\b/i,
    lines: lines(`
Regret, Volume Two
Oops! All Elbows
Mildly Damp
Big Gravy
The Moist Experience
Sorry About the Smell
Kevin's Mistake
Now With Fewer Raccoons
Technically Legal
Gary
Lil' Casserole
We Tried Nothing and We're All Out of Ideas
Too Many Knees
Some Assembly Required
The Damp Handshake
Ask Your Doctor First
Ninety Percent Glue
Definitely Not a Raccoon in a Coat
Lukewarm and Loving It
Batteries Not Included
My Houseplants Were Like This
As Seen in Court
The Return of the Lasagna
Please Stop Calling`),
  },
  {
    when: /\b(say|says|yell|shout|hear|mutters?|advice|message|excuse|whisper|complain|talk|review|think|sound|commandment|law|politely)\b/i,
    lines: lines(`
"Is it supposed to be ticking?"
"Good news: it's only MOSTLY on fire."
"Hold my soup."
"I saw this once in a video."
"Whoever smelt it is legally responsible."
"Don't look behind you. Or in front of you."
"My lawyer is a horse, but a good one."
"I'm not wearing pants, and neither is the captain."
"That's not my toe."
"One star. Would not be born again."
"We've decided to let the ducks handle it."
"Which one of you is made of ham?"
"I learned everything I know from a cereal box."
"Has anyone seen my other tooth?"
"It was like that when I got here."
"Bold of you to assume I can read."
"This is my emotional support meatball."
"Never trust a man with two left socks."
"Hang on, I need to ask my mom."
"The smell is a feature."
"Everyone stay calm. I have a kazoo."
"Thou shalt not reply all."
"Sorry I'm late, I didn't want to come."
"You may now kiss the goat."`),
  },
  {
    when: /\b(what .* (does|do|doing|did|dreams?|would)|reason|talent|arrested|superpower|sport|holiday|how to|spell|chore|embarrassed|haunts?|guilty)\b/i,
    lines: lines(`
Competitive napping
Impersonating a dentist
Yelling at pigeons until they apologize
Practicing an acceptance speech
Selling expired coupons to raccoons
Aggressive knitting
Turning soup into slightly colder soup
Smuggling cheese in both sleeves
Slow dancing with a mop
Making eye contact with a goose, and losing
Reheating fish in the office microwave
Clapping when the plane lands
Hiding from a very small debt collector
Arm wrestling toddlers, for money
Writing angry letters to the moon
Pretending to be on the phone for six hours
Licking all the good cookies so nobody takes them
Running a fight club for hamsters
Falling down the stairs, but with confidence
Crying in the garage, as is tradition
Teaching the neighbors' dog to file taxes
Tax reasons`),
  },
  {
    when: /./,
    lines: lines(`
A single wet sock
Forty identical photos of Kevin
A raccoon with a business card
Grandpa's other teeth
Soup, but loose
A live accordion player
Your own search history, laminated
A ham that knows your name
Somebody else's birthday cake, half eaten
One very confident goose
A coupon for one free kidney
Mayonnaise of unknown origin
Just a bucket. No questions.
A trophy that says "You Tried"
Warm shrimp
An IOU from a clown
Six feet of beard
The good scissors, ruined
A swarm of polite bees
Beans. So many beans.
Glitter. Forever.
A smaller, angrier version of itself
Used toothpicks
The mailman, in a wig`),
  },
];
// These lean on something in the prompt, which makes a canned line look less canned.
const ABOUT = lines(`
Whatever {x} left in the sink
Same as last year, but {x} brings a lawyer
Ask {x}. Actually, do NOT ask {x}.
Something {x} has already denied in court
It rhymes with {x} and it's sticky
{x}, but with way more elbows
Anything, as long as {x} never finds out
The reason {x} isn't allowed at the zoo`);

// Telephone sentences: easy to draw, easy to get wrong.
const WHO = lines(`
a nervous octopus
two angry grandmas
a very small dragon
a pirate
a penguin
the queen
a cow
a retired superhero
a snail
a ghost
a confused dinosaur
three frogs
a llama
a robot
a hungry shark
a chicken
bigfoot
a wizard
a giraffe
a baby
an alien
a squirrel
a vampire
a proud snowman`);
const DOES = lines(`
stuck in a toilet
stealing a pizza
getting a haircut
driving a school bus
marrying a cactus
afraid of a cupcake
winning a dance contest
hiding in the laundry
playing drums at a wedding
late for work
fighting a giant banana
teaching yoga to potatoes
eating spaghetti in the bathtub
robbing a bank
selling shoes to a worm
running from a balloon
crying over a broken guitar
riding a tiny bicycle
on a first date with a fish
baking a cake for the moon
lifting weights at the beach
asleep in a canoe`);

// Fills in for a fact nobody here has heard of, by kind of answer (see kindOf).
const FAKES = {
  number: lines('7\n13\n42\n212\n1,000\n88\n365\n19'),
  animal: lines('otter\nhedgehog\nllama\nwalrus\nferret\nduck\nbeaver\noctopus'),
  food: lines('gravy\nturnips\nblueberry pie\npickled eggs\noatmeal\nmustard\nraisins\nsausages'),
  other: lines('wooden spoons\nold umbrellas\nmustaches\nshoelaces\ntrombones\nteapots\nlightbulbs\ngarden gnomes'),
};
const ANIMALS =
  /\b(unicorn|badger|squirrel|cow|pig|goat|cuckoo|emu|kangaroo|rabbit|spider|donkey|horse|hamster|goose|dog|mule|penguin|bear|moose|dove|ladybug|cat|fish|octopus|duck|monkey|elephant|lion|tiger|whale|shark|bird|chicken|sheep|frog|snake|bee|ant|otter|beaver|owl|parrot|turtle|camel|wolf|fox|mouse|rat|crab|lobster|snail|hedgehog|llama|walrus|ferret|raccoon)s?\b/i;
const FOODS =
  /\b(kfc|chicken|pizza|spam|hot dog|bread|cheese|tomato|pancake|sandwich|cookie|cracker|soup|spaghetti|meatball|potato|pickle|gum|sauce|pie|donut|egg|ketchup|butter|chocolate|candy|cake|jelly|bacon|banana|honey|wine|beer|ice cream|carrot|onion|garlic|pasta|rice|coffee|tea|milk)(e?s)?\b/i;
const kindOf = s => (/^[\d,.]+/.test(s) ? 'number' : ANIMALS.test(s) ? 'animal' : FOODS.test(s) ? 'food' : 'other');

// Nobody hears the same line twice until a list runs out, whichever bot said it. One memory for each group of bots.
const said = new WeakMap();
function once(b, list, key = norm) {
  if (!said.has(b.board)) said.set(b.board, new Set());
  const used = said.get(b.board);
  let left = list.filter(x => !used.has(key(x)));
  if (!left.length) {
    for (const x of list) used.delete(key(x));
    left = list;
  }
  const x = b.pick(left);
  used.add(key(x));
  return x;
}
// Somebody or something in the prompt to joke about: a player, or how it ends ("... for a dentist").
function subject(b, prompt) {
  const chips = (b.board.v && b.board.v.chips) || [],
    player = chips
      .map(x => x.name)
      .find(n => n && new RegExp('(^|\\W)' + n.replace(/\W/g, '\\$&') + '($|\\W)').test(prompt)),
    known = /\b(Santa|Rudolph|Bigfoot|the Tooth Fairy|the elves|the snowman|your grandma|your cat)\b/.exec(prompt),
    end = /\b(?:for|at|from|of|in) ((?:an?|your) [\w' ]{3,24})$/.exec(prompt);
  return player || (known && known[1]) || (end && end[1]) || null;
}
function comeback(b, prompt, max) {
  const x = subject(b, prompt);
  if (x && b.chance(0.2)) {
    const t = once(b, ABOUT).replace(/\{x\}/g, x),
      s = t[0].toUpperCase() + t.slice(1);
    if (s.length <= max) return s;
  }
  const fits = COMEBACK.find(k => k.when.test(prompt));
  return once(b, (b.chance(0.9) ? fits : COMEBACK[COMEBACK.length - 1]).lines);
}
const sentence = b => once(b, WHO) + ' ' + once(b, DOES);
const canned = s => [...COMEBACK.flatMap(k => k.lines)].includes(s);
module.exports = { ABOUT, canned, comeback, FAKES, kindOf, once, sentence };
