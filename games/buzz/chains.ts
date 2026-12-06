import type { BuzzPayloadProblem } from "./engine";

/**
 * The bank the daily stand-in puzzles are drawn from. Word math can't be
 * conjured from a seed the way a grid can, so the date picks one of these
 * chains and the seed deals a run from it (see `generateBuzz`).
 *
 * A chain starts from its key — the solved sum shown up front — and a run is
 * five sums, one from each level, easiest first:
 *
 * 1. A warm-up that builds on the key (`baby + cow = calf`).
 * 2. Still plain, or a compound to spot (`baby + bed = crib`).
 * 3. Builds on an earlier answer, or takes a sideways step.
 * 4. A twist — a second meaning, an analogy (`calf − cow + leg = muscle`).
 * 5. The hardest, and always built on what came before (`muscle − leg + arm`).
 *
 * The chain is free to wander: it starts at the key and ends wherever the
 * sums take it — from baby to bicep. A sum whose term is another sum's answer
 * is only dealt if that sum was dealt earlier, so the context is always on
 * screen. Levels offer more than one sum so a chain plays differently each
 * time round. The hint is what a reader sees after a miss, so the twistier the
 * sum, the more the hint should give.
 *
 * `name` only labels the chain in the admin. Answers are letters and single
 * spaces; `also` lists other spellings with the same letter count per word.
 */

export type Level = 1 | 2 | 3 | 4 | 5;

export interface BankSum extends BuzzPayloadProblem {
  level: Level;
}

export interface BankChain {
  /** The admin's label for the chain. Readers never see it. */
  name: string;
  key: { sum: string; answer: string };
  sums: BankSum[];
}

