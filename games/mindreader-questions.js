const { lines } = require('./pools');
// category | question | two to four options [label]. {P} is the person it's about. Options should all be believable, none unkind, and no two
// true at once. How to write good ones: docs/PACKS.md
module.exports = lines(
  'mindreader',
  `Fun & Free Time|A great night out, but {P} only gets one plan|Dinner somewhere nice|Singing along at a live show|Game night at a friend's|Canceled, and back in pajamas
Fun & Free Time|{P}'s go-to karaoke style|A power ballad|A classic rock anthem|A rap nobody expected|Refusing to sing
Fun & Free Time|The movie type {P} would choose tonight|Comedy|Action|Something scary|A good cry
Fun & Free Time|A whole day alone. Where is {P} by 3 p.m.?|Still in bed, blissfully asleep|Scrubbing things that were already clean|Deep in a project, lunch forgotten|On episode seven, not moving
Fun & Free Time|Everyone yells "Surprise!" {P}'s first words|"Aww, you guys..."|"I knew it!"|"I'll get you for this"|"Is that cake?"
Fun & Free Time|{P}'s ideal seat at the movies|Dead center|Back row|On the aisle|At home on the couch
Fun & Free Time|The game show host asks {P} an easy one. {P}|Nails it and takes a bow|Goes totally blank|Argues that the question is wrong
Fun & Free Time|Game night, one box gets opened. {P} reaches for|Trivia|Cards or board games|Video games|Anything with cheating
Fun & Free Time|The power's been out since six. It's nine. {P} is|Telling ghost stories by candle|Fast asleep, delighted|Out on the street, swapping news
Fun & Free Time|{P}'s weekend morning|Up early and moving|Slow breakfast|Asleep until noon|Straight to a screen
Fun & Free Time|How long {P} lasts on a wedding's dance floor|First on, last off|Two songs, then back to the food|One slow dance, teary-eyed|Never gets on, guards the bags
Fun & Free Time|{P} has to get moving today, and picks|A walk outside|The gym|Dancing around the house|Carrying all the groceries in one trip
Fun & Free Time|Rain all afternoon. {P} would rather be deep in|Puzzles spread out on the floor|A movie marathon under a blanket|Baking something with flour everywhere|Napping through the whole thing
Fun & Free Time|At 3 a.m. at a sleepover, {P} is|Telling one more scary story|Out cold, snacks still in hand|Raiding the kitchen|Wishing for their own bed
Fun & Free Time|{P}'s go-to plan for game night|Charades, with lots of arm waving|A quiet puzzle on the table|Hide and seek, obviously|Telling jokes until someone cracks
Fun & Free Time|{P} is on a bike. How fast are we talking?|Race pace, up the hill|A lazy glide, waving at dogs|Walking it, asking for snacks
Fun & Free Time|{P}'s pick for a playground game|Tag|Four square|Monkey bar contest|Sitting on the bench, judging everyone
Fun & Free Time|{P}'s sidewalk chalk creation|A giant rainbow|A hopscotch course|A hidden treasure map|One big happy scribble
Fun & Free Time|At the library, {P} heads straight for|The comic books|The picture books|The fish tank|The beanbag chairs
Fun & Free Time|{P}'s favorite thing to do at the park|Swinging as high as possible|Feeding the ducks|Climbing the tallest thing|Reading under a tree
Fun & Free Time|The magician finishes the trick. {P} is|Loudly explaining how it's done|Silently replaying it, frowning|Fully convinced it's real magic|Already raising a hand to go next
Fun & Free Time|{P}'s favorite afternoon activity|Video games|Drawing or coloring|Building towers out of blocks|Riding bikes up and down the street
Fun & Free Time|{P} on roller skates, in one picture|Married to the wall|Gliding backward, showing off|Wobbling bravely out in the middle|Rink-side with fries, no skates on
Fun & Free Time|{P} usually leaves the arcade with|One big prize, saved up for|Empty pockets and one high score|Nothing. They just watched|Tickets stuffed in every pocket
Fun & Free Time|{P} packed the picnic. You open the basket and find|Neat sandwiches and cloth napkins|Three bags of chips|Mostly ants
Fun & Free Time|At the pool, how wet does {P} actually get?|Bone dry: there's a book|Feet in, maybe|Soaked, but hair still perfect|Pruney from head to toe
Fun & Free Time|{P}'s dance move at a family party|The robot|The worm|A very serious spin|Standing still and nodding along
Fun & Free Time|Ready or not! Ten minutes later, {P} is|Still folded inside the laundry basket|On the sofa: they quit and got a snack|Found, thanks to their own giggling
Fun & Free Time|{P}'s official crew title on a treasure hunt|Captain Map, never wrong|Chief Digger, muddy to the ears|Minister of Snacks|Treasurer, already spending it
Fun & Free Time|{P} gets one job in the pillow fort|Architect|Guard, demanding a password|Official napper|Snack smuggler
Fun & Free Time|The one jigsaw habit {P} would defend|Edges first, always|Sorting every piece by color|Trying random pieces until one fits|Hiding one, to place it at the very end
Fun & Free Time|{P} has clearly lost the board game. Their first words|"Good game! Again sometime?"|"...No comment."|"Rematch. Now."|"Show me that rule."
Fun & Free Time|{P} in the school play would be|The star|Backstage, running it all|A very committed tree|Waving at the audience
Fun & Free Time|The detective is about to name the culprit. {P}|Said it an hour ago, and won't let it go|Gasps. No idea!|Already read the last page
Fun & Free Time|{P}'s sandcastle ends up|Huge, with a moat and a flag|Tiny, but perfect|Turned into a mermaid halfway|Stomped flat, by {P}, cackling
Fun & Free Time|The first thing {P} does at the playground|Swings|The tallest slide|Monkey bars|Claims the best bench
Fun & Free Time|{P}'s kite, on a windy day|Way up high|In a tree|Tangled in another kite|Now flying {P}
Fun & Free Time|How {P} watches a scary part of a movie|Eyes wide open|Through their fingers|Behind a pillow|Suddenly needs a snack
Fun & Free Time|Hand {P} a big box of art supplies and you get|A lovely little painting|A glitter disaster|The same doodle as always|Markers lined up by color, never used
Fun & Free Time|The carnival game {P} can't walk past|Ring toss|Balloon darts|The strength hammer|Guessing the jelly beans
Fun & Free Time|When a board game starts, {P} is the one who|Reads every rule out loud|Grabs their favorite piece|Makes up house rules|Asks if there are snacks
Fun & Free Time|Halfway through a boring movie, {P} is|Watching politely to the bitter end|Softly snoring|Roasting every scene|Calling a vote to switch
Fun & Free Time|{P}'s verdict when one puzzle piece is missing|"Nobody sleeps till it's found"|"The box factory did this"|"Finished enough!"|"Fine, I hid it"
Fun & Free Time|The game {P} would most likely win at|Charades|Chess or checkers|Mini golf|Hide and seek
Fun & Free Time|The credits start to roll. {P}'s first words|"Wait, there's a bonus scene!"|"Bathroom. Now."|"Okay, but that ending!"|"Is it over?"
Fun & Free Time|{P}'s charades turn usually ends with|An Oscar-worthy death scene|The same tiny gesture, over and over|Nothing, too busy giggling|Accidentally saying the answer
Fun & Free Time|The app {P} opens when there's a spare minute|A game|Photos|Facebook/Insta|The weather, again
Fun & Free Time|Given an empty Saturday and a cardboard box, {P} would|Build a fort|Make a spaceship|Recycle it neatly|Give it to the cat
Fun & Free Time|{P} lets go of the bowling ball. Where does it end up?|Strike, and a very cool walk back|Gutter, at great speed|Still rolling. It may arrive by Tuesday
Fun & Free Time|In a video game, {P} spends the most time|Beating the levels|Designing their character|Wandering off exploring|Asking which button jumps
Fun & Free Time|Family movie night: {P}'s most important job|Picking the movie|Making the popcorn|Claiming the best blanket|Explaining the whole plot
Fun & Free Time|The song {P} can't resist comes on in a store. {P}|Gives a full concert in aisle three|Stays poker-faced, dancing inside
Fun & Free Time|The music is on, but the dance floor is empty. {P}|Goes first, alone, no shame|Drags three people along|Waits for exactly one brave person|Dances sitting down
Travel|{P}'s perfect vacation|Lying on a beach|Exploring a big city|A cabin in the mountains|A road trip with no plan
Travel|Hour six of a long flight. {P} is|Asleep since takeoff|On the third movie|Deep in a book|Watching the wing, just in case
Travel|{P}'s suitcase gets packed|Weeks ahead, with a checklist|The night before|One frantic hour before leaving|By someone else, thankfully
Travel|The coaster queue has reached the gate. {P} is|Claiming the front seat|Chickening out, right there|Waving from below with everyone's bags
Travel|{P} is lost. What comes out of their mouth?|"Let me check the map"|"Let's just ask someone"|"No, no, this is right"|"Ooh, what's down here?"
Travel|{P}'s role in planning a group trip|Keeper of the sacred spreadsheet|Vetoes things, suggests nothing|Finds out the day before
Travel|{P}'s first move in a new city|Find food|See the famous stuff|Wander with no plan|Nap at the hotel
Travel|{P}'s favorite way to travel|By plane|By car|By train|By couch
Travel|The gift shop is closing and {P} has coins for one thing|A fridge magnet|A T-shirt two sizes off|Something sweet for the ride home
Travel|The place {P} would visit tomorrow for free|Europe|Asia|Somewhere tropical|Somewhere cold and wild
Travel|{P} on a hike is|Way out in front|Taking photos of everything|Asking how much farther|Waiting in the car
Travel|{P}'s airport style|Three hours early, very smug|Strolling in right on time|Sprinting to the gate|"Wait, which terminal?"
Travel|The first thing {P} does in a hotel room|Tries every switch and button|Unpacks neatly into the drawers|Belly-flops onto the bed|Calls home to give a tour
Travel|{P}'s favorite seat on an airplane|By the window, always|On the aisle, for the stretching|Wherever the snack cart stops|The cheapest one
Travel|The city {P} most wants to visit|Paris|Tokyo|New York|Sydney
Travel|{P} gets one whole afternoon at the beach. It goes to|One enormous hole|One fat book in the shade|Swimming out till they're a dot|A sandcastle with a real moat
Travel|{P}'s long train ride is mostly|Gazing out the window|Napping against the glass|Making a friend across the aisle|Working through the snack bag
Travel|{P}'s camping setup|Tent pitched in ten minutes|Tent pitched upside down|A hammock strung between two trees|Sleeping in the car after all
Travel|An hour into a boat ride, {P} is|At the front, arms out like a movie|At the rail, a little green|Below, napping|Beside the captain, asking questions
Travel|{P}'s favorite view on a trip|Mountain peaks|Ocean waves|A city lit up at night|A field full of wildflowers
Travel|The road trip sing-along starts. {P}'s job is|Lead singer, eyes closed|Chorus only|DJ, guarding the aux cord|Snoring
Travel|Abroad, and the menu is a mystery. {P}'s plan|Point at a picture and hope|Order the strangest name, for science|Find something that tastes like home
Travel|What {P} would want stranded on a desert island|A good book|A hammock|Enough snacks for a year|A very large umbrella
Travel|A whole day of snow. By noon, how much of {P} is still outside?|All of them, racing downhill|A nose, peeking from a scarf|Nothing. They're by the fire with cocoa
Travel|{P}'s wake-up time on vacation|At sunrise, ready to go|Eight, after one more snooze|Noon, with no regrets|Right when the breakfast buffet opens
Travel|On a pirate ship, {P} would be|The captain|The lookout|The cook|The parrot
Travel|{P}'s seat in the car|Up front with the map|By a window|Way in the back|Wherever the snacks are
Travel|Stuck on a desert island, {P} would first|Build a shelter|Look for food|Write HELP in the sand|Make friends with a coconut
Travel|The wild place {P} would explore|A deep jungle|The bottom of the sea|A snowy mountaintop|The hotel pool
Travel|Out in space, what would {P} miss MOST?|Fresh air|Real food|Their own bed|People to tell about it
Travel|The strangest ride {P} would say yes to|A hot air balloon|A camel|A submarine|A shopping cart downhill
Travel|Camping trip! {P} can have only one job|Putting up the tent|Keeping the fire going|Telling ghost stories|Complaining about bugs
Travel|In a giant museum, {P} is|Still in room one, reading every sign|Power-walking straight to the dinosaurs|In the gift shop|On a bench, guarding the coats
Travel|The room {P} would pick in a real castle|The top of the tower|The library|The kitchen|The secret passage
Travel|{P}'s postcard home would say|Wish you were here|A very long story|Just a drawing|It arrives after {P} does
Travel|{P} coming home from a trip|Unpacks right away|Suitcase sits there for a week|Straight to their own bed|Already planning the next one
Travel|The wild animal {P} would most want to see up close|An elephant|A whale|A penguin|None, the photo is close enough
Travel|The hotel pool has a waterslide. {P} is|Down it before the bags are unpacked|Dipping a toe to check the water|Lounging with a cold drink|Still looking for the elevator
Travel|The thing {P} is most likely to forget on a trip|Toothbrush|Phone charger|Pajamas|Nothing, there's a checklist
Travel|A giant ball of yarn is 20 miles off the road. {P} says|We have to see it|Only if there's ice cream|Keep driving|Zzz
Travel|On vacation, {P} takes pictures mostly of|The scenery|The people|The food|Their own thumb
Travel|Three hours to kill at the airport. {P}'s base camp is|The perfume counter|Three seats, lying flat|The floor by the only socket|The gate, since minute one
Travel|{P}'s dream vehicle for a long journey|A camper van|A sailboat|A hot air balloon|A private jet with a slide
Travel|The plane hits a big bump. The first sound from {P}|A snore|A tiny scream|"Wheee!"|"My coffee!"
Travel|It's 1 a.m. before a big trip. {P} is|In bed, too excited to sleep|Only now starting to pack|Snoring peacefully
Travel|Camping weekend. The moment {P} is really there for is|The campfire|Looking at the stars|Sleeping in a tent|Driving home to a real bed
Travel|The tour guide asks, "Any questions?" {P}|Has about twelve|Only wants to know where lunch is|Smiles and stays politely quiet|Wandered off ten minutes ago
Travel|On a cruise, you'd find {P}|At the pool|At the buffet|Spotting dolphins|Lost, looking for the ship
Travel|{P} wins a free trip but must pick right now|Somewhere with palm trees|A castle tour|A giant water park|Wherever the food is best
Travel|The trip starts at 5 a.m. At 4:55, {P} is|In the car, seat belt on|Still in the shower|Looking for one shoe|Packing sandwiches for everybody
What If?|If {P} won a million dollars, the first thing to happen would be|Paying off the bills|Booking a huge trip|Buying a house|Telling absolutely nobody
What If?|{P}'s dream superpower|Flying|Being invisible|Reading minds|Stopping time
What If?|In a zombie apocalypse, {P} would be|The leader with the plan|The keeper of the snacks|The first one bitten|Hiding until it's all over
What If?|What {P} would save from a fire first (everyone's safe!)|Phone|Photos|Favorite clothes|Something totally useless
What If?|{P} wakes up as an animal for a day, and hopes it's|A house cat|An eagle|A dolphin|A bear, for the hibernating
What If?|The job {P} would secretly love|Chef|Detective|Rock star|Park ranger
What If?|The time machine is ready. {P} is going|To the distant past|To the far future|Back to childhood|Nowhere, that sounds risky
What If?|A trophy arrives for {P}. The plaque says|Best cook|Best storyteller|Best napper|Best advice
What If?|In a heist movie, {P} would be|The mastermind|The getaway driver|The hacker|The one who trips the alarm
What If?|The thing {P} would rather do than public speaking|Hold a snake|Jump out of a plane|Do everyone's taxes|Nothing, {P} loves a microphone
What If?|{P} sees a big red button marked DO NOT PRESS|Pressed already|Walks away|Dares someone else|Reads the manual
What If?|The skill {P} would instantly learn|A new language|Playing an instrument|Cooking like a pro|Fixing anything
What If?|{P} is invisible for a day. The main mission|Raid every fridge|Spook everybody silly|Best seat at a sold-out show|Finally, total peace and quiet
What If?|The school bus takes off and flies! {P} yells|"Higher! Higher!"|"Let me drive!"|"I want to go home!"|"Is there a snack cart?"
What If?|{P} gets exactly one wish. The magic lamp hears|"Unlimited pancakes!"|"A pet dragon!"|"World peace, please"|"Three more wishes!"
What If?|{P} is ant-sized for a day. Where do we find them?|Feasting on crumbs under the table|Riding a beetle|Furnishing a tiny house|Yelling "Help!" in a tiny voice
What If?|The house is floating away! The one thing {P} grabs|The family photos|The rice cooker|The curtain, to wave at the neighbors
What If?|There's a unicorn in the backyard. {P}'s only thought|"I'm riding that"|"It looks hungry. Carrot?"|"Nobody will believe this. Camera!"|"Act normal"
What If?|{P} gets to relive one summer day, and picks|A lazy one, in bed till noon|A big adventure somewhere new|A feast with the whole family|One full of friends, out till dark
What If?|If {P} could bring one thing into a movie theater|A giant bucket of popcorn|Their own cozy blanket|A cat to sit on the lap|A tiny flashlight for the credits
What If?|{P} finds a dragon egg. Where is it a week later?|Hatched, named and asleep on the bed|At a lab, with {P}'s careful notes|Still a secret, in the bathtub|In a gigantic omelet
What If?|If {P} ruled a tiny country, the first law would be|Naps for all|Dessert before dinner|Everybody must be kind|A holiday named after {P}
What If?|In a fairy tale, {P} would be|The hero|The wise wizard|The talking animal|The troll who wants a nap
What If?|If {P} had a robot, it would mostly|Clean up|Cook|Play games with {P}|Look for {P}'s lost things
What If?|If {P} could swap places with someone for a day|A movie star|An astronaut|A king or queen|The family pet
What If?|As a superhero, {P}'s one true power would be|Melting grumpy people with kindness|Lifting a whole bus|Looking amazing in a cape|Arriving late and still saving the day
What If?|If {P} had a hidden room, it would be|A library|A game room|An indoor pool|Filled with snacks, floor to ceiling
What If?|{P} can walk through walls. First stop|The candy store|A museum at night|A bank vault, just to look|Stuck halfway
What If?|{P} finds a treasure map in a bottle. By next week it's|Framed on the living room wall|Folded in a drawer, forgotten|The reason {P} is on a boat
What If?|The town builds a statue of {P}. What's the pose?|Pointing heroically at nothing|Mid-laugh, head thrown back|Napping in a chair|Feeding a crowd of happy pigeons
What If?|{P} can talk to one animal. They'd choose|A dog|A dolphin|A crow with gossip|A spider, to set ground rules
What If?|Ten minutes stuck inside a video game, {P} has|A sack of gold coins|A new best friend: the villain|No lives left
What If?|If {P} had a theme song, it would be|Upbeat and peppy|A heroic movie score|Slow and relaxing|Silly circus music
What If?|Offered a free trip to the moon, {P} says|Blast off!|Only if family comes too|Is there a bathroom?|No thank you, ground is good
What If?|{P} can pause the whole world. For how long?|Ten minutes, just to breathe|A week, to sleep|A year, to finally catch up|Forever. This moment is good
What If?|{P} finds a treasure map in the attic. They will|Start digging today|Plan a proper expedition|Frame it on the wall|Draw a fake one for a friend
What If?|No screens for a year. Peek in on {P} in month six|On book number forty|Sunburnt, building something outdoors|Staring at the wall, narrating it
What If?|If {P} opened a shop, it would sell|Candy|Books|Plants|Very fancy socks
What If?|{P} gets to be in any movie. They choose to be|The hero|The funny friend|The villain with a cool cape|An extra eating popcorn
What If?|If {P}'s slippers could talk, they'd say|"Where is my other half?"|"We never go anywhere fancy."|"Please, wash us."|"Best feet in town!"
Habits & Quirks|The one most likely to set {P} muttering|Loud chewing|People being late|Slow drivers|Dirty dishes in the sink
Habits & Quirks|The chore {P} hates most|Dishes|Laundry|Cleaning the bathroom|Taking out the trash
Habits & Quirks|How {P} handles a spider in the house|Squash it|Carry it outside|Call for help|Move out
Habits & Quirks|{P}'s phone battery is usually|Fully charged|Around half|Under 20 percent|Dead
Habits & Quirks|{P}'s most likely reason for running late|Lost the keys|Lost track of time|Traffic, supposedly|{P} is never late
Habits & Quirks|{P}'s worst habit|Procrastinating|Interrupting|Too much phone time|Leaving things everywhere
Habits & Quirks|{P}'s most used emoji is probably|A laughing face|A heart|A thumbs up|{P} doesn't do emoji
Habits & Quirks|{P}'s bedtime on a free Friday|Before 10|Around 11|Midnight or so|What is bedtime?
Habits & Quirks|The hardest thing for {P} to give up for a month|Coffee or tea|Sugar|Social media|TV and movies
Habits & Quirks|{P}'s secret weapon in an argument|Facts|Volume|Silence|Making everyone laugh
Habits & Quirks|{P} came for milk. When do they get out?|In five minutes, with milk|In two hours, with a tent|Never. {P} ordered it online
Habits & Quirks|{P} unboxes a new gadget. An hour later|They're on page nine of the manual|Every button's pushed and it's beeping|A younger relative is setting it up
Habits & Quirks|{P}'s first thought in the morning|Coffee|Five more minutes|What day is it?|Let's go!
Habits & Quirks|Which of these is {P} more likely to say today?|"Are we there yet?"|"Good enough"|"I'll do it later"|"Says who?"
Habits & Quirks|{P}'s bed at noon looks like|A hotel's, sharp corners and all|A lumpy effort, proudly pulled up|Exactly how they crawled out of it
Habits & Quirks|The grocery list says five things. {P} comes home with|Exactly five things|Three, plus a guess|Five things and twelve snacks
Habits & Quirks|At 3 a.m., what shape is {P}?|A starfish, owning the bed|A curled-up shrimp|A tidy mummy|A burrito, nose out
Habits & Quirks|{P} and the morning alarm|Up on the first beep|Snoozes at least three times|Turns it off without waking up|Sleeps through the whole thing
Habits & Quirks|What does a nervous {P} do FIRST?|Hum a little song|Crack every knuckle|Talk at top speed|Make jokes nobody asked for
Habits & Quirks|Peek at {P}'s feet. What's on them?|A crisp matching pair|Two proud strangers|Nothing. Barefoot forever
Habits & Quirks|Twenty minutes on hold. By now {P} is|Humming along to the hold music|Gone. It's on speaker somewhere|Rehearsing a very dramatic speech
Habits & Quirks|Huge good news! Ten seconds later, {P} is|Screaming for the whole house|Smiling, telling no one yet|Saying "Wait, read it again"
Habits & Quirks|The perfect bowl, to {P}, is|Cereal, loud and crunchy|Cereal, soft and soggy|Not cereal. Breakfast means rice
Habits & Quirks|"It's raining!" The first word out of {P}|"Yay!"|"The laundry!"|"I knew it."|"Hm?"
Habits & Quirks|{P}'s way of saying good morning|A big wave from across the room|A hug first, then the words|A grumble and a thumbs up|Just a nod from under the blanket
Habits & Quirks|{P}'s bookmark is|A real bookmark|A folded corner|Whatever's nearby|Pure memory, usually wrong
Habits & Quirks|{P} says "Quick story!" How long till the end?|Under a minute. They meant it|Ten minutes, with all the voices|Never: a side story ate it
Habits & Quirks|The TV remote is missing. {P}'s first words|"It's right there."|"Okay, who had it last?"|"What remote?" (sitting on it)
Habits & Quirks|What finally settles a hard decision for {P}?|Pure gut|Days of thinking it over|A poll of everyone they know|Eeny, meeny, miny, moe
Habits & Quirks|The joke lands. From {P} comes|A polite little "heh"|A squeaky giggle spiral|A boom heard next door|Nothing: silent shaking, tears
Habits & Quirks|The cookies are gone. In {P}'s hands, the tin becomes|Recycling, within the minute|A sewing kit, surely|A present, refilled, for the giver
Habits & Quirks|{P} shares an elevator with one stranger. By floor five they're|Swapping life stories|Staring hard at the floor numbers|Deeply busy with a blank phone
Habits & Quirks|How {P} gets into a cold swimming pool|Cannonball, no thinking|Toe by toe, for ten minutes|"Count to three!" then a jump|Stays dry and holds the towels
Habits & Quirks|{P} caught in the rain|Runs for cover|Has an umbrella, of course|Jumps in the puddles|Just keeps strolling
Habits & Quirks|Movie night, one blanket. By the end, {P} has|Exactly their fair half|All of it|Kicked it off: too warm
Habits & Quirks|{P}'s face when they're trying not to laugh|Perfectly straight|Lips pressed tight|Has to look away|Already laughing
Habits & Quirks|{P} stubs a toe on the table. What comes out?|Nothing. A noble, pained face|One very loud word|A lecture for the table
Habits & Quirks|The line hasn't moved in ten minutes. {P} is|Making a new best friend|Off in a daydream|Calculating the wait per head|Switching lines, to their regret
Habits & Quirks|What {P} says to furniture after bumping into it|Sorry|Ow!|Who put that there?|Nothing. It knows what it did
Habits & Quirks|Open {P}'s top drawer. What do you find?|Very little, neatly|Chaos that {P} can navigate blind|A museum of tiny keepsakes
Habits & Quirks|Somebody sends {P} a very long message. {P}|Replies with an essay|Sends a thumbs up|Calls them instead|Means to answer, forgets
Habits & Quirks|{P} is telling a joke. Where does it fall apart?|Nowhere. Perfect punchline|Before the end: {P} is giggling too hard|In the middle: "Wait, how did it go?"|After: {P} explains it
Habits & Quirks|{P} opens a box of furniture parts. An hour later|A sturdy shelf, every screw counted|A wobbly shelf and six spare parts|Someone handier is building it
Habits & Quirks|{P} waved back, but the wave was for someone else. {P}|Cackles at themselves|Turns it into a hair fix|Commits and keeps waving
Habits & Quirks|{P}'s photo collection is mostly|Family and friends|Pets|Sunsets and flowers|Blurry accidents
Habits & Quirks|{P} in the passenger seat is mainly|The view admirer|The backseat driver|The DJ|Asleep in two minutes
Habits & Quirks|{P}'s mic is stuck on mute. A minute later, {P} is|Calmly fixing it in settings|Still talking, happily unaware|Waving both arms like a castaway|Gone, and rejoining
Habits & Quirks|{P} hums or sings the most while|In the shower|Cooking|Riding in the car|Never, they whistle
Habits & Quirks|Asked where to eat, {P} usually says|I don't care, you pick|The usual place|Let's try something new|Anywhere with fries
Habits & Quirks|{P} meets a sign that says "Wet paint"|Gives it a wide, careful berth|Pokes it with one finger, to check|Finds out with their whole back
Food|The snack {P} can't resist|Chips|Chocolate|Cheese|Something sour or gummy
Food|At a buffet, {P} goes straight for|The main dishes|The bread|Dessert first|A careful lap to plan it out
Food|{P}'s stand on pineapple on pizza|Proudly loves it|It's all pizza, who cares|Picks every piece off in silence|Will campaign against it for an hour
Food|The waiter brings {P} the wrong dish. {P} says|"Sorry, this isn't mine."|"Thank you!" and eats it|"This is a sign. I'll take it!"
Food|{P}'s most likely midnight snack|Cereal|Cold leftovers|Something sweet|Asleep by then
Food|{P}'s pizza order|Plain cheese|Pepperoni|Loaded with everything|Something weird
Food|How {P} takes coffee|Black|Cream and sugar|Basically a milkshake|No coffee, thanks
Food|How spicy does {P} like it?|No spice at all|A little kick|Pretty hot|Bring the pain
Food|{P}'s pancake style|Plain, with butter and syrup|Chocolate chips folded inside|Piled high with fresh fruit|Bacon on the side, no question
Food|The lunch sandwich {P} packs|Peanut butter and jelly|Ham and cheese|Leftover pizza|Whatever is in the fridge
Food|{P}'s favorite kind of ice pop|Cherry|Orange|Blue, no matter what it tastes like|Whatever flavor is left
Food|The cake is cut. Which slice does {P} angle for?|The one buried in frosting|The plain middle, thanks|A sliver, then another, then another
Food|{P}'s go-to breakfast cereal|Something with marshmallows|Plain, crunchy, and quiet|Whichever one has the best prize|Sugary, in a very big bowl
Food|The pizza is gone. What's left on {P}'s plate?|Not one crumb|A neat fence of crusts
Food|{P}'s drink with dinner|Plain water|Lemonade|Milk, always|A juice box
Food|{P}'s rule for the last cookie|Leave it for someone else|Take it right away|Break it in half|Ask who wants it first
Food|{P}'s favorite ice cream topping|Sprinkles|Hot fudge|Whipped cream|Just a plain cone, thanks
Food|{P}'s love potion would taste like|Lemon|Chocolate|Cinnamon|Soup
Food|How should a sandwich be cut? {P} says|Into triangles|Into rectangles|Don't you dare cut it|Into stars, with a cookie cutter
Food|{P}'s ice cream cone plan|Neat and quick|Bites it, no fear|It's all down the sleeve|A cup and a spoon, thanks
Food|If {P}'s house were made of food|Gingerbread|Cheese|Waffles|Eaten by Tuesday
Food|{P}'s strategy with a plate of food|Save the best bite for the end|Attack the best part right away|Mix everything into one glorious heap
Food|The fridge door is open. {P} is|Gone already, snack in hand|Still staring when it starts beeping|Eating a whole meal right there
Food|The snack {P} would pack for the Moon|Peanut butter sandwich|Fruit|Popcorn, to watch it float|Cheese, to compare
Food|One fry left on the shared plate. {P}|Asks, hoping you'll say no|Snatches it mid-sentence|Would sooner starve than take it
Food|{P}'s perfect picnic basket has mostly|Sandwiches|Fruit and cheese|Desserts|Ants, by now
Food|A dish named after {P} would be|Warm and comforting|Sweet|A little spicy|Different every time
Food|{P} and the ketchup|A neat little puddle|On absolutely everything|Mustard instead|No sauce touches the food
Food|{P} gets to pick the movie snack|Buttery popcorn|Chocolate candy|Nachos|A little of everything
Food|Midnight, one slice of cake left. By morning {P} has|Eaten it standing at the fridge|Left exactly half, to be fair|Nibbled it "just to even the edge"
Food|{P}'s ice cream order|Plain vanilla|Chocolate anything|Three scoops with toppings|Whatever has the wildest name
Food|The new cereal box has a prize inside. {P}|Plunges an arm straight in|Waits for it to tumble into the bowl|Lets someone else have it
Food|Only time for one food truck. {P} picks|Tacos|Barbecue|Fried dough|Whichever one has no line
Food|If {P} is cooking dinner tonight, expect|Pasta|Something on the grill|Breakfast for dinner|A phone call for delivery
Food|The popcorn bucket is in {P}'s lap. {P} eats it|One dainty piece at a time|By the fistful, wearing half|Never. {P} said none, then ate yours
Food|When the waiter comes, {P} is the one who|Picked something new in five seconds|Is still on page two of the menu|Gets the usual without even looking|Says "I'll have what they're having"
Food|{P}'s cookie hits the floor. What happens?|Eaten before anyone blinks|Straight into the trash, with a sigh|The dog wins the race
Food|The drink {P} reaches for on a hot day|Ice water|Lemonade|Iced tea|A giant fruity slushie
Food|There's one clean plate and it's tiny. {P}|Makes several trips|Stacks food very high|Washes a bigger one|Eats over the sink
Food|{P} leaves the bake sale with|One modest brownie|A whole tray|Only the baker's secret recipe|Nothing. {P} was the one selling
Food|At the drive-through window, {P} is|Rattling off the order like a pro|Still reading the menu, cars honking|Driving off without somebody's fries
Food|How {P} eats a mango|Neat little cubes with a spoon|Right down to the seed, juice everywhere|Still green, with something salty|Only if somebody else peels it
Food|Dinner's ending and there's still rice. {P}|Goes for one more round|Claims it for tomorrow's fried rice|Has left the table already
Favorites|One of these has to move in with {P}|A dog|A cat|Something unusual|A plant, at most
Favorites|{P}'s ideal weather|Hot and sunny|Cool and crisp|A cozy thunderstorm|Snow
Favorites|{P} unwraps one present. Let it be|Something handmade|A gadget|An experience|Cash, please
Favorites|What {P} notices first about a house|The kitchen|The view|The smell|The bookshelves
Favorites|{P}'s dream home|A beach house|A city apartment|A farm with animals|A cabin far from people
Favorites|The compliment {P} would like best|You're so funny|You're so smart|You're so kind|You look amazing
Favorites|{P}'s birthday is coming. {P} would rather have|A big party|Dinner with a few people|A trip somewhere|Everyone pretending it isn't happening
Favorites|{P}'s favorite time of day|Early morning|Afternoon|Sunset|Late at night
Favorites|The music {P} turns up in the car|Oldies|Pop|Rock|Country or hip hop
Favorites|{P}'s favorite animal|Dolphins|Elephants|Owls|Sloths
Favorites|{P}'s favorite place to read|Bed|A cozy chair|Outside under a tree|Won't catch {P} reading
Favorites|{P}'s favorite bedtime story|A silly one with animal voices|A funny rhyming one|A long one with a big plot|Whichever one is shortest
Favorites|{P}'s favorite pajamas|A fuzzy onesie|An old T-shirt|A matching set|Whatever is clean
Favorites|{P}'s favorite place on a sunny day|The backyard|The park|The beach|Inside, near the air conditioning
Favorites|Little {P} could mostly be found hugging or hauling|A stuffed animal|Building blocks|A toy car|A big cardboard box
Favorites|{P}'s favorite flower|Sunflowers|Roses|Daisies|Dandelions, technically weeds
Favorites|Story time, and {P} gets to choose|An adventure|A mystery|A funny one|A true one about the family
Favorites|The sound {P} likes best|Ocean waves|Birds in the morning|A crackling fire|The sound of silence
Favorites|Nobody can find {P} at home. Check first|The couch|The kitchen|Their own bed|The spot nobody has discovered yet
Favorites|The storybook creature {P} likes best|Dragon|Unicorn|Mermaid|The big friendly giant
Favorites|{P}'s favorite thing in the night sky|The full moon|Shooting stars|Finding the Big Dipper|The inside of their eyelids
Favorites|The costume box is open. {P} comes out as|Royalty, crown and all|A pirate, with the full accent|A star in a feather boa|A bit of everything at once
Favorites|{P} may collect only one thing forever. What fills the shelves?|Rocks and shells|Books|Tiny figurines|Other people's pens
Favorites|{P}'s favorite kind of shoes|Sneakers|Boots|Slippers|None at all
Favorites|The museum piece {P} would sneak home|A suit of armor|A dinosaur bone|A golden crown|The bench, it's so comfy
Favorites|The small thing that makes {P}'s day|A hug|Hearing their favorite song|Finding money in a pocket|Popping bubble wrap
Favorites|{P} is about to tell a joke. Brace for|A knock-knock joke|A terrible pun|A long one with a twist|One they made up and adore
Favorites|The instrument {P} would love to play|Piano|Drums|Guitar|Kazoo
Favorites|The word {P} loves to hear|Dinner!|Congratulations|Vacation|Canceled
Favorites|{P}'s favorite kind of movie ending|Happily ever after|A shocking twist|A big funny finale|Any ending, finally
Favorites|The gadget {P} would hate to lose|Phone|Headphones|TV remote|The electric can opener
Favorites|The movie character {P} would want as a buddy|A wise wizard|A talking animal|A brave superhero|A goofy robot
Favorites|The blanket {P} would choose|A giant fluffy one|A handmade quilt|One with sleeves|Whichever one you're using
Favorites|{P} can bottle one smell to sniff all year|Fresh cookies|Rain|Cut grass|A brand new box of crayons
Favorites|Which would {P} happily watch all afternoon?|Cartoons|Baking contests|Nature shows|Home makeover
Favorites|{P}'s favorite ride at the fair|The Ferris wheel|Bumper cars|The merry-go-round|The one that spins too fast
Favorites|The mail is here! {P} hopes to find|A handwritten card|A surprise package|A postcard from far away|A catalog to circle things in
Favorites|The school subject {P} enjoys most|Math|Art|Science|Lunch
Favorites|On a rainy day, {P}'s first choice is|A movie marathon|A good book|A puzzle or game|Splashing in puddles
Favorites|{P}'s favorite button on the remote|Volume up|Mute|Next episode|Off
Family & Friends|The role in the family {P} can't escape|The planner|The comedian|The peacemaker|The troublemaker
Family & Friends|Where do you find {P} an hour into a family gathering?|In the kitchen, sleeves up|Holding court with old stories|On the floor with the kids and pets|Asleep on the couch
Family & Friends|{P}'s phone rings. They|Answer on the first ring|Watch it ring, then text "What's up?"|Never even hear it
Family & Friends|You message {P} "Are you free Saturday?" You get|"K."|An essay, then a follow-up essay|Three emojis and a GIF|"Sorry, just saw this!" on Sunday
Family & Friends|The favor {P} is best at|Giving a ride|Fixing something|Listening|Lending money
Family & Friends|What {P} would be famous for in the family|A legendary story|A signature dish|Being always right|A terrible sense of direction
Family & Friends|{P} has one silent way to say "I love you" tonight. It's|A big squishy hug|A heaping plate|A flick on the ear|The dishes, already done
Family & Friends|When someone has a secret, {P}|Takes it to the grave|Tells just one person|Accidentally spills it|Already knew
Family & Friends|In the group chat, {P} is|The one who starts it|The one who sends memes|The silent reader|The one who muted it
Family & Friends|If {P}'s advice came with a warning label, it'd say|"Annoyingly wise"|"For laughs only"|"Nobody ordered this"|"Never tried by the adviser"
Family & Friends|Family game night is tense. {P} is the one|Holding the rule book|Inventing a brand new rule|Slipping cards up a sleeve|Asleep by round two
Family & Friends|{P} has the TV remote. What happens to it?|It's passed around for a vote|It never leaves their grip|It's asleep on their chest
Family & Friends|Only one family tradition survives, and {P} saves|Pancakes on Saturday|Bedtime stories|Board games after dinner|Silly songs in the car
Family & Friends|You tell {P} your whole sad story. They're best at|Waiting, without a single interruption|Making you laugh halfway through|Recalling every detail a month later
Family & Friends|On a family walk, where is {P}?|Way up front, leading the troops|Stopped, admiring a very good rock|In the middle, deep in gossip|Waiting it out in the car
Family & Friends|A present lands in {P}'s lap. In a blink, they're|Picking at the tape, ever so gently|Ripping straight in|Reading the whole card|Shaking it and guessing
Family & Friends|On a long family car ride, {P}'s post is|Navigator, up front|DJ, in full control of the music|Snack captain, rationing the chips|Out cold before the first toll
Family & Friends|Dinner is over and the plates are waiting. Where is {P}?|Gone, just before the washing|Still at the table, picking at leftovers|At the sink, elbow deep
Family & Friends|If the family were a band, {P} would be|Lead singer|On drums|Shaking a tambourine|Selling the T-shirts
Family & Friends|How {P} says goodbye|A quick wave|Hugs for everybody|Another hour at the door|Vanishes without a word
Family & Friends|What {P} would whisper to you in a quiet place|Something sweet|A joke|I'm hungry|Nothing. {P} can't whisper
Family & Friends|{P} must calm down ONE of these, and would rather face|A dragon|A grumpy neighbor|A toddler at bedtime|The goose at the pond
Family & Friends|What is a hug from {P} like?|A quick squeeze and go|A long, soft melt|A bone-crushing lift off the floor|A polite pat, pat
Family & Friends|The little ones get one lesson from Professor {P}|How to bake|How to fix things|How to be brave|How to make silly noises
Family & Friends|The main thing people come to {P} for|Real advice|A good laugh|A long hug|The good snacks
Family & Friends|The family's locked in an escape room. {P}'s job title|Genius who cracks it|Loud, unelected boss|Silent keeper of an unused clue|Person still pushing the door
Family & Friends|{P} joins the team. By the first game they're|Captain, whistle ready|Screaming from the bench|Guarding the snacks
Family & Friends|{P} hears a funny story for the tenth time|Laughs like it's new|Smiles politely|Finishes it for them|{P} is the one telling it
Family & Friends|Crash! Something breaks next door. The first words out of {P}?|"Everybody OK?"|"It wasn't me!"|"Uh-oh..." (it was them)|"I heard nothing"
Family & Friends|The family crest {P} designs would show|A lion|A big tree|A pizza|{P}, waving
Family & Friends|How {P} picks a movie for the whole family|Everybody votes|An old favorite|{P} decides, end of story|Scrolls until bedtime
Family & Friends|Old family photos come out. {P}'s self-appointed job|Designated crier|Hairstyle critic|Family historian, with names and years|Hiding every picture of themselves
Family & Friends|An aunt's phone is "broken" again. {P} says|"Give me. Done."|"Did you try restarting?" and nothing else|"Wait, let me ask my cousin"
Family & Friends|In a family photo, {P} is usually|Smiling perfectly|Blinking|Making a silly face|Behind the camera
Family & Friends|A friend is feeling blue. {P}'s main medicine|Listening for hours|A bag of treats|Terrible jokes on purpose|A five-step plan of action
Family & Friends|Company arrives in ten minutes. {P} is|Begging them to come at eight|Stuffing everything into one closet|Lighting a candle, long since ready
Family & Friends|{P} is in an argument. What ends it?|A long, calm talk|Somebody looks it up|A peace offering of dessert
Family & Friends|A party full of strangers. One hour in, {P} is|Friends with absolutely everyone|Glued to the one person they know|On the floor with the dog|Washing dishes to stay busy
Family & Friends|An uncle's vacation slideshow reaches photo 80. {P} is|Asking where that one was taken|Doing funny commentary|Still "getting more snacks"|Asleep, mouth open
Family & Friends|{P} is handed the mic for a toast. We get|A lovely speech, clear-eyed and calm|Five words, then "Cheers!"|Two words, then happy tears|A speech till the food's cold
Family & Friends|Someone tells a story {P} has heard ten times. {P}|Gasps like it's brand new|Corrects the date|Blurts out the ending
Family & Friends|Helping a friend move house, {P} is the one|Hauling the fridge to show off|Directing traffic|Bubble-wrapping every single glass|"Testing" the couch
Family & Friends|You can tell a present was wrapped by {P} because|The corners could cut you|It's in yesterday's newspaper|It's a gift bag. Again
Family & Friends|Little kids spot {P}. Within a minute, {P} is|Doing voices for a story|Being climbed like a tree|Hiding in the bathroom with their phone
Family & Friends|Plans just got canceled. {P}'s reply|"Noooo! When can we move it?"|"No worries, next time!" (dancing)|"I'm coming over anyway."
Family & Friends|{P} gets a gift they don't like. Their face says|Wow, I love it!|Interesting...|A very brave smile|Do you have the receipt?
Family & Friends|The matching family shirts arrive. {P} says|"So cute! Group photo!"|"Yay, new pajamas."|"Who chose this color?"
Holidays|{P}'s Halloween costume style|Last-minute bedsheet ghost|Something homemade and elaborate|Store-bought and proud of it|Refuses to dress up, hands out candy
Holidays|{P}'s New Year's Eve, at the stroke of midnight|Sound asleep since 9:30|At a big party across town|Out front with fireworks, shrieking|On the couch in pajamas, counting down
Holidays|What does February 14 look like for {P}?|Flowers, dinner, the works|Chocolates for every friend|Pizza on the couch|February 15, when the candy's on sale
Holidays|On Halloween night, {P} would most likely be|Handing out candy|Trick-or-treating in a big group|Watching scary movies|In bed by eight
Holidays|The holiday lights {P} would put up|Warm white, very classy|Every color, blinking like a fiesta|One sad string, half dead|None. Have you seen the electric bill?
Holidays|The holiday movie {P} rewatches every year|A cartoon classic|A cozy romance|An action movie with explosions
Holidays|A rattling present for {P} shows up a week early. {P}|Leaves it alone like an angel|Shakes it daily, guessing|Peeks, then rewraps it like a pro
Holidays|{P}'s New Year's resolution lasts|All year|Until February|About three days|{P} doesn't make them
Holidays|Midnight on New Year's Eve! Where is {P}?|Out in the crowd, yelling|At the window, very quiet|In the kitchen, banging pots|In bed, snoring
Holidays|The fireworks start! {P} is|Out front, going "Ooooh!"|Inside, hugging the scared dog|Still at the table, eating
Holidays|{P} on April Fools' Day|Master prankster|Falls for everything|Trusts nobody|Forgets what day it is
Holidays|Egg hunt! {P} finishes with|A bulging basket and no friends|An empty basket: the kids got them all|Chocolate all over their face
Holidays|One ornament gets the front of the tree. {P} hangs|The oldest one|The sparkliest one|One a child made|The one the cat broke
Holidays|{P} gets a gift they already have|"I love it!" and not a word more|Gently admits it|"Twins!" and uses both at once
Holidays|{P} invents a holiday. Its one big rule|Pajamas all day|Pancakes at every meal|Everyone brings a pet|No talking before noon
Holidays|The neighbors sum up {P}'s holiday decorations as|"So tasteful"|"Visible from space"|"Very... handmade"|"Wait, that's still up from last year"
Holidays|When does {P} start holiday shopping?|Summer|Early November|The week of|The gas station, last minute
Holidays|{P} has a secret present hidden. Where?|Back of the closet|Under the bed|Somewhere so good it's lost|In plain sight with a blanket
Holidays|The big holiday meal is over. Right away, {P}|Naps wherever they land|Heads out for a walk|Starts on the dishes|Goes back for more
Holidays|Someone hands {P} a lit sparkler. {P}|Writes their name in the air|Holds it far away, very worried|Hands it straight to someone else
Holidays|The outdoor lights go up. {P} is the one|Measuring and drawing the plan|Flinging them up and hoping|Holding the ladder, giving opinions|Calling the dark house "minimalist"
Holidays|A fruitcake arrives at the door. {P} will|Happily have a slice|Regift it|Use it as a doorstop|Ask what exactly it is
Holidays|{P} gets one guess at what's in the wrapped box. They're|Dead right, from one shake|Hilariously wrong|Refusing to guess: no spoilers!
Holidays|Midnight on New Year: jump to grow taller! {P}|Leaps off the sofa for extra height|Stays seated, mouth full|Says "I'm tall enough already"
Holidays|On the video call, faraway family mostly sees {P}'s|Forehead|Ear. It's held like a phone|Dinner, dish by dish|Camera-ready best angle
Holidays|The family photo is taken. Where did {P} end up?|A blur, still running in|Eyes shut, again|Pulling a face while all pose
Holidays|The last gift is open. {P}'s wrapping paper is|Folded flat for next year|A ball, flying at someone's head|On {P}'s head as a fancy hat|Right where it fell
Holidays|In a secret gift swap, {P}|Takes the secret to the grave|Tells someone within the hour|Forgets whose name they picked
Holidays|How do you know {P}'s holiday party is over?|The mountain of food is gone|Somebody won, somebody stormed off|The neighbors beg: no more karaoke|It's nine, and {P} is yawning
Brave or Chicken?|{P} would rather|Ride the roller coaster twice|Eat a worm on a dare|Sing a solo in front of everyone|Stay home with a good book
Brave or Chicken?|When the lights go out, {P}|Grabs a flashlight and goes looking|Yells for help from the couch|Starts telling ghost stories|Keeps doing their thing
Brave or Chicken?|{P}'s bravest move on the playground|Going down the tallest slide|Hanging upside down from the bars|Jumping off the highest platform|Sitting on the swings all day
Brave or Chicken?|At the very top of the drop ride, {P} yells|"WOOOOO!"|"I changed my mind!"|Nothing. Eyes shut, soul gone
Brave or Chicken?|{P} spots a snake on the trail. The next photo shows|The snake, very close up|{P}'s back, far down the trail|{P} as a statue, not breathing
Brave or Chicken?|{P} is pushed onstage before a crowd. {P}|Waves like a beauty queen|Freezes, then gets the giggles|Slips right back off
Brave or Chicken?|A mouse runs across the kitchen floor. {P} is|Up on a chair, screaming|Charging after it with a broom|Naming it and offering cheese
Brave or Chicken?|The scariest movie {P} will watch|Anything with zombies|Something with friendly ghosts|A mystery with a twist|Only cartoons, thank you
Brave or Chicken?|Asked to climb the tall tree, {P}|Climbs to the very top|Climbs halfway, then waves|Asks for a ladder|Happily supervises from the ground
Brave or Chicken?|A weird noise in the night. {P}|Goes to look|Sends somebody else|Hides under the blanket|Snores right through it
Brave or Chicken?|It's midnight in the haunted house. {P} is|Ghost hunting with a flashlight|Sleeping like a baby|Long gone|Asking the ghost to keep it down
Brave or Chicken?|A bear strolls into camp. Where is {P}?|Standing still, acting very calm|On top of the picnic table|Already locked in the car|At the tent door: "Wipe your paws"
Brave or Chicken?|On a wobbly rope bridge, {P}|Skips across|Stares straight ahead|Crawls|Makes it wobble more
Brave or Chicken?|The magician needs a volunteer. {P}|Is already on stage|Raises a hand, slowly|Points at somebody else|Slides under the seat
Brave or Chicken?|Ten minutes into a first try at ice skating, {P} is|Zooming like a natural|Glued to the wall|Done: rink-side with hot chocolate
Brave or Chicken?|There's a dark cave. {P} goes in|First, with a flashlight|In the middle of the group|If somebody holds on|When it has a gift shop
Brave or Chicken?|{P} has to sing a solo right now|Finally! Hands over the mic|Fine, but just one short verse|Suddenly has a terrible sore throat
Brave or Chicken?|The biggest waterslide in the park. {P}|Goes five times|Once, for the photo|Climbs up, walks back down|Lazy river, please
Brave or Chicken?|A goose is charging at {P}! {P} yells|"Let's talk about this!"|"Heeelp!"|HONK, even louder
Brave or Chicken?|A free seat on the first rocket to Mars. {P} says|"Already packing!"|"No thanks, I like Earth"|"Only if I can come back"
Brave or Chicken?|The hottest pepper in the world. {P}|Eats it whole|Licks it|Needs milk just looking at it|Puts it in someone's sandwich
Brave or Chicken?|{P} letting a friend cut their hair|Sure, go wild|Just a tiny trim|Only with a hat ready|Never, ever again
Brave or Chicken?|Thunder shakes the windows. {P} is|Out on the porch for the show|Under a blanket, counting seconds|Still asleep
Brave or Chicken?|Swimming with sharks, {P} would be|Petting one|Safe inside the cage|On the boat with a camera|In a different state
Brave or Chicken?|The emperor has no clothes on. {P}|Says it out loud|Whispers it to a friend|Hands him a towel|Says "Lovely colors!"
Brave or Chicken?|A bee flies into the car. {P}|Calmly opens a window|Freezes like a statue|Flails and squeals|Demands to pull over
Brave or Chicken?|{P} is at the top of a very tall diving board. Next comes|A wild cannonball|A fancy flip, for the crowd|A dignified climb down the ladder
Brave or Chicken?|Fake skeletons jump out at {P}, who|Laughs right at them|Screams, then laughs|Clings to someone's shirt|Turns around and leaves
Brave or Chicken?|Someone offers {P} a friendly snake to hold|Sure, around the neck|One finger pat|Takes a photo from afar|Is already in the parking lot
Brave or Chicken?|How does the chili contest end for {P}?|Champion, not even sweating|One drop in, begging for milk|In tears, but every pepper eaten
Brave or Chicken?|{P} spots a tiny lizard in the bathroom. Plan?|Gently show it outside|Name it: new roommate|Surrender the bathroom to it
Brave or Chicken?|Ziplining over a canyon sounds to {P} like|The best day ever|Scary but worth it|A fun thing to watch|A hard no
Brave or Chicken?|Shot time at the doctor's. {P} says|"Done already?"|"Wait, I have a few questions."|"Let's come back tomorrow."
Brave or Chicken?|Served something with tentacles, {P} would|Happily ask for seconds|Bravely try exactly one bite|Poke it, then pass it along untouched
Brave or Chicken?|{P} is lost in a strange town. What happens?|Stops a local and ends up chatting|Rehearses the question, then asks|Sends somebody else to ask|Trusts the phone, even into a river
Brave or Chicken?|{P} climbs onto a horse. Next thing they say|"Giddy up, faster!"|"How do I get down?"|"Good horsey, we're friends"|"I'll just take the photos, thanks"
Brave or Chicken?|A glass floor at the top of a tower. {P} is|Jumping on it to test it|Inching out, clutching a stranger|Admiring it from solid concrete
Brave or Chicken?|Who checks under the bed? {P} says|I've got this|Let's go together|Send in the cat|What bed? I sleep on top
Brave or Chicken?|The neighbor's rooster is glaring at {P}. {P}|Glares right back, stepping closer|Crosses the street, fast|Pays it off with a handful of rice
What If?|If {P} were a kind of planet|Jupiter, big and loud|Saturn, with rings|Mars, red and adventurous|Earth, obviously
What If?|If {P} were a kind of zoo animal|A lion|A sloth|A penguin|A monkey swinging around
What If?|If {P} were a clock|A grandfather clock|A cuckoo clock|A very loud alarm|Always ten minutes off
What If?|If {P} were a book on the shelf|A thrilling adventure|A joke book|A cookbook with stains|An encyclopedia, A to Z
What If?|If {P} were a board game piece|The race car|The top hat|The little dog|The one lost under the couch
What If?|If {P} were a kind of party|A backyard barbecue|A fancy tea party|A dance party|A pajama party`
);
