const labels = require('./labels');
// question | sneaky twin [label]: answers should overlap enough to be believable. Either side can be the "real" one.
module.exports = labels.lines(
  `How many slices of pizza could you eat in one sitting?|How many cookies could you eat in one sitting?
What would you grab first if the house was on fire?|What would you take to a desert island? [PG]
What's a great gift for a grandparent?|What's a great gift for a teenager?
What's the best pizza topping?|What's a good thing to put in a salad?
Name an animal that would make a terrible pet.|Name an animal you'd love to have as a pet.
How many hours of sleep do you need?|How many hours could you go without your phone?
What's a chore you hate?|What's a chore you secretly don't mind?
Name a famous person you'd invite to dinner.|Name a famous person you'd want as president.
What's something you'd say to a dog?|What's something you'd say to a baby?
Name something people do at Christmas.|Name something people do on a birthday.
What's a good name for a cat?|What's a good name for a boat?
What's something you'd bring to the beach?|What's something you'd bring camping?
What's the worst thing to step on barefoot?|What's the worst thing to sit on?
How old were you when you had your first crush?|How old is too old to trick-or-treat? [PG-13]
Name a food you'd eat every day.|Name a food you hated as a kid.
What would you buy first if you won the lottery?|What would you buy with a surprise $1,000?
Name something that is always sticky.|Name something that always smells bad.
What's a job you'd be terrible at?|What's a job you dreamed of as a kid?
What place would you love to visit?|Where would you hide from the police? [PG]
What do you do when you can't sleep?|What do you do when you're bored?
Name something you'd find in a purse.|Name something you'd find under a couch cushion.
What's a movie you can watch over and over?|What's a movie that makes you cry?
How many minutes do you take in the shower?|How many minutes late is rude?
What's something you should never do at a wedding?|What's something you should never do at work?
What's a smell you love?|What's a smell that reminds you of childhood?
Name something that's scary at night.|Name something you were afraid of as a kid.
What's a superpower you'd want?|What's a superpower that would get annoying?
What's a sound that drives you crazy?|What's a sound that wakes you up?
Name something you'd put on toast.|Name something you'd put on ice cream.
What's something people lie about?|What's something people brag about?
What do you always forget?|What do you always lose?
What's a good reason to leave a party early?|What's a good excuse for missing work?
Name something you'd see at a zoo.|Name something you'd see on a farm.
How many pairs of shoes should a person own?|How many pillows belong on a bed?
What's something that's better when it's cold?|What's something that's better the next day?
What would a ghost do in your house?|What would a raccoon do in your house?
Name something you'd find in a hotel room.|Name something people steal from hotels.
What's the best thing about winter?|What's the best thing about being a kid? [US]
What's something you'd whisper?|What's something you'd yell?
Name something you'd find in a kitchen drawer.|Name something you'd find in a toolbox drawer.
What's the first thing you do when you get home?|What's the first thing you do in a hotel room?
Name a room you'd happily clean for fun.|Name a room you'd happily hide in for an hour.
What's a sound your fridge makes?|What's a sound your car makes when it's cold?
Name something always found in a car's glovebox.|Name something always found under a bathroom sink.
What's a good thing to keep in a junk drawer?|What's a good thing to keep in a school backpack?
Name a noise a house makes at night.|Name a noise a tent makes at night.
What's the best spot in the house for a nap?|What's the best spot in a car for a nap?
What do people store in the attic?|What do people store in the garage? [US]
Name a thing you'd find on a front porch.|Name a thing you'd find on a picnic table.
What's a good thing to hang on a wall?|What's a good thing to stick on a fridge?
What would you grab if the house was flooding?|What would you grab if the dog got out? [PG]
How many people fit comfortably in a minivan?|How many people fit comfortably in a bathtub? [PG]
How many windows does your home have?|How many windows does a school bus have?
How many beds would your dream house have?|How many beds would a summer cabin have?
Name a piece of furniture you'd want in a den.|Name a piece of furniture you'd want in a treehouse.
Name something you'd keep on a bedside table.|Name something you'd keep on a dinner table.
What's the best room for a sleepover?|What's the best room for a rainy day?
What's a sound a washing machine makes?|What's a sound a dishwasher makes? [US]
Name something that squeaks in a house.|Name something that squeaks on a playground.
What's the first thing you notice at your front door?|What's the first thing you notice in a hotel room?
Name something you'd find in a laundry room.|Name something you'd find in a bathroom cabinet.
Name a thing you'd find under a bed.|Name a thing you'd find under a bench.
What's something you'd keep by the front door?|What's something you'd keep by the back door?
How many chairs are around your dinner table?|How many chairs are around a picnic table?
Name a rule your house has.|Name a rule your school has.
Name a plant you can keep indoors.|Name a plant you can grow in a garden.
What's a good thing to keep in the car for emergencies?|What's a good thing to keep in a school locker?
What's your favorite thing to do on a deck?|What's your favorite thing to do on a boat? [US]
Name a food that's fun to eat with your hands.|Name a food that's fun to eat with a fork.
What's a good topping for pancakes?|What's a good topping for a baked potato?
What's the best thing to dip fries in?|What's the best thing to dip chicken nuggets in?
Name a food that comes in a can.|Name a food that comes in a box.
What's a favorite cold cereal?|What's a favorite hot breakfast?
What's something you put on a hot dog?|What's something you put on a hamburger?
Name something you'd eat with a spoon.|Name something you'd eat with chopsticks.
What's a food that tastes great cold?|What's a food that tastes great warm?
What's the best birthday cake flavor?|What's the best pie flavor?
Name a cheese that goes on a sandwich.|Name a cheese that goes on a pizza.
Name a food you'd bring to a picnic.|Name a food you'd bring to a bake sale. [US]
What's a good lunchbox treat?|What's a good lunchbox sandwich?
Name a bread that's good for toast.|Name a bread that's good for soup.
What's a good thing to add to pancake batter?|What's a good thing to add to chili?
Name a fruit you'd peel with your fingers.|Name a fruit you'd cut with a knife.
What's the best color of sprinkles?|What's the best color of frosting?
Name a candy that melts fast.|Name a candy that lasts forever.
What's a snack you'd share with a friend?|What's a snack you'd never share with anyone?
What's a crunchy food?|What's a squishy food?
Name a food shaped like an animal.|Name a food shaped like a truck.
What's the best grilled food?|What's the best baked dessert?
Name a soup you'd eat when you're sick.|Name a soup you'd eat in the summer.
Name a food that's good on a cold day.|Name a food that's good on a hot day.
What's a breakfast food you'd eat for dinner?|What's a dinner food you'd eat for breakfast?
Name a vegetable people push around their plate.|Name a vegetable people fight over at dinner.
What's the messiest food to eat?|What's the messiest food to make?
Name an animal that's good at hide and seek.|Name an animal that's good at napping.
What animal sounds the funniest?|What animal would be the hardest to hug?
Name a farm animal that's loud.|Name a farm animal that's sleepy.
What's a pet that's easy to take care of?|What's a pet that's hard to take care of?
Name an animal that lives in a hole.|Name an animal that lives in a tree.
What's an animal that sleeps all day?|What's an animal that never stops moving?
Name a pet a kid could have in an apartment.|Name a pet a kid could have on a farm.
What animal would you most want as a neighbor?|What animal would you least want as a neighbor?
Name a fish you'd eat.|Name a fish you'd keep as a pet.
Name an animal from a cartoon.|Name an animal from a fairy tale.
Name an animal that hibernates.|Name an animal that migrates.
What's a dog's favorite toy?|What's a cat's favorite toy?
Name an animal with a long tail.|Name an animal with a long neck.
Name an animal that swims.|Name an animal that flies.
Name a bug you'd find in the garden.|Name a bug you'd find in a pantry.
Name a zoo animal that's huge.|Name a zoo animal that's tiny.
What's an animal you'd ride?|What's an animal you'd pet?
Name a pet that loves to swim.|Name a pet that loves to nap.
What's a song you knew all the words to as a kid?|What's a poem you memorized as a kid?
What was your favorite cartoon as a kid?|What was your favorite board game as a kid?
What's a snack you loved after school?|What's a snack you loved at a birthday party?
What's something you collected as a kid?|What's something you hid as a kid?
What's a book you read a hundred times?|What's a toy you played with for hours?
What's a lullaby you remember?|What's a silly song you sang in the car?
What's something you did on a rainy day as a kid?|What's something you did on a snow day as a kid? [US]
What's a playground toy?|What's a bathtub toy?
What's a fun thing to do at a sleepover?|What's a fun thing to do at a birthday party?
What's a candy you traded at school?|What's a sticker you traded at school?
Name something kids find boring.|Name something kids find exciting.
What's the first thing you did on summer break?|What's the first thing you did on the first day of school?
What's a lunch you packed for school?|What's a lunch you bought at school?
How many birthday candles would you blow out?|How many birthday presents would you want?
How many hours of cartoons on Saturday?|How many hours of homework on a school night?
How many shirts should you pack for a trip?|How many socks should you pack for a trip?
How many toys does your room need?|How many blankets does your bed need?
How many spoons are in your kitchen?|How many forks are in your kitchen?
How many pets is too many?|How many plants is too many?
What's a feeling you get on the last day of summer?|What's a feeling you get on the first day of summer?
What's a good way to cheer up a sad sibling?|What's a good way to cheer up a sad pet?
What's your favorite holiday tradition at home?|What's your favorite holiday tradition at school?
What's something you say when you're tired?|What's something you say when you're hungry?
What would you say to a friend in a rough patch?|What would you say after winning the lottery?
What's a good thing to say to a new kid?|What's a good thing to say to a new teacher?
What's a fun way to spend a Saturday?|What's a fun way to spend a Sunday?
What's a good thing to say when you lose a game?|What's a good thing to say when you win a game?
What's something you'd never eat for breakfast?|What's something you'd never eat for lunch?
What's a color that makes you happy?|What's a color that makes you sleepy?
What's your favorite thing about autumn?|What's your favorite thing about spring? [US]
What's the best gift you ever got as a kid?|What's the best gift you ever gave as a kid?
What would you do with a free afternoon?|What would you do with a free weekend?
What would you do if you could fly for a day?|What would you do if you were invisible for a day?
What's a good name for a teddy bear?|What's a good name for a robot?
What's a snack for a sleepover?|What's a snack for a picnic?
Where would you sneak in if you were invisible?|Where would you go first if you could fly?
If your pet could talk, what would it complain about?|If your car could talk, what would it complain about?
What would you do if you woke up as a cat?|What would you do if you had the house to yourself?
What would you ask a fortune teller?|What would you ask a time traveler?
If you were king or queen, what would you ban?|What would you ban from the dinner table?
What would you do if a dragon landed in your yard?|What would you do if a bear walked into your yard?
What would you miss most if you lived on the Moon?|What would you miss most if the power went out?
How many days could you last on a desert island?|How many days could you go without talking?
If you opened a restaurant, what would it serve?|What could you eat for a whole week?
What would you name your own island?|What would you name your own band?
If you shrank to an inch tall, what would scare you?|What would scare an elephant?
What would you build with a million LEGO bricks?|What would you build out of snow?
What would you put in a treasure chest?|What would you put in a time capsule?
What would you do if you found a secret room at home?|What would you do with an empty garage?
Who would you want with you in a haunted house?|Who would you want on your team at a quiz?
What would a giant use as a toothpick?|What would a giant use as a walking stick?
What would you serve if an alien came to dinner?|What would you serve if a queen came to dinner?
If animals could vote, who would be their president?|Which animal would make the best teacher?
What would you do with your very own robot?|What would you do with your very own butler?
What would you wish for from a genie?|What would you wish for on a birthday candle?
What would be the worst thing for it to rain?|What would be the worst thing to fill a pool with?
What would you want an endless supply of?|What do you wish were free?
What would be hard to do with no thumbs?|What would be hard to do with your eyes closed?
What would you do if you swapped places with a dog?|What would you do if nobody were watching?
If you wrote a book, what would it be about?|What could you talk about for a whole hour?
What sport would be funnier on ice?|What sport would be funnier in a dinosaur costume?
What would you do if you met your own twin?|What would you do if you met your favorite star?
What would be in your dream backyard?|What would be in your dream hotel?
What would you say if you met a ghost?|What would you say if you met a king?
What would a dog buy with a credit card?|What would a five-year-old buy with a credit card?
How many balloons would it take to lift you up?|How many jelly beans fit in a bathtub?
What would you do if you were principal for a day?|What would you do if you were mayor for a day?
What cartoon world would you like to live in?|What cartoon world would be exhausting to live in?
What would be a bad thing to be allergic to?|What would be hard to give up for a year?
What would your shoes say if they could talk?|What would your couch say if it could talk?
What's the most overrated food?|What's a food you're always in the mood for?
What's the best day of the week?|What's the best day to clean the house?
What's the most annoying household item?|What household item couldn't you live without?
What's the most beautiful animal?|What's the silliest-looking animal?
What's the coziest thing in the world?|What's the softest thing in the world?
What should be taught in every school?|What's something you had to teach yourself?
What's the best age to be?|What's the right age to get your own phone?
What's the best room in a house?|What's the hardest room to keep clean?
What's a perfect temperature outside?|What's a perfect score on your own cooking, out of 100? [US]
What's the hardest instrument to play?|What's the most annoying instrument to live next to?
What's the best way to eat a potato?|What's the best way to eat an egg?
What's the most useless thing in your house?|What's the oldest thing in your house?
What color would you never paint a bedroom?|What color would look great on a car?
What's a fashion trend that should come back?|What's a fashion trend that looked silly?
What do grown-ups worry about too much?|What do grown-ups talk about too much?
What do kids understand better than grown-ups?|What do kids do better than grown-ups?
What makes somebody a good friend?|What makes somebody a good boss?
What makes you feel instantly better?|What makes you feel instantly sleepy?
What makes you feel like a kid again?|What makes you laugh every time?
What makes you impatient?|What makes you grumpy?
What makes your heart beat faster?|What makes your hands sweat?
What always gives you goosebumps?|What always makes you cover your eyes?
What's something small that makes your day?|What's something small that ruins your day?
What do you do to calm down?|What do you do to cheer yourself up?
What are you surprisingly brave about?|What are you surprisingly picky about?
What's worth waiting in a long line for?|What's worth getting up at 5 a.m. for?
What sound makes you feel calm?|What sound means that summer is here?
What gets you out of bed in the morning?|What gets you off the couch?
What makes a house feel like home?|What makes a hotel feel fancy?
What are you always happy to share?|What do you hate to share?
What's more fun than it looks?|What's harder than it looks?
What's a little thing you're thankful for?|What's a little thing you'd pack for any trip?
On a scale of 1 to 10, how messy is your room?|On a scale of 1 to 10, how good is your singing?
How many times a day do you laugh?|How many times a day do you open the fridge?
How many minutes can you sit perfectly still?|How many minutes can you keep a secret?
What Thanksgiving food would you fight for?|What Thanksgiving food could you skip? [US]
What's the best part of Thanksgiving?|What's the best part of a snow day? [US]
What Halloween candy do you hope for?|What Halloween candy do you always trade away? [US]
What's an easy last-minute Halloween costume?|What's a funny Halloween costume for a dog?
Name something you'd see on Halloween night.|Name something you'd see in an old attic.
What would you leave out for Santa?|What would you leave out for the reindeer?
What does Santa do on December 26?|What does Santa do all summer?
What's the hardest gift to wrap?|What's the hardest gift to hide?
What Christmas song gets stuck in your head?|What Christmas song is played too often?
What would you hang on a Christmas tree?|What would you hang on your front door?
What do the elves do for fun?|What do penguins do for fun?
When should Christmas decorations go up?|When should you start buying Christmas gifts?
How many cookies does Santa eat in one night?|How many elves work at the North Pole?
What would you find in Santa's pockets?|What would you find in Santa's fridge?
Name something you'd find in a Christmas stocking.|Name something you'd find in an Easter basket. [US]
What New Year's resolution never lasts?|What's a good habit that's hard to start?
How do you like to spend New Year's Eve?|How do you like to spend your birthday?
What does everybody bring to a Fourth of July cookout?|What does everybody bring to a potluck? [US]
What's a sweet Valentine's Day gift?|What's a sweet Mother's Day gift?
What's a good place to hide an Easter egg?|What's a good place to hide during hide-and-seek?
What's a harmless April Fools' prank?|What's something kids do when nobody is looking?
What deserves its own holiday?|What deserves its own museum?
What do grandparents always say?|What do teachers always say?
What do parents always say in the car?|What do kids always say in the car?
What do people say when they open a bad gift?|What do people say when they taste bad cooking?
What do you say when you forget somebody's name?|What do you say when you wave at a stranger by mistake?
What do you say to end a long phone call?|What do you say to end a long visit?
What would you say to a mosquito?|What would you say to a slow computer?
What would a pirate say at the dentist?|What would a pirate say at the beach?
What does a coach yell at the players?|What does a mom yell up the stairs?
What do people say about the weather?|What do people say about the traffic?
What's a polite way to say no to more food?|What's a polite way to say no to a party?
What's a good excuse for not doing the dishes?|What's a good excuse for going to bed early?
What word do you say too often?|What word is fun to say?
What's a nice thing to say about an ugly sweater?|What's a nice thing to say about a weird haircut?
What do people say right before a bad idea?|What do people say right before a race?
What would a parrot learn to say in your house?|What would you put on a sign by your front door?
What advice would you give your younger self?|What advice would you give a new puppy owner?
What's a cute nickname for a sweetheart?|What's a cute nickname for a hamster? [PG-13]
What do people always say they'll do tomorrow?|What do people always do at the last minute?
What should you never say to a chef?|What should you never say to a wizard?
What question do little kids ask all the time?|What question do you ask your phone all the time?
What would a snowman be afraid of?|What would a vampire be afraid of?
What would a mermaid collect?|What would a crow collect?
What would you do with 100 rubber ducks?|What would you do with 100 pillows?
What would make school more fun?|What would make grocery shopping more fun?
What could you win a gold medal in?|What could you teach a class in?
What's something people take too seriously?|What's something people argue about at dinner?
Name something that takes forever.|Name something that's over too soon.
Name something you can never have too many of.|Name something you only need one of.
Name something that's impossible to do quietly.|Name something that's hard to do gracefully.
Name something that gets better with age.|Name something that's better when it's brand new.
Name something everybody pretends to like.|Name something everybody secretly likes.
Name something that looks better from far away.|Name something that's bigger than you'd expect.
What's a good reason to wake somebody up?|What's a good reason to call a friend at midnight?
What's the best superhero gadget?|What's the best spy gadget?
What fairy tale character would be a fun neighbor?|What fairy tale character would be a bad roommate?
What would you order at a diner at midnight?|What would you order for breakfast in bed? [US]
Name a place where you have to be very quiet.|Name a place where you have to wait a long time.
What country would you most like to visit for the food?|What country would you most like to visit for the views?
What's the first thing you pack for a trip?|What's the thing you most often forget to pack?
Name something you'd see at an airport.|Name something you'd see at a train station.
Name something you'd find in a classroom.|Name something you'd find in an office.
How many countries would you like to visit?|How many states have you been to? [US]
What time should school start in the morning?|What time do you like to get up on Saturday?
How many hours is too long for a car ride?|How many hours is a perfect workday?
Name a city with a famous landmark.|Name a city you'd love to live in for a month.
What's the best thing to get from a vending machine?|What's the best thing to find in a lunchbox?
Name something you'd bring home as a souvenir.|Name something you'd find at a gift shop but never buy.
What's the best way to travel across the country?|What's the most fun way to get to school or work?
Name something you'd see in a big city.|Name something you'd see out in the countryside.
What would be the most fun job for a week?|What job do you think is the hardest?
Name a job where you wear a uniform.|Name a job where you wear a funny hat.
What's something you'd find on a teacher's desk?|What's something you'd find in a kid's backpack?
What's the best field trip for a class?|What's the best place to spend a rainy vacation day?
How many students make a good class size?|How many people make a good dinner party?
What's a good temperature for a perfect vacation day?|What's a good temperature to set the house at? [US]
Name something you'd find at a hardware store.|Name something you'd find at a craft store.
What would you ask a tour guide in Paris?|What would you ask a tour guide in Egypt?
What's the best vacation spot in the summer?|What's the best vacation spot in the winter? [US]
Name something you'd find on a cruise ship.|Name something you'd find at a big resort.
How many suitcases do you need for a week away?|How many bags of groceries can you carry at once?
Name something a pilot needs to do their job.|Name something a ship captain needs to do their job.
What's a good thing to take on an airplane?|What's a good thing to take to a waiting room?
Name a landmark you'd like to see in person.|Name a landmark you'd like to have in your backyard.
What's the best number?|What number would you put on your sports jersey?
What's the oldest age you would date?|How old are your grandparents? [PG-13]
How old would you like to live to be?|How many years would you like to travel back in time?
How many times a week should a school serve pizza?|How many days a week should school have recess outside? [US]
What homemade thing would sell best at a roadside stand?|What homemade thing would sell best at a school bake sale?
Name a place you'd go on a first trip to New York.|Name a place you'd go on a first trip to London.
What's the most exciting way to get around on vacation?|What's the most relaxing way to get around on vacation?
Name something you'd take on a picnic in the park.|Name something you'd take on a long hike.
What's a rule every classroom should have?|What's a rule every car trip should have?
Name a sound you'd hear in a school hallway.|Name a sound you'd hear at a busy airport.
What's something you'd say to a new coworker?|What's something you'd say to a new neighbor?
Name something a chef uses every day.|Name something a doctor uses every day.
What's a great place to take a photo?|What's a great place to take a nap?
How many minutes should a school lunch break be?|How many minutes does it take you to get ready?
Name a place you'd go to see animals.|Name a place you'd go to see something very old.
What would you invent to make travel easier?|What would you invent to make homework easier?
Name a job that would be great for a dog.|Name a job that would be great for an octopus.
What's the best room in a school?|What's the best room in a museum or library?
Name something washed up or lying around on a beach.|Name something you'd find in the woods.
What's the longest you'd wait in line for a ride?|What's the longest you'd wait for a restaurant table?
What would be the coolest thing to see from a plane?|What would be the coolest thing to see from a boat?
Name a state you'd like to drive through.|Name a state with great food. [US]
What's something you'd see at a theme park?|What's something you'd see at a county fair? [US]
What's a good job for someone who loves talking?|What's a good job for someone who loves animals?
What's a fun thing to do in a hotel?|What's a fun thing to do at a grandparent's house?
Name something you'd keep in your desk drawer.|Name something you'd keep in your car's glove box.
How many postcards would you send from a trip?|How many photos do you take in a day of vacation?
Name a place that always smells wonderful.|Name a place that's always really loud.
What's the best thing about working from home?|What's the best thing about summer break?
Name something you'd find at a camp for kids.|Name something you'd find at a school gym.
What would you do with an extra hour at work or school?|What would you do with an extra hour on vacation?
What's the perfect number of days for a vacation?|What's the perfect number of days in a school week?
Name a place where you'd never want to get lost.|Name a place where getting lost would be fun.
Name something you'd use to find your way somewhere.|Name something you'd use to tell what time it is.
What's the best thing to do at a rest stop?|What's the best thing to do during a short break?
How much should a really good souvenir cost, in dollars?|How much should a good birthday card cost, in dollars? [US]
What's a great place to hold a family reunion?|What's a great place to hold a school dance?
Name something you'd see on a road trip billboard.|Name something you'd see on a school bulletin board.
What's the best smell in a new city?|What's the best smell in a school cafeteria?
Name something you'd never want to leave behind at home.|Name something you'd never want to leave in a hot car.
What language would you like to learn?|What country's food could you eat all week?
Name something a firefighter carries.|Name something a construction worker carries.
Name something you'd find in a doctor's waiting room.|Name something you'd find in a barbershop.
What would be your dream job title?|What would be your superhero name?
Which season is best for a road trip?|Which season is the hardest for going to school? [US]
How many floors should a dream hotel have?|How many rooms should a dream house have?
Name a way to get across a river.|Name a way to get to the top of a mountain.
What's something you'd buy at a gas station?|What's something you'd buy at an airport?
Name a tool you couldn't do your work or chores without.|Name a gadget you wish had never been invented.
What would you do on a twelve-hour flight?|What would you do during a long power outage?
What's the best spot to sit in a car?|What's the best spot to sit in a classroom?
Name a place you'd like to see covered in snow.|Name a place you'd like to see at night.
How many keys do you carry around?|How many cups or mugs do you use in a day?
Name something that could make a school day better.|Name something that could make a long flight better.
What would you give a talk about to a class of kids?|What would you make a museum about?
Name a job you could do in your pajamas.|Name a job where you'd get very dirty.
Name something you'd find at a ski lodge.|Name something you'd find at a mountain campsite. [US]
Name a school supply you loved getting new.|Name a school supply that always runs out.
What's a good thing to do while stuck in traffic?|What's a good thing to do while waiting for a bus?
How many miles would you happily walk on vacation?|How many laps of a pool could you swim? [US]
Name something a mail carrier sees every day.|Name something a school bus driver sees every day. [US]
What's the best thing to see at an aquarium?|What's the best thing to see while snorkeling?
What country would you like to live in for a year?|What country do you know the least about?
Name something a farmer does before breakfast.|Name something a baker does before sunrise.
How many people could you fit in your car, if you tried?|How many people can you name from your grade school?
Name something you'd find in a tent.|Name something you'd find in a treehouse.
What's the most fun thing to do in a big city?|What's the most fun thing to do in a tiny town?
Name a place you'd go for some peace and quiet.|Name a place you'd go to make new friends.
What would you ask an astronaut about their job?|What would you ask a zookeeper about their job?
Name something that would make homework more fun.|Name something that would make chores more fun.
What's the best thing to pack in a school lunch?|What's the best thing to pack for a picnic at the lake?
How long would you like to stay on a tropical island?|How long could you stay in a museum?
Name something you'd see on the side of a highway.|Name something you'd see floating down a river.
What should every hotel give you for free?|What should every school give kids for free?
Name a job where being tall really helps.|Name a job where being very patient really helps.
What would be the best thing to sell from a food truck?|What would be the best thing to sell at a school fair?
Name something you'd find in a lighthouse.|Name something you'd find in an old castle.
What's a great thing to do at recess?|What's a great thing to do at a family cookout?
What would you want your office window to look out on?|What would you want your bedroom window to look out on?
Name a vehicle you'd love to drive for a day.|Name a vehicle you'd be scared to drive.
Name a food you'd try in Italy.|Name a food you'd try at a state fair. [US]
How many times have you moved homes?|How many schools have you gone to?
What's the funniest thing a boss could ban at work?|What's the funniest thing a school could require?
Name a place with really long lines.|Name a place with really uncomfortable chairs.
What's something you'd find in a ranger station?|What's something you'd find in a fire station? [US]
Name something you'd want in an emergency kit for a trip.|Name something you'd want if stranded on an island.
What's a good number of friends to travel with?|What's a good number of people for a board game?
Name something a librarian says a lot.|Name something a coach says a lot.
What would you most like to see in Australia?|What would you most like to see in Africa?
What's the best part of a school day?|What's the best part of a day on vacation?
Name something that always gets lost on vacation.|Name something that always goes missing at school.
How many floors up would you like to live?|How many stairs could you climb without a break?
Name a fun job at an amusement park.|Name a fun job at a movie studio.
What's a good thing to shout from a mountaintop?|What's a good thing to shout on the last day of school?
Name something you'd see in a parade in your town.|Name something you'd see at a school talent show.
What place in outer space would you like to visit?|What place under the sea would you like to visit?
What's a place you loved going to as a kid?|What's a place you'd take a visitor from out of town?
What would you put in a balikbayan box?|What pasalubong would you bring home from a beach trip? [PH]
What do you always haggle over at the palengke?|What do you only buy early in the morning at the palengke? [PH]
What's the best thing in halo-halo?|What could you leave out of halo-halo? [PH]
What food must be on the table at noche buena?|What food must be on the table at a barangay fiesta? [PH]
What do you hope to get in monito-monita?|What do you always end up getting in monito-monita? [PH]
What's the best sawsawan for fish balls?|What's the best sawsawan for green mango? [PH]
Which Filipino singer would you invite to your birthday?|Which Filipino singer would you want as a ninong or ninang? [PH]
Where in the Philippines would you go for a long weekend?|Where in the Philippines would you live when you're old? [PH]
How many cups of rice can you finish at an unli-rice place?|How many lumpiang shanghai can you sneak before the party starts? [PH]
How many pesos should a ninong give at Christmas?|How many pesos should you bring to a night market? [PH]
At what age should you stop getting aguinaldo?|At what age can you ride a jeepney by yourself? [PH]
What's the best merienda when it's raining hard?|What's the best thing to eat after simbang gabi? [PH]
Which Filipino street food do you always buy?|Which Filipino street food takes guts to try? [PH]
What always happens in a teleserye?|What always happens at a family reunion? [PH]
Which creature from Filipino stories would be great at basketball?|Which creature from Filipino stories would scare you the most? [PH]
What would you use a tabo for on a desert island?|What would you use a kaldero for on a desert island? [PH]
What did you always buy at the school canteen?|What was always in your baon? [PH]
What do you always order at Jollibee?|What do you always look for at a kiddie party? [PH]
What Filipino food would you cook for a foreign guest?|What Filipino food would you dare a foreign guest to try? [PH]
What ulam can you cook without any help?|What ulam does nobody cook better than Lola? [PH]
What fruit tree would you want in your yard?|What fruit tastes best with salt or bagoong? [PH]
What chichirya would you bring on a long bus ride?|What chichirya makes your fingers the messiest? [PH]
How many hours could you last on a bus to the province?|How many hours could you last at a videoke party? [PH]
What tells you that it's Christmas season in the Philippines?|What tells you that there's a fiesta in the barangay? [PH]
What larong kalye are you best at?|What larong kalye makes you the most tired? [PH]
What do you see on the wall in many Filipino homes?|What do you see around the driver in many jeepneys? [PH]
What do you buy at the sari-sari store with 20 pesos?|What do you buy at the sari-sari store when there's no ulam? [PH]
Where would you take a balikbayan first?|Where would you film the big romantic scene of a teleserye? [PH; PG]
Which famous Filipino would you want on your basketball team?|Which famous Filipino would you want as your bodyguard? [PH]
What would you name your own jeepney?|What would you name your own sari-sari store? [PH]
What kakanin could you finish all by yourself?|What kakanin looks the hardest to make? [PH]
What's a very Filipino nickname for an uncle?|What's a very Filipino name for a dog? [PH]
What song do you always sing at karaoke?|What song should be banned from karaoke?
What do you reach for first when the power goes out?|What do you reach for first when you wake up?
What do aunts and uncles always ask you at family parties?|What do nosy neighbors always ask you?
What else is a flip-flop good for, besides wearing it?|What else is an old T-shirt good for, besides wearing it?
What food runs out first at a family party?|What food do you take home from a family party?
What did you do as a kid instead of taking a nap?|What did you do as a kid when the grown-ups were out?
What does a grandma say when you arrive?|What does a grandma say when you're about to leave?
What tastes best with a big plate of rice?|What tastes best with an ice-cold soda?
How many minutes does your family take to say goodbye at a party?|How many minutes late does your family show up to a party?
How many cousins do you have?|How many guests could sleep over at your home?`,
  l => l.split('|'),
  x => x[0]
);