export const CHAINS: BankChain[] = [
  {
    name: "Babies",
    key: { sum: "human - adult", answer: "baby" },
    sums: [
      { level: 1, sum: "baby + cow", answer: "calf", hint: "It'll grow up to say moo." },
      { level: 1, sum: "baby + sheep", answer: "lamb", hint: "Mary had a little one." },
      { level: 2, sum: "baby + bed", answer: "crib", hint: "It has bars on the sides." },
      { level: 2, sum: "baby + toad", answer: "tadpole", hint: "All tail and no legs — for now." },
      { level: 3, sum: "crib + song", answer: "lullaby", hint: "Rock-a-bye baby is one." },
      { level: 3, sum: "tadpole - tail + legs", answer: "frog", also: ["toad"], hint: "Ribbit." },
      { level: 4, sum: "calf - cow + leg", answer: "muscle", hint: "Not the animal — the one at the back of your leg." },
      { level: 4, sum: "lamb - sheep + deer", answer: "fawn", hint: "A spotted baby in the woods." },
      { level: 5, sum: "muscle - leg + arm", answer: "bicep", hint: "Flex it!" },
      { level: 5, sum: "frog + kiss", answer: "prince", hint: "In the fairy tale, one turns into the other." },
      { level: 5, sum: "fawn + antlers", answer: "stag", also: ["buck"], hint: "All grown up, with a rack." },
    ],
  },
  {
    name: "The hive",
    key: { sum: "insect + buzz", answer: "bee" },
    sums: [
      { level: 1, sum: "bee + big + fuzzy", answer: "bumblebee", hint: "The roundest, buzziest bee." },
      { level: 1, sum: "bee + yellow dust", answer: "pollen", hint: "Bees carry it from flower to flower." },
      { level: 2, sum: "bee + smoker + gloves", answer: "beekeeper", hint: "Someone who looks after the hives." },
      { level: 2, sum: "honey + night light", answer: "honeymoon", hint: "Newlyweds go on one." },
      { level: 3, sum: "beekeeper + face net", answer: "veil", hint: "It keeps the stings off your face." },
      { level: 3, sum: "pollen + sneeze", answer: "allergy", hint: "Achoo — blame the flowers." },
      { level: 4, sum: "bumblebee - bumble + line", answer: "beeline", hint: "Make one for the exit." },
      { level: 4, sum: "honeymoon - moon + dew", answer: "honeydew", hint: "A pale green melon." },
      { level: 5, sum: "veil - beekeeper + bouquet", answer: "bride", hint: "Here comes the…" },
      { level: 5, sum: "beeline - bee + joke", answer: "punchline", hint: "The funny bit at the end." },
      { level: 5, sum: "honeydew - green + orange", answer: "cantaloupe", hint: "The other melon, orange inside." },
    ],
  },
  {
    name: "Royalty",
    key: { sum: "king - man + woman", answer: "queen" },
    sums: [
      { level: 1, sum: "queen + chair", answer: "throne", hint: "Only royalty sits here." },
      { level: 1, sum: "queen + hat", answer: "crown", hint: "Heavy is the head that wears it." },
      { level: 2, sum: "king - adult", answer: "prince", hint: "Charming, in the fairy tales." },
      { level: 2, sum: "king + house", answer: "castle", also: ["palace"], hint: "Towers, turrets and a drawbridge." },
      { level: 3, sum: "castle + water", answer: "moat", hint: "Cross it on the drawbridge." },
      { level: 3, sum: "prince - boy + girl", answer: "princess", hint: "She felt a pea through twenty mattresses." },
      { level: 4, sum: "moat + bridge + raise", answer: "drawbridge", hint: "Pull it up when invaders come." },
      { level: 4, sum: "princess + pea", answer: "mattress", hint: "She felt it through twenty of these." },
      { level: 5, sum: "throne - king + plumber", answer: "toilet", hint: "The porcelain throne." },
      { level: 5, sum: "moat + castle + beach", answer: "sandcastle", hint: "Built at the beach, gone by high tide." },
      { level: 5, sum: "mattress - princess + baby", answer: "crib", hint: "A small bed with bars on the sides." },
    ],
  },
  {
    name: "Weather",
    key: { sum: "water + sky", answer: "rain" },
    sums: [
      { level: 1, sum: "rain + cold", answer: "snow", also: ["hail"], hint: "Utah calls it the greatest on earth." },
      { level: 1, sum: "rain + sunshine", answer: "rainbow", hint: "Seven colors in an arch." },
      { level: 2, sum: "snow + carrot nose", answer: "snowman", hint: "He melts in the spring." },
      { level: 2, sum: "rain + lightning", answer: "storm", hint: "Thunder rolls in with it." },
      { level: 3, sum: "snowman - snow + sand", answer: "sandman", hint: "He sprinkles sleep in your eyes." },
      { level: 3, sum: "storm + ocean + spin", answer: "hurricane", hint: "They're given names, one letter at a time." },
      { level: 4, sum: "rainbow + gold + little man", answer: "leprechaun", hint: "He guards the pot at the end." },
      { level: 4, sum: "sandman - man + paper", answer: "sandpaper", hint: "Rough stuff for smoothing wood." },
      { level: 4, sum: "hurricane - ocean + land", answer: "tornado", also: ["twister"], hint: "A funnel cloud that touches down." },
      { level: 5, sum: "tornado + Kansas + little dog", answer: "dorothy", hint: "There's no place like home." },
      { level: 5, sum: "leprechaun + March", answer: "saint patrick", hint: "His day is the 17th." },
      { level: 5, sum: "sandpaper - sand + headlines", answer: "newspaper", hint: "You might be reading one right now." },
    ],
  },
  {
    name: "Breakfast",
    key: { sum: "bread + heat", answer: "toast" },
    sums: [
      { level: 1, sum: "toast + yellow spread", answer: "butter", hint: "It melts into the holes." },
      { level: 1, sum: "toast - bread + batter", answer: "pancake", hint: "Flip it on the griddle." },
      { level: 2, sum: "egg + fold", answer: "omelet", hint: "Fill it with cheese and peppers." },
      { level: 2, sum: "grape + sun", answer: "raisin", hint: "A wrinkly little snack." },
      { level: 3, sum: "butter + fly", answer: "butterfly", hint: "It used to be a caterpillar." },
      { level: 3, sum: "pancake + tree sap", answer: "syrup", hint: "Pour it on a short stack." },
      { level: 4, sum: "butterfly - fly + cup", answer: "buttercup", hint: "A small yellow wildflower." },
      { level: 4, sum: "syrup + leaf", answer: "canada", hint: "There's a leaf on its flag." },
      { level: 5, sum: "butterfly - insect + pool", answer: "stroke", hint: "Butterfly is one way to swim a lap. So is breast…" },
      { level: 5, sum: "canada + police + horse", answer: "mountie", hint: "Red coat, wide hat, always gets his man." },
    ],
  },
  {
    name: "The farm",
    key: { sum: "horse + small", answer: "pony" },
    sums: [
      { level: 1, sum: "pony + rider + ranch", answer: "cowboy", hint: "Spurs and a ten-gallon hat." },
      { level: 1, sum: "pony + dinner", answer: "hay", hint: "Dried grass. Make it while the sun shines." },
      { level: 2, sum: "pony + tail", answer: "ponytail", hint: "A hairstyle, tied at the back." },
      { level: 2, sum: "hen + alarm clock", answer: "rooster", hint: "Cock-a-doodle-doo." },
      { level: 3, sum: "cowboy + contest", answer: "rodeo", hint: "Bull riding and barrel racing." },
      { level: 3, sum: "hay + needle", answer: "haystack", hint: "Good luck finding anything in one." },
      { level: 4, sum: "ponytail - pony + pig", answer: "pigtail", hint: "A braid — or what a piglet has." },
      { level: 4, sum: "rooster + roof + wind", answer: "weathervane", hint: "It spins to show which way it blows." },
      { level: 4, sum: "haystack - stack + wagon", answer: "hayride", hint: "A slow trip sitting on bales." },
      { level: 5, sum: "rooster + egg + which came first", answer: "chicken", hint: "The oldest riddle on the farm." },
      { level: 5, sum: "rodeo + bull + eight seconds", answer: "bull riding", hint: "Hang on till the buzzer." },
    ],
  },
  {
    name: "The sea",
    key: { sum: "sand + water", answer: "beach" },
    sums: [
      { level: 1, sum: "beach - sand + horse", answer: "seahorse", hint: "The dad carries the babies." },
      { level: 1, sum: "beach + five arms", answer: "starfish", hint: "It can grow back an arm." },
      { level: 2, sum: "sand + fire", answer: "glass", hint: "You can see right through it." },
      { level: 2, sum: "ocean + big + spout", answer: "whale", hint: "The biggest animal there has ever been." },
      { level: 3, sum: "glass + sand + time", answer: "hourglass", hint: "Flip it over to start again." },
      { level: 3, sum: "whale + killer", answer: "orca", hint: "Black and white, and hunts in pods." },
      { level: 4, sum: "glass + slipper + midnight", answer: "cinderella", hint: "She left a shoe at the ball." },
      { level: 4, sum: "whale + swallowed + prophet", answer: "jonah", hint: "Three days inside the fish." },
      { level: 5, sum: "cinderella + mean mother", answer: "stepmother", hint: "Wicked, in the fairy tale." },
      { level: 5, sum: "jonah - prophet + puppet + nose", answer: "pinocchio", hint: "He was swallowed too — and his nose grows when he lies." },
      { level: 5, sum: "hourglass - sand + hand", answer: "clock", hint: "Tick, tock." },
    ],
  },
  {
    name: "Space",
    key: { sum: "space + rock + orbit", answer: "planet" },
    sums: [
      { level: 1, sum: "red + planet", answer: "mars", hint: "Rovers drive around on it." },
      { level: 1, sum: "planet + rings", answer: "saturn", hint: "Sixth from the sun." },
      { level: 2, sum: "rocket + pilot", answer: "astronaut", hint: "Six months on the space station." },
      { level: 2, sum: "full moon + howl", answer: "werewolf", hint: "Silver bullets stop it." },
      { level: 3, sum: "astronaut + first + moon", answer: "armstrong", hint: "One small step for a man." },
      { level: 3, sum: "saturn - planet + day", answer: "saturday", hint: "The weekend starts here." },
      { level: 3, sum: "werewolf - wolf + garlic", answer: "vampire", hint: "It hates garlic and sunlight." },
      { level: 4, sum: "saturday - saturn + sun", answer: "sunday", hint: "The day after." },
      { level: 4, sum: "vampire + Transylvania", answer: "dracula", hint: "The most famous vampire of all." },
      { level: 4, sum: "mars - planet + greek", answer: "ares", hint: "The same god of war, by his Greek name." },
      { level: 4, sum: "armstrong - astronaut + trumpet", answer: "louis", hint: "Same last name, different star: he played jazz." },
      { level: 5, sum: "ares + father", answer: "zeus", hint: "King of the gods on Olympus." },
      { level: 5, sum: "louis + jazz + city", answer: "new orleans", hint: "Where jazz was born." },
      { level: 5, sum: "dracula - vampire + numbers", answer: "count", hint: "Dracula's title — and what you do with numbers." },
      { level: 5, sum: "sunday - sun + moon", answer: "monday", hint: "Back to work." },
    ],
  },
  {
    name: "Music",
    key: { sum: "music + group", answer: "band" },
    sums: [
      { level: 1, sum: "band - group + one", answer: "solo", hint: "Just one player." },
      { level: 1, sum: "band - instruments + voices", answer: "choir", hint: "Utah has a famous one on Temple Square." },
      { level: 2, sum: "solo + one more", answer: "duet", hint: "Two voices." },
      { level: 2, sum: "guitar - plug", answer: "acoustic", hint: "Unplugged." },
      { level: 3, sum: "duet + one more", answer: "trio", hint: "Three of a kind." },
      { level: 3, sum: "chicken + leg", answer: "drumstick", hint: "It can also hit a snare." },
      { level: 4, sum: "trio + one more + Liverpool", answer: "beatles", hint: "The Fab Four." },
      { level: 4, sum: "drumstick + gobble + November", answer: "thanksgiving", hint: "The fourth Thursday." },
      { level: 5, sum: "beatles - music + bug", answer: "beetles", hint: "Same sound, six legs." },
      { level: 5, sum: "thanksgiving + three strikes", answer: "turkey", hint: "A bird — or a hot streak at the lanes." },
    ],
  },
  {
    name: "Sports",
    key: { sum: "ball + bat", answer: "baseball" },
    sums: [
      { level: 1, sum: "baseball - bat + racket + net", answer: "tennis", hint: "Love means nothing here." },
      { level: 1, sum: "baseball - diamond + rink", answer: "hockey", hint: "Played on skates." },
      { level: 2, sum: "baseball + over the fence", answer: "home run", hint: "Round all the bases." },
      { level: 2, sum: "ball + ten pins", answer: "bowling", hint: "Lanes and gutters." },
      { level: 3, sum: "tennis + table", answer: "ping pong", hint: "A paddle and a little white ball." },
      { level: 3, sum: "bowling + three strikes", answer: "turkey", hint: "A bird, or three in a row." },
      { level: 4, sum: "home run + bases loaded", answer: "grand slam", hint: "Four runs on one swing." },
      { level: 4, sum: "turkey + capital", answer: "ankara", hint: "Not the country's biggest city." },
      { level: 5, sum: "grand slam - baseball + grass", answer: "wimbledon", hint: "Strawberries and cream at the tennis." },
      { level: 5, sum: "ankara - turkey + japan", answer: "tokyo", hint: "Same question, a different country." },
    ],
  },
  {
    name: "Colors",
    key: { sum: "red + yellow", answer: "orange" },
    sums: [
      { level: 1, sum: "orange - red + blue", answer: "green", hint: "Take the red out of orange and yellow is left." },
      { level: 1, sum: "orange - yellow + white", answer: "pink", hint: "Take the yellow out of orange and red is left." },
      { level: 2, sum: "black + white", answer: "gray", also: ["grey"], hint: "Elephant-colored." },
      { level: 2, sum: "pink - white + blue", answer: "purple", also: ["violet"], hint: "Pink is red and white." },
      { level: 3, sum: "green + thumb", answer: "gardener", hint: "Someone who makes plants thrive." },
      { level: 3, sum: "gray + matter", answer: "brain", hint: "You're using it right now." },
      { level: 3, sum: "pink + slip", answer: "fired", hint: "Don't come back on Monday." },
      { level: 4, sum: "gardener + little man + hat", answer: "gnome", hint: "He stands in the flowerbed." },
      { level: 4, sum: "brain + ice cream", answer: "brain freeze", hint: "Slow down on the slushie." },
      { level: 4, sum: "fired + clay", answer: "pottery", hint: "Not the job kind of fired — the kiln kind." },
      { level: 5, sum: "gnome - garden + bridge", answer: "troll", hint: "Who's that trip-trapping over my bridge?" },
      { level: 5, sum: "brain + straw + Oz", answer: "scarecrow", hint: "If he only had a brain." },
      { level: 5, sum: "pottery - clay + words", answer: "poetry", hint: "Drop a letter from the kiln work, and it rhymes." },
    ],
  },
  {
    name: "The garden",
    key: { sum: "plants + yard", answer: "garden" },
    sums: [
      { level: 1, sum: "garden + snake + water", answer: "hose", hint: "Coiled up by the spigot." },
      { level: 1, sum: "garden + grass + cutter", answer: "lawnmower", hint: "Pull the cord to start it." },
      { level: 2, sum: "garden + love + thorns", answer: "rose", hint: "A Valentine's Day favorite." },
      { level: 2, sum: "garden + seed + time", answer: "sprout", hint: "The first green shoot." },
      { level: 3, sum: "rose + stop", answer: "smell", hint: "Stop and ___ the roses." },
      { level: 3, sum: "hose + fire + spotted dog", answer: "dalmatian", hint: "It rides on the fire engine." },
      { level: 4, sum: "smell - nose + tongue", answer: "taste", hint: "Sweet, sour, salty, bitter." },
      { level: 4, sum: "dalmatian - dog + cat", answer: "leopard", hint: "It can't change its spots." },
      { level: 4, sum: "rose + spindle + sleep", answer: "sleeping beauty", hint: "She slept a hundred years." },
      { level: 5, sum: "taste + flower", answer: "bud", hint: "Your tongue has thousands; so does a rosebush." },
      { level: 5, sum: "leopard - spots + stripes", answer: "tiger", hint: "The other big cat, in stripes." },
      { level: 5, sum: "sleeping beauty - spindle + apple", answer: "snow white", hint: "A poisoned apple put her to sleep." },
    ],
  },
];
