const labels = require('./labels');
// category | question | four options [label]. {P} is the person it's about. Options should all be believable, and none unkind.
module.exports = labels.lines(
  `Fun & Free Time|{P}'s idea of a great night out|Dinner somewhere nice|Live music or a show|Game night with friends|Canceling and staying home
Fun & Free Time|{P}'s go-to karaoke style|A power ballad|A classic rock anthem|A rap nobody expected|Refusing to sing
Fun & Free Time|The movie type {P} would choose tonight|Comedy|Action|Something scary|A good cry
Fun & Free Time|What {P} would do with a free day alone|Sleep|Clean and organize|Work on a project|Watch an entire series
Fun & Free Time|{P}'s reaction to a surprise party|Pure joy|Happy tears|Secretly knew all along|Planning revenge
Fun & Free Time|How {P} would spend a snow day|Building a snowman|Under a blanket|Baking something|Working anyway [US]
Fun & Free Time|{P}'s ideal seat at the movies|Dead center|Back row|On the aisle|At home on the couch
Fun & Free Time|On a game show, {P} would|Win it all|Panic at the easy one|Argue with the host|Be a fan favorite
Fun & Free Time|{P}'s favorite kind of game|Trivia|Cards or board games|Video games|Anything with cheating
Fun & Free Time|What {P} would do if the power went out all night|Light candles and tell stories|Go to bed early|Check on the neighbors|Eat all the ice cream before it melts
Fun & Free Time|{P}'s weekend morning|Up early and moving|Slow breakfast|Asleep until noon|Straight to a screen
Fun & Free Time|What {P} does at a wedding|First on the dance floor|Near the food|Crying happy tears|Planning an early exit
Fun & Free Time|{P}'s favorite way to exercise|A walk outside|The gym|Dancing around the house|Carrying all the groceries in one trip
Fun & Free Time|{P}'s idea of a perfect rainy afternoon|Puzzles spread out on the floor|A movie marathon under a blanket|Baking something with flour everywhere|Napping through the whole thing
Fun & Free Time|{P} at a sleepover|Stays up the latest|Falls asleep first|Tells the scariest story|Brings all the snacks
Fun & Free Time|{P}'s go-to plan for game night|Charades, with lots of arm waving|A quiet puzzle on the table|Hide and seek, obviously|Telling jokes until someone cracks
Fun & Free Time|{P} on a bike ride|Races everyone to the hill|Stops for every squirrel|Rides in slow, happy circles|Asks for a snack at mile one
Fun & Free Time|{P}'s pick for a playground game|Tag|Four square|Monkey bar contest|Sitting on the bench, judging everyone
Fun & Free Time|{P}'s sidewalk chalk creation|A giant rainbow|A hopscotch course|A hidden treasure map|One big happy scribble
Fun & Free Time|At the library, {P} heads straight for|The comic books|The picture books|The fish tank|The beanbag chairs
Fun & Free Time|{P}'s favorite thing to do at the park|Swinging as high as possible|Feeding the ducks|Climbing the tallest thing|Reading under a tree
Fun & Free Time|{P} at a magic show|Shouts out how the trick works|Searches hard for the secret|Volunteers for everything|Claps the loudest of all
Fun & Free Time|{P}'s favorite afternoon activity|Video games|Drawing or coloring|Building towers out of blocks|Riding bikes up and down the street
Fun & Free Time|{P} at the roller rink|Holds onto the wall the whole time|Skates backward like a pro|Shows off with spins and jumps|Sits by the rink eating fries
Fun & Free Time|{P} at the arcade|Saves up for the biggest prize|Spends it all on one game|Watches everyone else play|Collects every ticket in sight
Fun & Free Time|{P}'s favorite kind of picnic|Sandwiches on a blanket|A fancy spread with cloth napkins|Chips eaten straight from the bag|Whatever the ants didn't get
Fun & Free Time|{P} at the pool|Floats on a giant flamingo all day|Does handstands underwater|Swims laps, seriously|Reads a book in the shallow end
Fun & Free Time|{P}'s dance move at a family party|The robot|The worm|A very serious spin|Standing still and nodding along
Fun & Free Time|{P}'s favorite hiding spot in hide and seek|Inside the laundry basket|Behind the curtains|Under the bed|Somewhere the dog always finds them
Fun & Free Time|{P}'s job on a treasure hunt|Reading the map|Digging|Carrying the snacks|Already spending the treasure
Fun & Free Time|{P} in a pillow fort is|The architect|The guard at the door|Asleep inside|Demanding a password
Fun & Free Time|How {P} does a jigsaw puzzle|Edges first, always|Sorts by color|Grabs pieces at random|Hides one to place it last
Fun & Free Time|{P} when losing a board game|Still having fun|Gets very, very quiet|Wants a rematch|Rereads the rules out loud
Fun & Free Time|The circus act {P} would try|Tightrope|Juggling|Clown|Popcorn seller
Fun & Free Time|{P} in the school play would be|The star|Backstage, running it all|A very committed tree|Waving at the audience
Fun & Free Time|How {P} reads a mystery|Guesses the ending early|Suspects everybody|Is shocked every time|Peeks at the last page
Fun & Free Time|{P}'s sandcastle would be|Huge, with a moat|Small but perfect|A mermaid instead|Flattened, by {P}
Fun & Free Time|The first thing {P} does at the playground|Swings|The tallest slide|Monkey bars|Claims the best bench
Fun & Free Time|{P}'s kite, on a windy day|Way up high|In a tree|Tangled in another kite|Now flying {P}
Fun & Free Time|How {P} watches a scary part of a movie|Eyes wide open|Through their fingers|Behind a pillow|Suddenly needs a snack
Fun & Free Time|{P} and a big box of art supplies|Paints something lovely|Glitter everywhere|Draws the same thing as ever|Lines the markers up by color
Fun & Free Time|The carnival game {P} can't walk past|Ring toss|Balloon darts|The strength hammer|Guessing the jelly beans
Fun & Free Time|When a board game starts, {P} is the one who|Reads every rule out loud|Grabs their favorite piece|Makes up house rules|Asks if there are snacks
Fun & Free Time|Halfway through a boring movie, {P} will|Stick it out to the end|Fall asleep quietly|Make jokes about it|Vote to switch right now
Fun & Free Time|One puzzle piece is missing at the very end. {P}|Crawls under the table|Blames the box factory|Confesses to hiding it|Calls it finished anyway
Fun & Free Time|The game {P} would most likely win at|Charades|Chess or checkers|Mini golf|Hide and seek
Fun & Free Time|When the movie credits roll, {P}|Waits for a bonus scene|Jumps up right away|Wants to discuss the ending|Just woke up
Fun & Free Time|{P}'s charades style|Big dramatic acting|Tiny confusing gestures|Giggles too much to act|Accidentally says the answer
Fun & Free Time|The app {P} opens when there's a spare minute|A game|Photos|Videos|The weather, again
Fun & Free Time|Given an empty Saturday and a cardboard box, {P} would|Build a fort|Make a spaceship|Recycle it neatly|Give it to the cat
Fun & Free Time|{P}'s bowling technique|Smooth and serious|Granny style|Full speed into the gutter|A victory dance for any pin
Fun & Free Time|In a video game, {P} spends the most time|Beating the levels|Designing their character|Wandering off exploring|Asking which button jumps
Fun & Free Time|Family movie night: {P}'s most important job|Picking the movie|Making the popcorn|Claiming the best blanket|Explaining the whole plot
Fun & Free Time|When {P} hears their favorite song in a store|Sings along out loud|Does a small secret dance|Stays until it ends|Pretends not to know it
Fun & Free Time|{P} gets the videoke songbook. Then|Punches in a number from memory|Turns pages for half an hour|Reserves ten songs in a row|Picks a song for someone shy [PH]
Fun & Free Time|The street game {P} would win|Patintero, nobody gets past|Tumbang preso, perfect aim|Luksong baka, no fear|Chinese garter, up to the head [PH]
Fun & Free Time|In a teleserye, {P} would be|The long-lost twin|The rich lola with the big secret|The best friend with all the jokes|The one who wakes up with amnesia [PH]
Fun & Free Time|The music is on, but the dance floor is empty. {P}|Goes first, alone, no shame|Drags three people along|Waits for exactly one brave person|Dances sitting down
Travel|{P}'s perfect vacation|Lying on a beach|Exploring a big city|A cabin in the mountains|A road trip with no plan
Travel|On a long flight, {P} would be|Asleep before takeoff|Watching movies|Reading|Nervously watching the wing
Travel|{P}'s style of packing for a trip|Weeks ahead, with a list|The night before|An hour before leaving|Way too much of everything
Travel|{P} at a theme park is|On the biggest coaster|Eating everything|Holding everyone's bags|Looking for shade
Travel|When lost, {P} will|Check the map|Ask someone|Insist this is the right way|Enjoy the adventure
Travel|{P}'s role in planning a group trip|Runs the spreadsheet|Has one strong opinion|Agrees with everything|Finds out the day before
Travel|{P}'s first move in a new city|Find food|See the famous stuff|Wander with no plan|Nap at the hotel
Travel|{P}'s favorite way to travel|By plane|By car|By train|By couch
Travel|The souvenir {P} always brings home|A magnet or mug|A T-shirt|Snacks|Just photos
Travel|The place {P} would visit tomorrow for free|Europe|Asia|Somewhere tropical|Somewhere cold and wild
Travel|{P} on a hike is|Way out in front|Taking photos of everything|Asking how much farther|Waiting in the car
Travel|{P}'s airport style|Three hours early|Right on time|Running to the gate|Living in the food court
Travel|{P}'s favorite road trip snack|Beef jerky|Trail mix|Gas station candy|A giant bag of chips to share [US]
Travel|{P}'s first night in a hotel room|Tries every button in the room|Unpacks everything right away|Sleeps diagonally across the bed|Calls home to say it's nice
Travel|{P}'s favorite seat on an airplane|By the window, always|On the aisle, for the stretching|Wherever the snack cart stops|Anywhere, as long as it's quiet
Travel|The city {P} most wants to visit|Paris|Tokyo|New York|Sydney
Travel|{P} at the beach|Digs the biggest hole possible|Reads in the shade all day|Swims out farther than anyone|Builds the best sandcastle around
Travel|The first stop for {P} at the zoo|The penguins|The monkeys|The reptile house|The gift shop
Travel|On a long train ride, {P}|Watches the scenery go by|Naps against the window|Chats with strangers|Counts all the bridges
Travel|{P}'s camping setup|Tent pitched in ten minutes|Tent pitched upside down|A hammock strung between two trees|Sleeping in the car after all
Travel|On a boat ride, {P}|Stands at the front with arms out|Asks how long until land|Stays below and watches a movie|Waves at every other boat
Travel|{P}'s favorite view on a trip|Mountain peaks|Ocean waves|A city lit up at night|A field full of wildflowers
Travel|During a road trip sing-along, {P}|Starts the songs|Knows every word to every song|Hums and waits for the chorus|Insists on the radio station
Travel|{P} at a restaurant in a foreign country|Points at the pictures on the menu|Orders the most mysterious item|Asks for an English menu|Learns three words before going
Travel|What {P} would want stranded on a desert island|A good book|A hammock|Enough snacks for a year|A very large umbrella
Travel|{P} on a snowy mountain trip|Skis the bunny slope in style|Builds a snow fort|Sits by the fire with cocoa|Falls down, laughing every time
Travel|{P}'s wake-up time on vacation|At sunrise, ready to go|Eight, after one more snooze|Noon, with no regrets|Right when the breakfast buffet opens
Travel|On a pirate ship, {P} would be|The captain|The lookout|The cook|The parrot
Travel|{P}'s seat in the car|Up front with the map|By a window|Way in the back|Wherever the snacks are
Travel|Stuck on a desert island, {P} would first|Build a shelter|Look for food|Write HELP in the sand|Make friends with a coconut
Travel|The wild place {P} would explore|A deep jungle|The bottom of the sea|A snowy mountaintop|The hotel pool
Travel|{P} on a trip to space would miss|Fresh air|Real food|Their own bed|Telling everybody about it
Travel|The strangest ride {P} would say yes to|A hot air balloon|A camel|A submarine|A shopping cart downhill
Travel|On a camping trip, {P} is in charge of|The tent|The fire|Ghost stories|Complaining about bugs
Travel|{P} in a giant museum|Reads every single sign|Runs to the dinosaurs|Finds the gift shop|Sits down and guards the coats
Travel|The room {P} would pick in a real castle|The top of the tower|The library|The kitchen|The secret passage
Travel|{P}'s postcard home would say|Wish you were here|A very long story|Just a drawing|It arrives after {P} does
Travel|{P} coming home from a trip|Unpacks right away|Suitcase sits there for a week|Straight to their own bed|Already planning the next one
Travel|The wild animal {P} would most want to see up close|An elephant|A whale|A penguin|None, the photo is close enough
Travel|The hotel has a pool with a waterslide. {P} is|Already in swimsuit|Checking the water first|Lounging in a chair|Still looking for the elevator
Travel|The thing {P} is most likely to forget on a trip|Toothbrush|Phone charger|Pajamas|Nothing, there's a checklist
Travel|A giant ball of yarn is 20 miles off the road. {P} says|We have to see it|Only if there's ice cream|Keep driving|Zzz
Travel|On vacation, {P} takes pictures mostly of|The scenery|The people|The food|Their own thumb
Travel|Stuck in an airport for three hours, {P} will|Explore every shop|Find a comfy spot and read|Play games on a phone|Make friends with strangers
Travel|{P}'s dream vehicle for a long journey|A camper van|A sailboat|A hot air balloon|A private jet with a slide
Travel|When the plane hits a bumpy patch, {P}|Stays totally calm|Grabs the armrest|Says wheee|Worries about the drinks
Travel|The night before a big trip, {P} is|Too excited to sleep|Checking the list again|Just starting to pack|Snoring peacefully
Travel|{P}'s favorite part of camping|The campfire|Looking at the stars|Sleeping in a tent|Driving home to a real bed
Travel|The tour guide asks for questions. {P}|Has about twelve|Asks where lunch is|Stays politely quiet|Wandered off ten minutes ago
Travel|On a cruise, you'd find {P}|At the pool|At the buffet|Spotting dolphins|Lost, looking for the cabin
Travel|{P} wins a free trip but must pick right now|Somewhere with palm trees|A castle tour|A giant water park|Wherever the food is best
Travel|{P}'s favorite seat in a jeepney|Up front beside the driver|Right behind the driver, passing fares|By the door, for the breeze|Anywhere with room for a nap [PH]
Travel|Everyone is waiting for {P}'s pasalubong. It's|A box of sweets for each house|Keychains, one for every cousin|Dried mangoes, already half eaten|"Me! I'm the pasalubong!" [PH]
Travel|{P} packs a balikbayan box. It's mostly|Chocolate, layer after layer|Soap, shampoo and lotion|Canned meat, enough for a year|Shoes stuffed with more gifts [PH]
Travel|{P} needs to get off the jeepney|A loud, clear "Para po!"|A whisper nobody hears|Knocks on the roof like a pro|Rides along to the next corner, too shy [PH]
Travel|The trip starts at 5 a.m. At 4:55, {P} is|In the car, seat belt on|Still in the shower|Looking for one shoe|Packing sandwiches for everybody
What If?|If {P} won a million dollars, the first thing to happen would be|Paying off the bills|Booking a huge trip|Buying a house|Telling absolutely nobody
What If?|{P}'s dream superpower|Flying|Being invisible|Reading minds|Stopping time
What If?|In a zombie apocalypse, {P} would be|The leader|The one with all the snacks|The first one bitten|Hiding until it's over
What If?|What {P} would save from a fire first (everyone's safe!)|Phone|Photos|Favorite clothes|Something totally useless
What If?|The animal {P} would most like to be|A house cat|An eagle|A dolphin|A bear, for the hibernating
What If?|The job {P} would secretly love|Chef|Detective|Rock star|Park ranger
What If?|The time machine is ready. {P} is going|To the distant past|To the far future|Back to childhood|Nowhere, that sounds risky
What If?|The thing {P} would be most likely to win an award for|Best cook|Best storyteller|Best napper|Best advice
What If?|In a heist movie, {P} would be|The mastermind|The getaway driver|The hacker|The one who trips the alarm
What If?|The thing {P} would rather do than public speaking|Hold a snake|Jump out of a plane|Do everyone's taxes|Nothing, {P} loves a microphone
What If?|If {P} were a kitchen appliance|The coffee maker|The blender|The slow cooker|The smoke alarm
What If?|{P} sees a big red button marked DO NOT PRESS|Pressed already|Walks away|Dares someone else|Reads the manual
What If?|The skill {P} would instantly learn|A new language|Playing an instrument|Cooking like a pro|Fixing anything
What If?|If {P} woke up as a giant|Stomps around the whole town|Lifts the house to see what's inside|Naps in the big backyard|Asks for a much bigger breakfast
What If?|If {P} could be invisible for one day|Sneaks a snack from the fridge|Surprises everybody at school|Watches a movie from the best seat|Finally gets some peace and quiet
What If?|If the school bus could fly, {P} would|Grab the seat by the window|Ask to take the controls|Want a snack before takeoff|Bring a parachute, just in case
What If?|If {P} found a magic lamp|Wishes for unlimited pancakes|Asks for a pet dragon|Wishes for world peace, first|Asks for more wishes
What If?|If {P} could shrink to the size of an ant|Explores the crumbs under the table|Rides on the back of a beetle|Builds a tiny house|Yells for help in a tiny voice
What If?|If the house started floating away, {P}|Grabs the family photos first|Grabs the snacks first|Ties the whole house down with rope|Waves cheerfully at the neighbors
What If?|If {P} found a unicorn in the backyard|Asks for a ride right away|Offers it a carrot|Takes a picture for the family|Pretends it's totally normal
What If?|If the moon were made of cheese, {P} would|Take a giant bite|Ask for crackers|Start a cheese-tasting party|Ask whether it's cheddar
What If?|If {P} could relive one day of summer|Stay in bed all day|Go on the biggest adventure|Eat every snack in the house|Make it last forever
What If?|If {P} could bring one thing into a movie theater|A giant bucket of popcorn|Their own cozy blanket|A cat to sit on the lap|A tiny flashlight for the credits
What If?|{P} finds a dragon egg. Then|Hatches it and names it|Calls a scientist|Hides it in the bathtub|Makes a gigantic omelet
What If?|If {P} ruled a tiny country, the first law would be|Naps for all|Dessert before dinner|Everybody must be kind|A holiday named after {P}
What If?|In a fairy tale, {P} would be|The hero|The wise wizard|The talking animal|The troll who wants a nap
What If?|If {P} had a robot, it would mostly|Clean up|Cook|Play games with {P}|Look for {P}'s lost things
What If?|If {P} could swap places with someone for a day|A movie star|An astronaut|A king or queen|The family pet
What If?|{P} as a superhero would be known for|Super kindness|Super strength|A fantastic cape|Arriving a little late
What If?|If {P} had a hidden room, it would be|A library|A game room|An indoor pool|Filled with snacks, floor to ceiling
What If?|{P} can walk through walls. First stop|The candy store|A museum at night|A bank vault, just to look|Stuck halfway
What If?|{P} finds a message in a bottle. {P}|Writes back|Goes on the adventure|Frames it|Corrects the spelling
What If?|If a statue of {P} stood in the park, it would be|Pointing at the horizon|Laughing|Holding a snack|Covered in happy pigeons
What If?|{P} can talk to one animal. They'd choose|A dog|A dolphin|A crow with gossip|A spider, to set ground rules
What If?|If {P} got sucked into a video game, they would|Hunt for treasure|Make friends with the villain|Look for the exit|Lose three lives right away
What If?|If {P} had a theme song, it would be|Upbeat and peppy|A heroic movie score|Slow and relaxing|Silly circus music
What If?|Offered a free trip to the moon, {P} says|Blast off!|Only if family comes too|Is there a bathroom?|No thank you, ground is good
What If?|If {P} had a pause button for the world, they would|Take a nap|Finish a project|Enjoy a perfect moment|Play harmless pranks
What If?|{P} finds a treasure map in the attic. They will|Start digging today|Plan a proper expedition|Frame it on the wall|Draw a fake one for a friend
What If?|In a world with no screens, {P} would|Read piles of books|Spend all day outdoors|Invent new games|Stare hopefully at the wall
What If?|If {P} opened a shop, it would sell|Candy|Books|Plants|Very fancy socks
What If?|{P} gets to be in any movie. They choose to be|The hero|The funny friend|The villain with a cool cape|An extra eating popcorn
What If?|If {P} were a fantaserye hero, the power would come from|Swallowing a magic stone|A glowing pair of tsinelas|Lola's secret adobo|Shouting their own name very loudly [PH]
What If?|If {P} ran a sari-sari store|The sign says "Credit tomorrow"|{P} would eat half the snacks|Every kid would get a free candy|It'd be the news center of the street [PH]
What If?|If {P}'s slippers could talk, they'd say|"Where is my other half?"|"We never go anywhere fancy."|"Please, wash us."|"Best feet in town!"
Habits & Quirks|{P}'s biggest pet peeve|Loud chewing|People being late|Slow drivers|Dirty dishes in the sink
Habits & Quirks|The chore {P} hates most|Dishes|Laundry|Cleaning the bathroom|Taking out the trash
Habits & Quirks|How {P} handles a spider in the house|Squash it|Carry it outside|Call for help|Move out
Habits & Quirks|{P}'s phone battery is usually|Fully charged|Around half|Under 20 percent|Dead
Habits & Quirks|{P}'s most likely reason for running late|Lost the keys|Lost track of time|Traffic, supposedly|{P} is never late
Habits & Quirks|{P}'s worst habit|Procrastinating|Interrupting|Too much phone time|Leaving things everywhere
Habits & Quirks|{P}'s most used emoji is probably|A laughing face|A heart|A thumbs up|{P} doesn't do emoji
Habits & Quirks|{P}'s bedtime on a free Friday|Before 10|Around 11|Midnight or so|What is bedtime?
Habits & Quirks|The hardest thing for {P} to give up for a month|Coffee or tea|Sugar|Social media|TV and movies
Habits & Quirks|{P}'s secret weapon in an argument|Facts|Volume|Silence|Making everyone laugh
Habits & Quirks|{P}'s shopping style|In and out in five minutes|Browsing for hours|Online only|Came for milk, left with a tent
Habits & Quirks|{P}'s approach to a new gadget|Reads the instructions|Pushes every button|Asks someone younger|Watches a video
Habits & Quirks|{P}'s first thought in the morning|Coffee|Five more minutes|What day is it?|Let's go!
Habits & Quirks|{P}'s most-used phrase|Are we there yet?|Good enough|I'll do it later|Says who?
Habits & Quirks|{P}'s way of making the bed|Smooth, with tight corners|Pulled up, lumpy, and proud|Ignored, it's just a bed|Hopes nobody checks
Habits & Quirks|{P} at the grocery store|Reads every label|Sprints with the cart|Loses the list instantly|Wanders off to the cereal aisle
Habits & Quirks|{P}'s sleeping position|Starfish, arms and legs out|Curled up tight like a shrimp|Feet hanging off the bed|Sitting up like a meerkat
Habits & Quirks|{P} and coats|Zips up before stepping outside|Forgets it's cold until the car|Wears one, but never zipped|Asks someone else to zip it [US]
Habits & Quirks|{P} and the morning alarm|Up on the first beep|Snoozes at least three times|Turns it off without waking up|Sleeps through the whole thing
Habits & Quirks|When {P} is nervous, {P} usually|Hums a song|Cracks knuckles|Talks very fast|Makes jokes nobody asked for
Habits & Quirks|{P} and socks|Matching pairs, always|Mismatched on purpose|Who needs socks?|Ten go in the wash, one comes out
Habits & Quirks|{P} stuck on hold with the phone company|Hums along to the music|Does the dishes on speaker|Hangs up and tries again later|Gets very dramatic about it
Habits & Quirks|{P}'s favorite way to hear good news|Shouting it to the whole house|Quietly smiling and saying thanks|Calling everyone they know|Asking for it to be repeated twice
Habits & Quirks|{P}'s way of eating cereal|Crunching loudly, on purpose|Eating every last soggy bite|Sipping the milk from the bowl|Reading the box while eating
Habits & Quirks|{P} when someone says it's raining outside|Goes to look right away|Asks if they can have an umbrella|Says, I knew it|Keeps playing until it's obvious
Habits & Quirks|{P}'s way of saying good morning|A big wave from across the room|A hug first, then the words|A grumble and a thumbs up|Just a nod from under the blanket
Habits & Quirks|{P}'s bookmark is|A real bookmark|A folded corner|Whatever's nearby|Pure memory, usually wrong
Habits & Quirks|How {P} tells a story|Straight to the point|With all the voices|With three side stories|Laughs before the good part
Habits & Quirks|{P} hunting for the TV remote|Finds it in seconds|Lifts every cushion|Blames somebody|Has been sitting on it
Habits & Quirks|How {P} makes a decision|Goes with the gut|Thinks about it for days|Asks everyone|Eeny, meeny, miny, moe
Habits & Quirks|{P}'s laugh|A quiet chuckle|A giggle that won't stop|You can hear it next door|No sound, just shaking
Habits & Quirks|What {P} does with a leftover box or bag|Recycles it|Saves it, just in case|Makes something out of it|Has a box of boxes
Habits & Quirks|{P} in an elevator|Pushes the button twice|Chats with strangers|Stares at the numbers|Takes the stairs
Habits & Quirks|How {P} gets into a cold swimming pool|Big splash|One toe at a time|Needs a countdown|Holds everyone's towels
Habits & Quirks|{P} caught in the rain|Runs for cover|Has an umbrella, of course|Jumps in the puddles|Just keeps strolling
Habits & Quirks|What {P} does with a blanket|Shares it nicely|Becomes a burrito|Steals it, inch by inch|Wears it like a cape
Habits & Quirks|{P}'s face when they're trying not to laugh|Perfectly straight|Lips pressed tight|Has to look away|Already laughing
Habits & Quirks|When {P} stubs a toe, it's|Silent suffering|One loud ouch|Hopping around the room|The table's fault
Habits & Quirks|{P} waiting in a long line|Makes a new friend|Daydreams|Counts the people ahead|Switches lines and regrets it
Habits & Quirks|What {P} says to furniture after bumping into it|Sorry|Ow!|Who put that there?|Nothing. It knows what it did
Habits & Quirks|{P}'s desk, room or favorite corner|Neat as a pin|A mess, but {P} knows where|Full of little treasures|Science may find new life there
Habits & Quirks|Somebody sends {P} a very long message. {P}|Replies with an essay|Sends a thumbs up|Calls them instead|Means to answer, forgets
Habits & Quirks|When {P} tells a joke|Delivers it perfectly|Laughs before the punchline|Forgets the ending|Explains it afterward
Habits & Quirks|When assembling something from a box, {P}|Lays out every part first|Follows the steps|Skips the instructions|Ends up with extra screws
Habits & Quirks|{P} waves back at a stranger by mistake. Then they|Laugh it off|Pretend to fix their hair|Keep waving with confidence|Think about it all week
Habits & Quirks|{P}'s photo collection is mostly|Family and friends|Pets|Sunsets and flowers|Blurry accidents
Habits & Quirks|When someone else is driving, {P}|Enjoys the view|Offers helpful tips|Controls the radio|Is asleep in two minutes
Habits & Quirks|Self-checkout says "unexpected item." {P}|Calmly waits for help|Argues with the machine|Lifts everything and restarts|Switches to another lane [US]
Habits & Quirks|The video call won't unmute. {P} will|Calmly fix it|Talk anyway|Wave their arms|Hang up and try again
Habits & Quirks|{P} hums or sings the most while|In the shower|Cooking|Riding in the car|Never, they whistle
Habits & Quirks|Asked where to eat, {P} usually says|I don't care, you pick|The usual place|Let's try something new|Anywhere with fries
Habits & Quirks|{P} texts "On the way na!" That means|Really on the way|Just getting in the shower|Still picking an outfit|Still in bed, but thinking about it [PH]
Habits & Quirks|There's an ice cream tub in the freezer. {P}|Knows it's fish and doesn't fall for it|Gets fooled every single time|Is the one who put the fish there|Shakes it first, to be sure [PH]
Habits & Quirks|Asked where something is, {P}|Points with the lips|Says "There, beside the ano"|Gets up and finds it for you|Says "Use your eyes, not your mouth" [PH]
Habits & Quirks|A mountain of tsinelas at the door after a party. {P}|Finds the right pair right away|Goes home in two different ones|Lines them all up neatly|Leaves with a nicer pair, "by mistake" [PH]
Habits & Quirks|{P} sees a sign that says "Wet paint"|Walks far around it|Touches it, just to check|Leans on it before reading|Warns everyone who comes by
Food|The snack {P} can't resist|Chips|Chocolate|Cheese|Something sour or gummy
Food|If {P} could only eat one cuisine forever|Italian|Mexican|Chinese or Thai|Good old American [US]
Food|At a buffet, {P} goes straight for|The main dishes|The bread|Dessert first|A careful lap to plan it out
Food|How {P} feels about pineapple on pizza|Love it|It's fine|Absolutely not|Will argue about it for an hour
Food|A restaurant gets {P}'s order wrong. {P} will|Politely send it back|Eat it anyway|Complain only at home|End up liking it better
Food|{P}'s favorite kind of dessert|Cake|Ice cream|Pie|Cookies or brownies
Food|{P}'s most likely midnight snack|Cereal|Cold leftovers|Something sweet|Asleep by then
Food|{P}'s pizza order|Plain cheese|Pepperoni|Loaded with everything|Something weird
Food|How {P} takes coffee|Black|Cream and sugar|Basically a milkshake|No coffee, thanks
Food|The holiday food {P} waits for all year|The turkey or main dish|The sides|The pie|The leftovers [US]
Food|How spicy does {P} like it?|No spice at all|A little kick|Pretty hot|Bring the pain
Food|{P}'s favorite taco topping|Cheese|Sour cream|Hot sauce|Everything at once
Food|{P}'s pancake style|Plain, with butter and syrup|Chocolate chips folded inside|Piled high with fresh fruit|Bacon on the side, no question
Food|The lunch sandwich {P} packs|Peanut butter and jelly|Ham and cheese|Leftover pizza|Whatever is in the fridge
Food|{P}'s favorite popcorn flavor|Plain and buttery|Caramel|Cheesy|Extra salt, please
Food|The vegetable {P} would eat first|Carrot sticks|Green beans|Broccoli, somehow|Corn on the cob
Food|{P}'s favorite kind of ice pop|Cherry|Orange|Blue, no matter what it tastes like|Whatever flavor is left
Food|The birthday cake part {P} always wants|The frosting first|The middle slice|The corner piece only|Two slices, no shame
Food|{P}'s go-to breakfast cereal|Something with marshmallows|Plain, crunchy, and quiet|Whichever one has the best prize|Sugary, in a very big bowl
Food|{P} and the crust of the pizza|Eats it all, every bit|Saves the crust for last|Leaves the crust behind|Dips it in ranch, just in case
Food|{P}'s drink with dinner|Plain water|Lemonade|Milk, always|A juice box, no matter the age
Food|{P}'s rule for the last cookie|Leave it for someone else|Take it right away|Break it in half|Ask who wants it first
Food|{P}'s taste in mashed potatoes|Lumpy and rustic|Smooth and buttery|Drowned in gravy|Plain, thanks
Food|{P}'s favorite ice cream topping|Sprinkles|Hot fudge|Whipped cream|Just a plain cone, thanks
Food|{P}'s potion would taste like|Lemon|Chocolate|Cinnamon|Soup
Food|How {P} eats a sandwich|Cut in triangles|Cut in rectangles|Whole, two hands|Crusts left behind
Food|{P}'s ice cream cone plan|Neat and quick|Bites it, no fear|It's all down the sleeve|A cup and a spoon, thanks
Food|If {P}'s house were made of food|Gingerbread|Cheese|Waffles|Eaten by Tuesday
Food|How {P} eats a plate of food|Best bite last|Best bite first|One thing at a time|All mixed together
Food|{P} opens the fridge|Knows what they want|Stares for a long time|Eats standing right there|Closes it, opens it again
Food|The snack {P} would pack for the Moon|Peanut butter sandwich|Fruit|Popcorn, to watch it float|Cheese, to compare
Food|{P} at a table with only one fry left|Asks politely|Snatches it|Has been guarding it|Orders more
Food|{P}'s perfect picnic basket has mostly|Sandwiches|Fruit and cheese|Desserts|Ants, by now
Food|How {P} likes their toast|Barely warm|Golden|Very dark|Under a mountain of toppings
Food|A dish named after {P} would be|Warm and comforting|Sweet|A little spicy|Different every time
Food|{P} and the ketchup|A neat little puddle|On absolutely everything|Mustard instead|No sauce touches the food
Food|{P} gets to pick the movie snack|Buttery popcorn|Chocolate candy|Nachos|A little of everything
Food|The last slice of cake is calling. {P} will|Eat it right from the plate|Share it fairly|Save it for tomorrow|Say no, then take a bite
Food|{P}'s ice cream order|Plain vanilla|Chocolate anything|Three scoops with toppings|Whatever has the wildest name
Food|The cereal box has a prize inside. {P}|Digs for it immediately|Waits for it to pour out|Gives it to someone else|Reads the box instead
Food|At a food truck festival, {P} lines up for|Tacos|Barbecue|Fried dough|The shortest line
Food|{P}'s french fry dip of choice|Ketchup|Ranch|Mayo or fancy sauce|No dip, just fries
Food|If {P} is cooking dinner tonight, expect|Pasta|Something on the grill|Breakfast for dinner|A phone call for delivery
Food|{P}'s popcorn habit|One polite piece at a time|Giant handfuls|Gone before the movie starts|Mixes candy into it
Food|Restaurant menus make {P}|Decide in five seconds|Read every word|Order the same as last time|Ask what you're getting
Food|{P} drops a cookie on the floor. Verdict?|Five second rule|Straight in the trash|Blows on it first|The dog already decided
Food|The drink {P} reaches for on a hot day|Ice water|Lemonade|Iced tea|A giant fruity slushie
Food|There's one clean plate and it's tiny. {P}|Makes several trips|Stacks food very high|Washes a bigger one|Eats over the sink
Food|{P} at a bake sale will|Buy one brownie|Buy the whole tray|Ask for the recipe|Volunteer as taste tester
Food|Ordering at a drive-through, {P}|Knows exactly what they want|Stares at the board|Changes it three times|Forgets everyone else's order
Food|How {P} eats halo-halo|Mixes it all until it's purple soup|Eats the ube and leche flan first|Digs carefully, layer by layer|Hands the beans to someone else [PH]
Food|{P}'s sawsawan of choice|Toyo and calamansi|Vinegar with lots of garlic and chili|Bagoong, on almost anything|Banana ketchup, always [PH]
Food|{P}'s perfect silog breakfast|Tapsilog|Longsilog|Tocilog|Extra sinangag, never mind the rest [PH]
Food|At the street food cart, {P} goes for|Fishball, sweet and spicy sauce|Kwek-kwek, bright and orange|Isaw, straight off the grill|Banana cue, dessert first [PH]
Food|"Tahooo!" The taho vendor is outside. {P}|Runs out in pajamas with a cup|Asks for extra sago|Asks for extra syrup|Shouts "Tahooo!" right back [PH]
Food|How {P} eats a mango|Neat little cubes with a spoon|Right down to the seed, juice everywhere|Still green, with something salty|Only if somebody else peels it
Food|There's plenty of rice left. {P}|Goes back for seconds|Goes back for thirds, "just a little"|Saves it for fried rice tomorrow|Is full, but won't leave the table
Favorites|{P}'s favorite season|Spring|Summer|Fall|Winter [US]
Favorites|{P}'s favorite thing about Christmas|The food|Giving gifts|Getting gifts|Everyone being together
Favorites|{P}'s ideal pet|A dog|A cat|Something unusual|A plant, at most
Favorites|{P}'s ideal weather|Hot and sunny|Cool and crisp|A cozy thunderstorm|Snow
Favorites|The gift {P} would love most|Something handmade|A gadget|An experience|Cash, please
Favorites|What {P} notices first about a house|The kitchen|The view|The smell|The bookshelves
Favorites|{P}'s dream home|A beach house|A city apartment|A farm with animals|A cabin far from people
Favorites|The compliment {P} would like best|You're so funny|You're so smart|You're so kind|You look amazing
Favorites|{P}'s ideal birthday|A big party|Dinner with a few people|A trip somewhere|Pretending it isn't happening
Favorites|{P}'s favorite color family|Blues and greens|Reds and oranges|Black, gray and white|The brightest one available
Favorites|{P}'s favorite time of day|Early morning|Afternoon|Sunset|Late at night
Favorites|The music {P} turns up in the car|Oldies|Pop|Rock|Country or hip hop
Favorites|{P}'s favorite animal|Dolphins|Elephants|Owls|Sloths
Favorites|{P}'s favorite number|Seven|Thirteen|Zero|Infinity
Favorites|{P}'s favorite day of the week|Saturday|Friday|Monday, weirdly|Every single one
Favorites|{P}'s favorite place to read|Bed|A cozy chair|Outside under a tree|Anywhere with a flashlight
Favorites|{P}'s favorite bedtime story|A silly one with animal voices|A funny rhyming one|A long one with a big plot|Whichever one is shortest
Favorites|{P}'s favorite shape|Circle|Square|Triangle|Star
Favorites|{P}'s favorite pajamas|A fuzzy onesie|An old T-shirt|A matching set|Whatever is clean
Favorites|{P}'s favorite place on a sunny day|The backyard|The park|The beach|Inside, near the air conditioning
Favorites|{P}'s favorite toy when little|A stuffed animal|Building blocks|A toy car|A big cardboard box
Favorites|{P}'s favorite bird|Penguin|Parrot|Robin|Pigeon, honestly
Favorites|{P}'s favorite flower|Sunflowers|Roses|Daisies|Dandelions, technically weeds
Favorites|{P}'s favorite hot drink|Hot chocolate|Apple cider|Tea with honey|Warm milk before bed
Favorites|{P}'s favorite kind of story|Adventure|Mystery|Funny|True ones about the family
Favorites|The sound {P} likes best|Ocean waves|Birds in the morning|A crackling fire|Total silence
Favorites|{P}'s favorite spot in the house|The couch|The kitchen|Their own bed|Wherever nobody can find them
Favorites|The storybook creature {P} likes best|Dragon|Unicorn|Mermaid|The big friendly giant
Favorites|{P}'s favorite thing in the night sky|The full moon|Shooting stars|Finding the Big Dipper|The inside of their eyelids
Favorites|The costume box is open. {P} takes|The crown|The pirate hat|The feather boa|All of it at once
Favorites|What {P} would collect|Rocks and shells|Books|Tiny figurines|Other people's pens
Favorites|{P}'s favorite kind of shoes|Sneakers|Boots|Slippers|None at all
Favorites|The museum piece {P} would sneak home|A suit of armor|A dinosaur bone|A golden crown|The bench, it's so comfy
Favorites|The small thing that makes {P}'s day|A hug|Hearing their favorite song|Finding money in a pocket|Popping bubble wrap
Favorites|{P}'s favorite part of a parade|The marching band|The floats|The flying candy|Leaving before the traffic
Favorites|{P}'s favorite kind of joke|Knock-knock|Terrible puns|Long ones with a twist|Their own
Favorites|The instrument {P} would love to play|Piano|Drums|Guitar|Kazoo
Favorites|The word {P} loves to hear|Dinner!|Congratulations|Vacation|Canceled
Favorites|{P}'s favorite kind of movie ending|Happily ever after|A shocking twist|A big funny finale|Any ending, finally
Favorites|The gadget {P} would hate to lose|Phone|Headphones|TV remote|The electric can opener
Favorites|{P}'s favorite kind of weekend outing|The zoo|A farmers market|The library|A yard sale treasure hunt [US]
Favorites|The movie character {P} would want as a buddy|A wise wizard|A talking animal|A brave superhero|A goofy robot
Favorites|The blanket {P} would choose|A giant fluffy one|A handmade quilt|One with sleeves|Whichever one you're using
Favorites|The smell {P} loves most|Fresh cookies|Rain|Cut grass|A brand new box of crayons
Favorites|Which would {P} happily watch all afternoon?|Cartoons|Baking contests|Nature shows|Home makeovers
Favorites|{P}'s favorite ride at the fair|The Ferris wheel|Bumper cars|The merry-go-round|The one that spins too fast
Favorites|{P}'s favorite kind of mail|A handwritten card|A surprise package|A postcard from far away|A catalog to circle things in
Favorites|The school subject {P} enjoys most|Math|Art|Science|Lunch
Favorites|On a rainy day, {P}'s first choice is|A movie marathon|A good book|A puzzle or game|Splashing in puddles
Favorites|The creature from Lola's stories {P} would like to meet|The kapre, up in his tree|The tikbalang, for a ride|A diwata, for a wish|A duwende, small but bossy [PH]
Favorites|The ulam that makes {P} run to the table|Sinigang, extra sour|Adobo, even better the next day|Kare-kare with bagoong|Crispy fried chicken [PH]
Favorites|The kind of OPM {P} turns up loud|Love songs that hurt a little|Pinoy rock from the '90s|P-pop, with all the steps|Novelty songs from Lolo's radio [PH]
Favorites|{P}'s favorite part of a Filipino school day|Flag ceremony, hand on heart|Recess, and the baon|Being the teacher's helper|The bell when it's time to go home [PH]
Favorites|{P}'s favorite button on the remote|Volume up|Mute|Next episode|Off, it's bedtime
Family & Friends|{P}'s role in the family|The planner|The comedian|The peacemaker|The troublemaker
Family & Friends|What {P} does at family gatherings|Cooks or helps in the kitchen|Tells the old stories|Plays with kids or pets|Falls asleep on the couch
Family & Friends|How {P} answers a phone call|Picks up right away|Lets it ring, then texts|Voicemail forever|Puts it on speaker for everyone
Family & Friends|{P}'s texting style|One word|Whole paragraphs|All emoji and GIFs|Replies three days later
Family & Friends|The favor {P} is best at|Giving a ride|Fixing something|Listening|Lending money
Family & Friends|What {P} would be famous for in the family|A legendary story|A signature dish|Being always right|A terrible sense of direction
Family & Friends|How {P} shows love|Hugs|Food|Teasing|Doing things for people
Family & Friends|When someone has a secret, {P}|Takes it to the grave|Tells just one person|Accidentally spills it|Already knew
Family & Friends|In the group chat, {P} is|The one who starts it|The one who sends memes|The silent reader|The one who muted it
Family & Friends|{P}'s advice is usually|Wise|Funny|Unasked for|Do as I say, not as I do
Family & Friends|{P}'s job at family game night|Keeps score|Makes up brand new rules|Cheats a little, for fun|Falls asleep halfway through
Family & Friends|{P} and sharing the TV remote|Shares it fairly|Guards it closely|Hands it over right away|Forgets it was in their hand
Family & Friends|{P}'s favorite family tradition|Pancakes on Saturday|Bedtime stories|Board games after dinner|Silly songs in the car
Family & Friends|{P}'s best quality as a listener|Patient|Funny in all the right places|Quiet and calm|Remembers every detail
Family & Friends|{P} on a family walk|Leads the way|Lags behind the group|Stops to check every rock|Carries the water bottle
Family & Friends|{P} opening birthday presents|Opens them very slowly|Tears the paper everywhere|Saves the wrapping paper|Reads the gift tag first
Family & Friends|{P} on a long car ride with everyone|Navigator with the map|DJ for the playlist|Snack captain|Sleeping passenger
Family & Friends|{P} at the family dinner table|Asks to be excused early|Tells the longest story|Sneaks food to the dog|Passes the rolls to everyone
Family & Friends|If the family were a band, {P} would be|Lead singer|On drums|Shaking a tambourine|Selling the T-shirts
Family & Friends|How {P} says goodbye|A quick wave|Hugs for everybody|Another hour at the door|Vanishes without a word
Family & Friends|What {P} would whisper to you in a quiet place|Something sweet|A joke|I'm hungry|Nothing. {P} can't whisper
Family & Friends|The family would send {P} to make peace with|A dragon|A grumpy neighbor|A toddler at bedtime|The goose at the pond
Family & Friends|{P}'s hugs are|Quick|Long and warm|Bone-crushing|More of a pat on the back
Family & Friends|What {P} would teach the little ones|How to bake|How to fix things|How to be brave|How to make silly noises
Family & Friends|What people come to {P} for|Advice|A laugh|A hug|The good snacks
Family & Friends|In the family escape room, {P} would|Solve it all|Give the orders|Find a clue and sit on it|Try pulling the door
Family & Friends|{P} on a team is|The captain|The cheerleader|The secret weapon|The mascot
Family & Friends|{P} hears a funny story for the tenth time|Laughs like it's new|Smiles politely|Finishes it for them|{P} is the one telling it
Family & Friends|Something breaks in the next room. {P}|Runs to help|Yells "Everybody OK?"|Yells "It wasn't me!"|It was {P}
Family & Friends|The family crest {P} designs would show|A lion|A big tree|A pizza|{P}, waving
Family & Friends|How {P} picks a movie for the whole family|Everybody votes|An old favorite|{P} decides, end of story|Scrolls until bedtime
Family & Friends|{P} looking at old family photos|Gets misty-eyed|Laughs at the hair|Knows everybody's name|Asks for one to be burned
Family & Friends|When a relative needs tech help, {P}|Fixes it in seconds|Tries turning it off and on|Looks it up secretly|Is the one who needs help
Family & Friends|In a family photo, {P} is usually|Smiling perfectly|Blinking|Making a silly face|Behind the camera
Family & Friends|A friend is feeling blue. {P} brings|A listening ear|Treats|Bad jokes on purpose|A full plan of action
Family & Friends|When company is coming in ten minutes, {P}|Cleans like a tornado|Stuffs things in closets|Lights a candle|Stays perfectly calm
Family & Friends|{P}'s way of settling an argument|Talk it out|Rock paper scissors|Look up the answer|Offer everyone dessert
Family & Friends|At a party full of new people, {P}|Meets absolutely everyone|Sticks with one friend|Finds the dog|Helps clean up to stay busy
Family & Friends|A relative starts showing vacation slides. {P}|Asks great questions|Makes funny comments|Sneaks more snacks|Dozes off by slide three
Family & Friends|Asked to make a toast, {P}|Speaks from the heart|Keeps it to five words|Gets a little teary|Goes on until the food's cold
Family & Friends|{P}'s move when someone else is telling a story|Listens closely|Adds missing details|Guesses the ending|Has one even better
Family & Friends|Helping a friend move furniture, {P}|Carries the heavy stuff|Directs traffic|Packs the fragile things|Tests out the couch
Family & Friends|{P}'s birthday present wrapping skills|Crisp corners and ribbon|Gets the job done|A gift bag, every time|Mostly tape
Family & Friends|With little kids around, {P} becomes|The storyteller|The horsey ride|The rule keeper|The biggest kid of all
Family & Friends|When plans get canceled, {P} tells friends|Aww, let's reschedule|No worries!|Secretly, hooray|Come over here instead
Family & Friends|{P} gets a gift they don't like. Their face says|Wow, I love it!|Interesting...|A very brave smile|Do you have the receipt?
Family & Friends|The titas are asking nosy questions again. {P}|Answers all of them cheerfully|Changes the subject to food|Runs to help in the kitchen|Is the one asking the questions [PH]
Family & Friends|The party is over and it's time to pack leftovers. {P}|Brought their own containers|Says "No, thanks" three times, then yes|Packs a bag for every guest|Checks first if there's lechon left [PH]
Family & Friends|{P} in the family group chat at 6 a.m.|Sends a "Good morning" with roses|Sends breakfast photos|Asks who's up for lunch today|Is asleep, 87 messages unread [PH]
Family & Friends|{P} gets a new Filipino nickname. It's|A doubled one, like Ting-Ting|A mix of Lolo's and Lola's names|A food, like Siopao or Tocino|Just "Bunso," at any age [PH]
Family & Friends|The whole family gets matching T-shirts. {P}|Designed them|Wears it all week|Wears it under a jacket|Asks for a bigger one, to sleep in
Holidays|{P}'s Halloween costume style|Last-minute bedsheet ghost|Something homemade and elaborate|Store-bought and proud of it|Refuses to dress up, hands out candy
Holidays|The Thanksgiving dish {P} volunteers to bring|Rolls from the bakery|A pie nobody asked for|Green bean casserole|The cooler full of drinks [US]
Holidays|{P}'s New Year's Eve plan|Asleep by 9:30|A big party downtown|Fireworks on the porch|Counting down in pajamas
Holidays|{P}'s favorite part of the Fourth of July|The fireworks|The hot dogs|The parade|The first swim of the year [US]
Holidays|{P}'s Valentine's Day tradition|Chocolates for everyone|Cards for the whole class|Pizza and a movie|Quietly eating the leftover candy
Holidays|The Easter basket {P} would fill|Chocolate eggs|Jelly beans|Something with a big bow|Whatever is left in the pantry [US]
Holidays|{P}'s favorite Halloween candy|Chocolate bars|Gummy worms|Peanut butter cups|Those tiny boxes of raisins [US]
Holidays|{P}'s Thanksgiving nap spot|The recliner|The couch|Under the dining table|Anywhere near the pie [US]
Holidays|On Halloween night, {P} would most likely be|Handing out candy|Trick-or-treating in a big group|Watching scary movies|In bed by eight
Holidays|{P}'s Christmas morning style|Up before anyone else|Sleeping in, then coffee|One gift at a time, very slowly|Breakfast in pajamas, no hurry
Holidays|On the day after Thanksgiving, {P} is|Shopping before sunrise|Eating leftovers for breakfast|Watching a parade replay|Still asleep at noon [US]
Holidays|{P}'s most likely holiday disaster|Burning the rolls|Losing track of the gifts|Forgetting the cranberry sauce|Hiding in the pantry [US]
Holidays|The holiday lights {P} would put up|Plain white and twinkly|Every color at once|Blinking, wild and loud|A single string, sadly
Holidays|The holiday movie {P} watches every year|A cartoon classic|A cozy romance|An action movie with explosions|One with a talking snowman
Holidays|The holiday {P} would celebrate on the moon|Halloween|Thanksgiving|Somebody's birthday|All of them at once [US]
Holidays|{P}'s favorite holiday cookie|Gingerbread people|Sugar cookies with sprinkles|Peanut butter blossoms|Burnt on the bottom, eaten anyway [US]
Holidays|In Santa's workshop, {P} would be|Building toys|Wrapping|Feeding the reindeer|Testing the cookies
Holidays|{P} finds a present with their name on it, a week early|Waits like an angel|Shakes it gently|Peeks and rewraps it|Practices a surprised face
Holidays|{P} on Christmas Eve|Too excited to sleep|Still wrapping|Listening for hooves|Asleep by eight
Holidays|Which Halloween candy {P} trades away|Anything sour|Anything with coconut|Licorice|None. Hands off [US]
Holidays|{P}'s job at Thanksgiving|Cooking|Setting the table|Taste testing|Starting the nap [US]
Holidays|{P}'s New Year's resolution lasts|All year|Until February|About three days|{P} doesn't make them
Holidays|At midnight on New Year's Eve, {P} is|Counting down loudly|Hugging everyone|Banging pots and pans|Snoring
Holidays|When the fireworks start, {P}|Oohs and aahs|Waves a sparkler|Keeps the dog calm|Covers both ears
Holidays|{P} on April Fools' Day|Master prankster|Falls for everything|Trusts nobody|Forgets what day it is
Holidays|{P} on an egg hunt|Fast and fierce|Helps the little ones|Finds last year's egg|Eats while hunting
Holidays|How early {P} is ready for holiday music|All year round|The day after Halloween|After Thanksgiving|December 24, at most [US]
Holidays|The ornament {P} loves most is|The oldest one|The sparkliest one|One a child made|The one the cat broke
Holidays|If {P} got a gift they already have|Acts delighted|Says so, kindly|Now there are two. Great!|Gives it back next year
Holidays|{P} building a gingerbread house|Follows the plan|Too much frosting|Uses it all for the roof|Eats the front door
Holidays|What {P} would leave out for Santa|Cookies and milk|A thank-you note|Carrots for the reindeer|A list of corrections
Holidays|A holiday invented by {P} would be all about|Pajamas|Pancakes|Pets|Peace and quiet
Holidays|{P} and an ugly holiday sweater|Has several|Wears it for the photo|Only if it lights up|What do you mean, ugly? [US]
Holidays|{P}'s holiday decorating style|Tasteful and simple|Every light in the store|Homemade crafts|Still up from last year
Holidays|When does {P} start holiday shopping?|Summer|Early November|The week of|The gas station, last minute
Holidays|Stockings are stuffed! What does {P} dig for first?|Candy|Tiny toys|The orange in the toe|Whatever is in yours [US]
Holidays|{P} has a secret present hidden. Where?|Back of the closet|Under the bed|Somewhere so good it's lost|In plain sight with a blanket
Holidays|After the big holiday meal, {P} will|Take a nap|Go for a walk|Help with dishes|Go back for seconds
Holidays|Someone hands {P} a lit sparkler. {P}|Writes their name in the air|Holds it at arm's length|Hands them out to everyone|Prefers to clap from the porch
Holidays|{P} finds a rock-hard jelly bean from last spring|Eats it anyway|Tosses it|Saves it as a relic|Offers it to a friend [US]
Holidays|When carols start playing, {P}|Belts out every word|Hums along|Makes up new lyrics|Asks if it's too early
Holidays|Carving pumpkins, {P} makes|A classic toothy grin|A detailed masterpiece|A lopsided surprise|A big mess, then gives up [US]
Holidays|The turkey is running two hours late. {P}|Puts out appetizers|Keeps peeking in the oven|Starts a card game|Eats pie first [US]
Holidays|Trick-or-treat candy rules: {P} will|Ration it for months|Trade for favorites|Eat it all in one night|Collect a parent tax [US]
Holidays|The gift exchange has one great prize. {P}|Steals it without mercy|Lets someone else enjoy it|Plots a clever trade|Ends up with a candle [US]
Holidays|Hanging the outdoor lights, {P}|Plans it like an engineer|Wings it|Untangles for an hour|Holds the ladder and watches
Holidays|The holiday {P} would make twice a year|Christmas|Halloween|Thanksgiving|Their own birthday [US]
Holidays|A fruitcake arrives at the door. {P} will|Happily have a slice|Regift it|Use it as a doorstop|Ask what exactly it is
Holidays|Guessing what's in a wrapped box, {P} is|Always right|Way off|A sneaky peeker|Determined to be surprised
Holidays|The first snow arrives. {P} will|Rush outside|Make hot cocoa|Take photos from the window|Start counting days to spring [US]
Holidays|It's September 1. {P}|Is already playing Christmas songs|Has the tree up by dinner|Says it's too early, then hums along|Starts listing who owes them a gift [PH]
Holidays|Nine mornings of simbang gabi. {P}|Completes all nine|Makes it to three, tops|Goes on the last one and looks proud|Is really there for the bibingka [PH]
Holidays|{P}'s order at the stall after simbang gabi|Bibingka with extra salted egg|Puto bumbong with lots of coconut|Hot salabat for the cold morning|One of everything, to go [PH]
Holidays|At noche buena, {P}'s plate fills up first with|Hamon and queso de bola|Sweet spaghetti with hotdogs|Lumpiang shanghai, a whole tower|Fruit salad, before any real food [PH]
Holidays|Monito-monita theme: "something soft." {P} brings|A fluffy pillow|A good morning towel|A bag of marshmallows|Fresh pandesal, still warm [PH]
Holidays|{P} gets a mug at monito-monita, again|Loves it anyway|Adds it to the mug collection|Wraps it up for next year|Gave a mug too, so it's fair [PH]
Holidays|In a caroling group, {P} is the one who|Shakes the bottle cap tambourine|Sings loudest and knows half the words|Holds the money can very seriously|Runs first when the dog barks [PH]
Holidays|Christmas Day, and the inaanaks are at the gate. {P}|Has crisp new bills ready|Hands out candy and big hugs|Asks each one to sing first|Is suddenly "not home" [PH]
Holidays|The parol {P} makes for the school contest|Capiz, fancy enough for a museum|Bamboo and papel de hapon, a classic|All recycled straws and bottles|Secretly made by the whole family [PH]
Holidays|{P}'s noisemaker on New Year's Eve|The longest torotot on the street|Lola's best kaldero and a ladle|Cans tied behind a bike|Just screaming, it's free [PH]
Holidays|There must be 12 round fruits for New Year. {P}|Finds all 12 at the palengke|Counts one bunch of grapes as 12|Adds a basketball to the table|Eats number 7 before midnight [PH]
Holidays|{P}'s lucky outfit for media noche|Polka dots from head to toe|Pajamas, but round buttons count|Red, with pockets full of coins|Whatever is clean on December 31 [PH]
Holidays|On the day of the town fiesta, {P}|Eats at five different houses|Cooks for a hundred visitors|Follows the marching band around|Naps between lunch and more lunch [PH]
Holidays|In the Santacruzan parade, {P} would be|Reyna Elena, waving like a star|The escort sweating in a barong|Holding up the flower arch|Taking 400 photos from the side [PH]
Holidays|When the family spends Undas at the cemetery, {P}|Brings enough food for three families|Makes a ball out of candle wax|Tells the ghost stories|Gets lost looking for the right row [PH]
Holidays|Everyone must dance at the Christmas party. {P}|Is the choreographer|Is front and center, big smile|Hides in the back row|Learned the steps five minutes ago [PH]
Holidays|Jose Mari Chan starts playing at the mall. {P}|Sings along, every single word|Gets goosebumps, it's Christmas!|Suddenly remembers the gift list|Checks the calendar: it's still August [PH]
Holidays|The fiesta game {P} would win|Palosebo, right to the top|Sack race, by a mile|Hitting the palayok blindfolded|Pabitin, thanks to long arms [PH]
Holidays|At Sinulog or Ati-Atihan, you'd find {P}|Dancing in the street all day|Covered in face paint|Hunting for lechon|Watching from a window with a fan [PH]
Holidays|It's the Holy Week long weekend. {P} is|At the beach with everybody else|Home in the quiet, empty city|In the province with the lolas|Still stuck in the traffic going out [PH]
Holidays|It's January and there's still queso de bola. {P}|Puts it in the pandesal|Bakes it into ensaymada|Rolls it across the floor|Eats it plain, slice by slice [PH]
Holidays|{P}'s part in the Buwan ng Wika program|Reciting a very dramatic poem|Dancing tinikling without a scratch|Modeling the barong or baro't saya|Bringing the kakanin [PH]
Holidays|Waiting for noche buena at midnight, {P}|Is wide awake and playing cards|Falls asleep at ten on the sofa|Keeps "tasting" the hamon|Asks what time it is every five minutes [PH]
Holidays|Christmas Day means film festival movies. {P} picks|The silly comedy|The horror one, on Christmas!|The family drama, tissues ready|Whichever has the shortest line [PH]
Holidays|In the Philippines, kids jump at midnight on New Year to grow taller. {P} would|Jump the highest of all|Jump from the sofa for extra inches|Jump while holding a snack|Say "I'm tall enough" and sit
Holidays|On the holiday video call with faraway family, {P}|Shows only a forehead|Passes the phone to everyone|Talks loud enough to skip the phone|Gives a tour of all the food
Holidays|The camera timer is set for the holiday photo. {P}|Sets it, then sprints|Blinks every time|Asks for "one more, wacky!"|Is still chewing
Holidays|Time to open gifts. {P} and the wrapping paper|Folds it to use again|Makes a giant paper ball|Wears the ribbons|Still hasn't torn theirs, too pretty
Holidays|In a secret gift swap, {P}|Never gets found out|Tells someone within an hour|Leaves way too many clues|Forgets whose name they picked
Holidays|{P} hosts the holiday party. The guests remember|The mountain of food|The games with silly prizes|The music, very loud|Being sent home with leftovers
Brave or Chicken?|{P} would rather|Ride the roller coaster twice|Eat a worm on a dare|Sing a solo in front of everyone|Stay home with a good book
Brave or Chicken?|When the lights go out, {P}|Grabs a flashlight and goes looking|Yells for help from the couch|Starts telling ghost stories|Keeps doing their thing
Brave or Chicken?|{P}'s bravest move on the playground|Going down the tallest slide|Hanging upside down from the bars|Jumping off the highest platform|Sitting on the swings all day
Brave or Chicken?|At the top of a big drop ride, {P}|Keeps eyes wide open the whole time|Screams the whole time|Closes eyes until it's over|Refuses to get on in the first place
Brave or Chicken?|{P} spots a snake on the trail|Takes a photo from far away|Walks wide around it|Freezes, then keeps walking|Asks the person behind to deal with it
Brave or Chicken?|{P} walks onstage in front of a crowd|Waves to everyone right away|Forgets all the words, then laughs|Does a silly dance instead|Gets shaky, but finishes strong
Brave or Chicken?|A mouse runs across the kitchen floor, and {P}|Hops up onto a chair|Grabs a broom|Stays calm and tracks where it went|Screams and shuts the door
Brave or Chicken?|The scariest movie {P} will watch|Anything with zombies|Something with friendly ghosts|A mystery with a twist|Only cartoons, thank you
Brave or Chicken?|Facing a big pile of leaves, {P}|Dives in headfirst|Jumps in with a big yell|Tests the depth with one foot|Stands at the edge and admires it [US]
Brave or Chicken?|Asked to climb the tall tree, {P}|Climbs to the very top|Climbs halfway, then waves|Asks for a ladder|Happily supervises from the ground
Brave or Chicken?|A weird noise in the night. {P}|Goes to look|Sends somebody else|Hides under the blanket|Snores right through it
Brave or Chicken?|One night in a haunted house. {P} would|Go ghost hunting|Stay awake all night|Leave after ten minutes|Ask the ghost to keep it down
Brave or Chicken?|A bear walks into the campsite. {P}|Stays perfectly calm|Climbs on the picnic table|Is already in the car|Tells it to wipe its paws
Brave or Chicken?|On a wobbly rope bridge, {P}|Skips across|Stares straight ahead|Crawls|Makes it wobble more
Brave or Chicken?|The magician needs a volunteer. {P}|Is already on stage|Raises a hand, slowly|Points at somebody else|Slides under the seat
Brave or Chicken?|{P} on ice skates for the first time|Zooms right off|Hugs the wall|Holds two people's hands|Guards the hot chocolate
Brave or Chicken?|There's a dark cave. {P} goes in|First, with a flashlight|In the middle of the group|If somebody holds on|When it has a gift shop
Brave or Chicken?|{P} has to sing a solo right now|Finally!|Fine, one verse|Only if everybody joins in|Suddenly has a sore throat
Brave or Chicken?|The biggest waterslide in the park. {P}|Goes five times|Once, for the photo|Climbs up, walks back down|Lazy river, please
Brave or Chicken?|A goose is chasing {P}. {P}|Stands their ground|Runs like the wind|Throws bread and hopes|Honks back
Brave or Chicken?|A free ticket on the first flight to Mars. {P} says|When do we leave?|After you|Is there a return ticket?|Is there a bathroom?
Brave or Chicken?|The hottest pepper in the world. {P}|Eats it whole|Licks it|Needs milk just looking at it|Puts it in someone's sandwich
Brave or Chicken?|{P} letting a friend cut their hair|Sure, go wild|Just a tiny trim|Only with a hat ready|Never, ever again
Brave or Chicken?|Thunder shakes the windows. {P}|Goes out to watch|Counts the seconds|Hides with the dog|Didn't even notice
Brave or Chicken?|Swimming with sharks, {P} would be|Petting one|Safe inside the cage|On the boat with a camera|In a different state
Brave or Chicken?|The emperor has no clothes on. {P}|Says it out loud|Whispers it to a friend|Hands him a towel|Says "Lovely colors!"
Brave or Chicken?|A bee flies into the car. {P}|Calmly opens a window|Freezes like a statue|Flails and squeals|Demands to pull over
Brave or Chicken?|The diving board is very tall. {P} decides to|Cannonball|Do a fancy flip|Think it over all afternoon|Climb back down the ladder
Brave or Chicken?|Fake skeletons jump out at {P}, who|Laughs right at them|Screams, then laughs|Clings to someone's shirt|Turns around and leaves
Brave or Chicken?|Someone offers {P} a friendly snake to hold|Sure, around the neck|One finger pat|Takes a photo from afar|Is already in the parking lot
Brave or Chicken?|{P} enters a super hot chili contest. Then what?|Wins the trophy|Quits after one drop|Cries but keeps going|Asks for plain noodles
Brave or Chicken?|{P} spots a tiny lizard in the bathroom. Plan?|Catch it gently|Give it a name|Stand on the tub|Never use that room again
Brave or Chicken?|Ziplining over a canyon sounds to {P} like|The best day ever|Scary but worth it|A fun thing to watch|A hard no
Brave or Chicken?|Time for a shot at the doctor. {P}|Doesn't even blink|Looks away|Asks a hundred questions|Needs a sticker immediately
Brave or Chicken?|Trying a food with tentacles, {P} would|Ask for seconds|Try one bite|Poke it with a fork|Hide it in a napkin
Brave or Chicken?|{P} has to ask a stranger for directions|Easy, they love chatting|Rehearses first|Sends someone else|Would rather stay lost
Brave or Chicken?|Riding a horse for the first time, {P}|Yells giddy up|Sits very still|Talks sweetly to the horse|Stays with the pony rides
Brave or Chicken?|A glass floor at the top of a tower? {P} will|Jump on it|Step out slowly|Look only at the ceiling|Hug the nearest wall
Brave or Chicken?|Who checks under the bed? {P} says|I've got this|Let's go together|Send in the cat|What bed? I sleep on top
Brave or Chicken?|The ipis can fly! {P}|Takes aim with one tsinelas|Leaves the house to the ipis|Stands on a chair and screams|Catches it calmly with a tabo [PH]
Brave or Chicken?|Someone hands {P} a warm balut|Slurps, salts and finishes it|Eats it with both eyes shut|Only drinks the soup|Passes it on, very politely [PH]
Brave or Chicken?|Walking past a big old balete tree at night, {P}|Whispers "Tabi-tabi po"|Runs and doesn't look back|Tells everyone who lives in it|Stops for a selfie [PH; PG]
Brave or Chicken?|The neighbor's rooster is staring at {P}. {P}|Stares right back|Crosses the street|Offers it some rice|Crows first
If They Were a...|If {P} were a kind of sandwich|Peanut butter and jelly|Grilled cheese|Turkey on rye|An ice cream sandwich
If They Were a...|If {P} were a kind of dinosaur|A T. rex|A Triceratops|A friendly brontosaurus|A stegosaurus with a big plate
If They Were a...|If {P} were a kind of hat|A baseball cap|A cowboy hat|A party hat|A woolly beanie
If They Were a...|If {P} were a kind of musical instrument|Drums|A ukulele|A kazoo|A tuba
If They Were a...|If {P} were a kind of tree|An oak|A pine|A palm|A willow
If They Were a...|If {P} were a kind of board game|Checkers|A candy-colored race game|A jigsaw puzzle|A very wiggly game of Twister
If They Were a...|If {P} were a kind of planet|Jupiter, big and loud|Saturn, with rings|Mars, red and adventurous|Earth, obviously
If They Were a...|If {P} were a kind of pet|A puppy|A hamster|A goldfish|A parrot that repeats everything
If They Were a...|If {P} were a kind of zoo animal|A lion|A sloth|A penguin|A monkey swinging around
If They Were a...|If {P} were a kind of shoe|Sneakers|Rain boots|Sandals|Fuzzy slippers
If They Were a...|If {P} were a kind of cloud|Fluffy and round|Gray and drizzly|Thin and wispy|Shaped like a dragon
If They Were a...|If {P} were a kind of sport|Soccer|Swimming|Gymnastics|Bowling
If They Were a...|If {P} were a kind of ice cream flavor|Vanilla|Chocolate chip|Mint chip|Bubblegum
If They Were a...|If {P} were a clock|A grandfather clock|A cuckoo clock|A very loud alarm|Always ten minutes off
If They Were a...|If {P} were a slice of cake|Rich chocolate|Classic vanilla|Bright rainbow layers|The one with a bite missing
If They Were a...|If {P} were a piece of furniture|A comfy armchair|A sturdy table|A rocking chair|A bed, never made
If They Were a...|If {P} were a kind of light|A cozy candle|A disco ball|A lighthouse|A flashlight, sometimes on
If They Were a...|If {P} were a treasure|A chest of gold|A mysterious old map|One perfect seashell|A very shiny button
If They Were a...|If {P} were a cookie|Chocolate chip|Oatmeal raisin|Fancy, with sprinkles|The one that fell apart
If They Were a...|If {P} were a plant|A sunflower|A mighty oak|A cactus with a flower|The one nobody can kill
If They Were a...|If {P} were a magic object|A crystal ball|A flying carpet|A magic wand|A lamp with a sleepy genie
If They Were a...|If {P} were a punctuation mark|An exclamation point!|A question mark?|A calm little period.|Dot, dot, dot...
If They Were a...|If {P} were a kind of door|Always wide open|A squeaky old one|A secret one, behind books|A revolving one
If They Were a...|If {P} were a jungle creature|A clever monkey|A graceful jaguar|A colorful frog|A sloth, hanging in there
If They Were a...|If {P} were a cartoon sound effect|Boing!|Zoom!|Ta-da!|Zzzzzz
If They Were a...|If {P} were a body of water|A calm lake|A wild river|The deep blue sea|A puddle kids love
If They Were a...|If {P} were a tool|A hammer|A measuring tape|Duct tape|The one nobody can find
If They Were a...|If {P} were a road sign|Full speed ahead|Slow down, enjoy the view|Scenic route|Beware of falling rocks
If They Were a...|If {P} were a reindeer on Santa's team|In front, leading|In the middle, chatting|At the back, steady|Asking to stop for a bathroom
If They Were a...|If {P} were a balloon|A big red one|A funny balloon animal|One full of water|Already halfway to the clouds
If They Were a...|If {P} were a book on the shelf|A thrilling adventure|A joke book|A cookbook with stains|An encyclopedia, A to Z
If They Were a...|If {P} were a board game piece|The race car|The top hat|The little dog|The one lost under the couch
If They Were a...|If {P} were a phone notification|A cheerful ding|A polite buzz|A loud alarm|Low battery warning
If They Were a...|If {P} were a channel on TV|The cooking channel|Nonstop sports|Nature documentaries|Cartoons all day
If They Were a...|If {P} were a kind of party|A backyard barbecue|A fancy tea party|A dance party|A pajama party
If They Were a...|If {P} were a video game character|The fearless hero|The helpful sidekick|The shopkeeper with tips|The one bouncing off walls
If They Were a...|If {P} were something growing in the garden|A tall sunflower|A sweet strawberry|A prickly cactus|A zucchini taking over
If They Were a...|If {P} were something in a backpack|A trusty water bottle|A secret candy stash|A first aid kit|A mystery crumb
If They Were a...|If {P} were a crayon color|Sunshine yellow|Calm sky blue|Fire engine red|Glitter, the loud one
If They Were a...|If {P} were a kitchen smell|Fresh bread|Cinnamon rolls|Sizzling garlic|Slightly burnt popcorn
If They Were a...|If {P} were a snack food|A crunchy pretzel|A soft warm cookie|A bag of spicy chips|A healthy carrot, allegedly
If They Were a...|If {P} were a room in a house|The warm kitchen|The comfy den|The busy playroom|The mysterious attic
If They Were a...|If {P} were a kind of boat|A speedy jet ski|A peaceful canoe|A pirate ship|A giant inflatable duck
If They Were a...|If {P} were a sea creature|A playful dolphin|A slow wise turtle|A shy hermit crab|An octopus doing eight things
If They Were a...|If {P} were a month of the year|Cozy December|Fresh April|Sizzling July|Spooky October [US]
If They Were a...|If {P} were a jeepney decoration|The shiny horse on the hood|The sign with all the family names|The colorful lights inside|The horn that plays a whole song [PH]
If They Were a...|If {P} were a merienda|Turon, crunchy outside, sweet inside|Pancit, long and good for sharing|Champorado with tuyo, a surprise|Ginataan, warm and full of everything [PH]
If They Were a...|If {P} were something sold at a sari-sari store|A sachet of 3-in-1 coffee|Candy, given as your change|Ice, ready for any party|A mosquito coil, quiet but useful [PH]
If They Were a...|If {P} were a Filipino fruit|Mango, everybody's favorite|Durian, unforgettable|Calamansi, small but powerful|Rambutan, wild hair and very sweet [PH]
If They Were a...|If {P} were an umbrella|Huge, with room for everyone|Tiny, but always in the bag|Flips inside out in the wind|The one always left on the bus`,
  l => {
    const [cat, q, ...opts] = l.split('|');
    return { cat, q, opts };
  },
  x => x.q
);
