export interface QuestionTranslation {
  question: string;
  options: [string, string, string, string];
  explanation: string;
  subject?: string;
}

export interface AcademicQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject?: string;
  translations?: Record<string, QuestionTranslation>;
}

export interface TrackBankMeta {
  trackKey: string;
  curriculumName: string;
  gradeLabel: string;
  questions: AcademicQuestion[];
}

export interface TutorTrackInfo {
  trackKey: string;
  curriculumName: string;
  gradeLabel: string;
  departmentName: string;
  lowestGradeLabel: string;
  languageLabel: string;
  isQueued: false;
}

function makeBank(
  trackKey: string,
  curriculumName: string,
  gradeLabel: string,
  qList: Omit<AcademicQuestion, 'id'>[]
): TrackBankMeta {
  return {
    trackKey,
    curriculumName,
    gradeLabel,
    questions: qList.map((q, idx) => ({
      id: `${trackKey.toLowerCase()}_q_${idx + 1}`,
      ...q,
    })),
  };
}

export const TUTOR_ASSESSMENT_BANKS: Record<string, TrackBankMeta> = {
  'ET-KG': makeBank('ET-KG', 'Ethiopian Curriculum', 'Kindergarten (KG)', [
    { question: 'Which number comes after 4?', options: ['2', '3', '5', '6'], correctIndex: 2, explanation: '5 comes immediately after 4 in the counting sequence.' },
    { question: 'How many fingers are on one hand?', options: ['3', '4', '5', '10'], correctIndex: 2, explanation: 'A standard human hand has 5 fingers.' },
    { question: 'Which shape is round like a ball?', options: ['Square', 'Circle', 'Triangle', 'Rectangle'], correctIndex: 1, explanation: 'A circle is round.' },
    { question: 'What is 2 + 1?', options: ['2', '3', '4', '5'], correctIndex: 1, explanation: '2 plus 1 equals 3.' },
    { question: 'Which is bigger?', options: ['An ant', 'A cat', 'An elephant', 'A bee'], correctIndex: 2, explanation: 'An elephant is much larger than an ant, cat, or bee.' },
    { question: 'Which color is the sky on a sunny day?', options: ['Red', 'Green', 'Blue', 'Black'], correctIndex: 2, explanation: 'The sky appears blue due to Rayleigh scattering of sunlight.' },
    { question: 'Which animal says "moo"?', options: ['Dog', 'Cat', 'Cow', 'Bird'], correctIndex: 2, explanation: 'Cows produce a mooing sound.' },
    { question: 'What do we use to see?', options: ['Ears', 'Eyes', 'Nose', 'Hands'], correctIndex: 1, explanation: 'Eyes are the sensory organs for vision.' },
    { question: 'Which one is a fruit?', options: ['Rock', 'Banana', 'Chair', 'Shoe'], correctIndex: 1, explanation: 'Banana is a nutritious fruit.' },
    { question: 'What falls from clouds when it rains?', options: ['Sand', 'Water', 'Leaves', 'Milk'], correctIndex: 1, explanation: 'Rain consists of water droplets falling from clouds.' },
    { question: 'Which letter starts the word "Apple"?', options: ['B', 'A', 'C', 'D'], correctIndex: 1, explanation: 'Apple starts with the letter A.' },
    { question: 'What is the opposite of "hot"?', options: ['Warm', 'Cold', 'Big', 'Fast'], correctIndex: 1, explanation: 'Cold is the direct antonym of hot.' },
    { question: 'Which word rhymes with "sun"?', options: ['Run', 'Dog', 'Hat', 'Cup'], correctIndex: 0, explanation: 'Run rhymes with sun.' },
    { question: 'How do we greet someone in the morning?', options: ['Good night', 'Good morning', 'Goodbye', 'Sorry'], correctIndex: 1, explanation: 'Good morning is the standard morning greeting.' },
    { question: 'Which one is a vowel?', options: ['B', 'T', 'E', 'M'], correctIndex: 2, explanation: 'E is one of the vowels (A, E, I, O, U).' },
  ]),

  'ET-G1': makeBank('ET-G1', 'Ethiopian Curriculum', 'Grade 1', [
    { question: 'What is 7 + 3?', options: ['9', '10', '11', '12'], correctIndex: 1, explanation: '7 + 3 = 10.' },
    { question: 'What is 9 - 4?', options: ['4', '5', '6', '7'], correctIndex: 1, explanation: '9 - 4 = 5.' },
    { question: 'Which number is even?', options: ['3', '5', '8', '9'], correctIndex: 2, explanation: '8 is divisible by 2, making it an even number.' },
    { question: 'How many sides does a square have?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: 'A square has 4 equal sides.' },
    { question: 'What is 10 + 5?', options: ['14', '15', '16', '20'], correctIndex: 1, explanation: '10 + 5 = 15.' },
    { question: 'Which of these is a living thing?', options: ['Table', 'Dog', 'Stone', 'Pencil'], correctIndex: 1, explanation: 'A dog is a living animal.' },
    { question: 'Which sense organ helps us smell?', options: ['Eyes', 'Ears', 'Nose', 'Skin'], correctIndex: 2, explanation: 'The nose detects smells.' },
    { question: 'What do plants need from the sun?', options: ['Noise', 'Light', 'Water', 'Wind'], correctIndex: 1, explanation: 'Plants capture sunlight for photosynthesis.' },
    { question: 'How many days are in a week?', options: ['5', '6', '7', '8'], correctIndex: 2, explanation: 'There are 7 days in a standard week.' },
    { question: 'Which animal can fly?', options: ['Fish', 'Bird', 'Goat', 'Snake'], correctIndex: 1, explanation: 'Birds have wings and can fly.' },
    { question: 'Choose the correct article: "I see ___ apple."', options: ['a', 'an', 'the', 'is'], correctIndex: 1, explanation: 'Use "an" before words starting with a vowel sound.' },
    { question: 'What is the plural of "book"?', options: ['bookes', 'books', 'book', 'booking'], correctIndex: 1, explanation: 'Add -s to form the plural of book.' },
    { question: 'Which word is a noun?', options: ['Run', 'Happy', 'School', 'Quickly'], correctIndex: 2, explanation: 'School is a naming word (noun).' },
    { question: 'What is the opposite of "up"?', options: ['Left', 'Down', 'Fast', 'High'], correctIndex: 1, explanation: 'Down is the opposite of up.' },
    { question: 'Choose the correct sentence:', options: ['i like milk.', 'I like milk.', 'I like milk', 'i Like milk'], correctIndex: 1, explanation: 'Sentences begin with a capital letter and end with a period.' },
  ]),

  'ET-G2': makeBank('ET-G2', 'Ethiopian Curriculum', 'Grade 2', [
    { question: 'What is 24 + 13?', options: ['35', '36', '37', '38'], correctIndex: 2, explanation: '24 + 13 = 37.' },
    { question: 'What is 50 - 20?', options: ['20', '25', '30', '40'], correctIndex: 2, explanation: '50 - 20 = 30.' },
    { question: 'What is 3 × 4?', options: ['7', '10', '12', '14'], correctIndex: 2, explanation: '3 × 4 = 12.' },
    { question: 'How many minutes are in 1 hour?', options: ['30', '45', '60', '100'], correctIndex: 2, explanation: '1 hour equals 60 minutes.' },
    { question: 'Which number is the largest?', options: ['49', '94', '89', '48'], correctIndex: 1, explanation: '94 is the largest value among the choices.' },
    { question: 'Which part of the plant is usually underground?', options: ['Stem', 'Leaf', 'Root', 'Flower'], correctIndex: 2, explanation: 'Roots anchor plants underground.' },
    { question: 'What do we drink to stay hydrated?', options: ['Oil', 'Water', 'Sand', 'Salt'], correctIndex: 1, explanation: 'Water is essential for hydration.' },
    { question: 'Which animal lives in water?', options: ['Lion', 'Fish', 'Eagle', 'Camel'], correctIndex: 1, explanation: 'Fish live and breathe in water.' },
    { question: 'The sun rises in the:', options: ['West', 'East', 'North', 'South'], correctIndex: 1, explanation: 'The sun rises in the East every morning.' },
    { question: 'Ice is water in which state?', options: ['Solid', 'Liquid', 'Gas', 'Smoke'], correctIndex: 0, explanation: 'Ice is frozen solid water.' },
    { question: 'Choose the past tense of "play":', options: ['plays', 'playing', 'played', 'play'], correctIndex: 2, explanation: 'Played is the past tense of play.' },
    { question: 'Which word is a verb?', options: ['Blue', 'Jump', 'Desk', 'Tall'], correctIndex: 1, explanation: 'Jump is an action word (verb).' },
    { question: 'What is the plural of "box"?', options: ['boxs', 'boxes', 'boxies', 'box'], correctIndex: 1, explanation: 'Words ending in x form plurals with -es.' },
    { question: 'Choose the synonym for "big":', options: ['Tiny', 'Large', 'Slow', 'Cold'], correctIndex: 1, explanation: 'Large means big.' },
    { question: '"She ___ my friend."', options: ['am', 'is', 'are', 'be'], correctIndex: 1, explanation: 'Singular third-person subject takes "is".' },
  ]),

  'ET-G3': makeBank('ET-G3', 'Ethiopian Curriculum', 'Grade 3', [
    { question: 'What is 6 × 7?', options: ['36', '42', '48', '49'], correctIndex: 1, explanation: '6 × 7 = 42.' },
    { question: 'What is 36 ÷ 4?', options: ['6', '8', '9', '12'], correctIndex: 2, explanation: '36 divided by 4 is 9.' },
    { question: 'What is the perimeter of a square with side 5 cm?', options: ['10 cm', '15 cm', '20 cm', '25 cm'], correctIndex: 2, explanation: 'Perimeter = 4 × side = 4 × 5 = 20 cm.' },
    { question: 'What fraction is shaded if 1 of 4 equal parts is colored?', options: ['1/2', '1/3', '1/4', '4/1'], correctIndex: 2, explanation: '1 part out of 4 is 1/4.' },
    { question: 'Round 68 to the nearest ten.', options: ['60', '65', '70', '80'], correctIndex: 2, explanation: '68 rounds up to 70.' },
    { question: 'Which organ pumps blood in the human body?', options: ['Lung', 'Heart', 'Stomach', 'Brain'], correctIndex: 1, explanation: 'The heart pumps blood through the circulatory system.' },
    { question: 'What gas do humans breathe in to survive?', options: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium'], correctIndex: 1, explanation: 'Oxygen is inhaled for cellular respiration.' },
    { question: 'Which material is attracted to a magnet?', options: ['Wood', 'Iron', 'Plastic', 'Glass'], correctIndex: 1, explanation: 'Iron is a magnetic metal.' },
    { question: 'How many legs does an insect have?', options: ['4', '6', '8', '10'], correctIndex: 1, explanation: 'Insects have 6 legs.' },
    { question: 'What is the capital city of Ethiopia?', options: ['Adama', 'Bahir Dar', 'Addis Ababa', 'Hawassa'], correctIndex: 2, explanation: 'Addis Ababa is the federal capital.' },
    { question: 'Choose the adjective: "The fast runner won."', options: ['runner', 'won', 'fast', 'the'], correctIndex: 2, explanation: 'Fast describes the runner (adjective).' },
    { question: 'Past tense of "go":', options: ['goed', 'went', 'gone', 'going'], correctIndex: 1, explanation: 'Went is the irregular past tense of go.' },
    { question: 'Plural of "leaf":', options: ['leafs', 'leaves', 'leafes', 'leavs'], correctIndex: 1, explanation: 'Words ending in -f change to -ves in plural.' },
    { question: '"They ___ playing football now."', options: ['is', 'am', 'are', 'be'], correctIndex: 2, explanation: 'Plural subject "They" takes "are".' },
    { question: 'Antonym of "early":', options: ['Fast', 'Late', 'Soon', 'Quick'], correctIndex: 1, explanation: 'Late is the opposite of early.' },
  ]),

  'ET-G4': makeBank('ET-G4', 'Ethiopian Curriculum', 'Grade 4', [
    { question: 'What is 125 × 4?', options: ['400', '450', '500', '550'], correctIndex: 2, explanation: '125 × 4 = 500.' },
    { question: 'What is 144 ÷ 12?', options: ['10', '11', '12', '14'], correctIndex: 2, explanation: '144 ÷ 12 = 12.' },
    { question: 'Area of a rectangle 8 cm by 6 cm:', options: ['14 cm²', '28 cm²', '48 cm²', '56 cm²'], correctIndex: 2, explanation: 'Area = length × width = 8 × 6 = 48 cm².' },
    { question: 'Which fraction equals 1/2?', options: ['2/3', '3/6', '3/4', '2/5'], correctIndex: 1, explanation: '3/6 simplifies to 1/2.' },
    { question: 'What is 2.3 + 1.4?', options: ['3.6', '3.7', '3.8', '4.1'], correctIndex: 1, explanation: '2.3 + 1.4 = 3.7.' },
    { question: 'What process turns liquid water into water vapor?', options: ['Freezing', 'Evaporation', 'Condensation', 'Melting'], correctIndex: 1, explanation: 'Evaporation converts liquid water to gas.' },
    { question: 'Which planet is closest to the Sun?', options: ['Earth', 'Mars', 'Mercury', 'Venus'], correctIndex: 2, explanation: 'Mercury is the closest planet to the Sun.' },
    { question: 'Which type of rock is formed from cooled lava?', options: ['Sedimentary', 'Igneous', 'Metamorphic', 'Chalk'], correctIndex: 1, explanation: 'Igneous rocks form from cooled molten lava.' },
    { question: 'Sound travels fastest through:', options: ['Air', 'Water', 'Solids', 'Vacuum'], correctIndex: 2, explanation: 'Particles are tightly packed in solids, transmitting sound fastest.' },
    { question: 'Which continent is Ethiopia located in?', options: ['Asia', 'Europe', 'Africa', 'South America'], correctIndex: 2, explanation: 'Ethiopia is in East Africa.' },
    { question: 'Choose the adverb: "He spoke softly."', options: ['He', 'spoke', 'softly', 'none'], correctIndex: 2, explanation: 'Softly modifies the verb spoke.' },
    { question: 'Correct form: "She ___ her homework yesterday."', options: ['finish', 'finishes', 'finished', 'finishing'], correctIndex: 2, explanation: 'Yesterday indicates past tense "finished".' },
    { question: 'Plural of "tooth":', options: ['tooths', 'teeth', 'teeths', 'toothes'], correctIndex: 1, explanation: 'Tooth becomes teeth in plural.' },
    { question: 'Synonym for "brave":', options: ['Scared', 'Courageous', 'Lazy', 'Weak'], correctIndex: 1, explanation: 'Courageous is synonymous with brave.' },
    { question: 'Which word is a pronoun?', options: ['Table', 'Quickly', 'They', 'Blue'], correctIndex: 2, explanation: 'They is a personal pronoun.' },
  ]),

  'ET-G5': makeBank('ET-G5', 'Ethiopian Curriculum', 'Grade 5', [
    { question: 'What is 3/4 + 1/8?', options: ['4/12', '7/8', '4/8', '5/8'], correctIndex: 1, explanation: '6/8 + 1/8 = 7/8.' },
    { question: 'A rectangle is 9 cm long and 4 cm wide. What is its area?', options: ['13 cm²', '26 cm²', '36 cm²', '18 cm²'], correctIndex: 2, explanation: 'Area = 9 × 4 = 36 cm².' },
    { question: 'What is 4.5 × 2?', options: ['8.5', '9.0', '6.5', '9.5'], correctIndex: 1, explanation: '4.5 × 2 = 9.0.' },
    { question: 'Round 3,478 to the nearest hundred.', options: ['3,400', '3,500', '3,480', '3,000'], correctIndex: 1, explanation: '3,478 rounds up to 3,500.' },
    { question: 'If 5 notebooks cost 250 ETB, how much does 1 notebook cost?', options: ['40 ETB', '50 ETB', '55 ETB', '60 ETB'], correctIndex: 1, explanation: '250 ÷ 5 = 50 ETB.' },
    { question: 'Which part of a plant absorbs water and minerals from the soil?', options: ['Leaf', 'Stem', 'Root', 'Flower'], correctIndex: 2, explanation: 'Roots absorb water and nutrients from soil.' },
    { question: 'Which state of matter has a definite volume but no definite shape?', options: ['Solid', 'Liquid', 'Gas', 'Plasma'], correctIndex: 1, explanation: 'Liquids flow and take container shape while maintaining volume.' },
    { question: 'What gas do green plants take in during photosynthesis?', options: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Hydrogen'], correctIndex: 2, explanation: 'Plants absorb carbon dioxide for photosynthesis.' },
    { question: 'A pulley and a lever are examples of:', options: ['Simple machines', 'Electrical circuits', 'Magnets', 'Fossils'], correctIndex: 0, explanation: 'Pulleys and levers are classic simple machines.' },
    { question: 'Which is the largest river in Ethiopia?', options: ['Awash', 'Abay (Blue Nile)', 'Wabe Shebelle', 'Omo'], correctIndex: 1, explanation: 'The Abay (Blue Nile) is Ethiopia’s largest river.' },
    { question: 'Choose the correct verb: "She ____ to school every morning."', options: ['go', 'goes', 'going', 'gone'], correctIndex: 1, explanation: 'Third person singular present uses "goes".' },
    { question: 'Which word is an adjective in "The tall boy ran quickly"?', options: ['boy', 'ran', 'tall', 'quickly'], correctIndex: 2, explanation: 'Tall describes the boy.' },
    { question: 'What is the plural form of "child"?', options: ['childs', 'childrens', 'children', 'childes'], correctIndex: 2, explanation: 'Child becomes children.' },
    { question: 'Choose the synonym for "happy":', options: ['sad', 'joyful', 'angry', 'tired'], correctIndex: 1, explanation: 'Joyful means happy.' },
    { question: 'Which sentence is punctuated correctly?', options: ['where is my book', 'Where is my book?', 'Where is my book.', 'where is my book!'], correctIndex: 1, explanation: 'Questions start with a capital letter and end with a question mark.' },
  ]),

  'ET-G6': makeBank('ET-G6', 'Ethiopian Curriculum', 'Grade 6', [
    { question: 'What is 25% of 200?', options: ['25', '40', '50', '75'], correctIndex: 2, explanation: '0.25 × 200 = 50.' },
    { question: 'Solve: x + 12 = 30.', options: ['12', '18', '20', '42'], correctIndex: 1, explanation: 'x = 30 - 12 = 18.' },
    { question: 'What is the LCM of 4 and 6?', options: ['2', '8', '12', '24'], correctIndex: 2, explanation: 'Smallest multiple common to 4 and 6 is 12.' },
    { question: 'Angle sum of a triangle:', options: ['90°', '180°', '270°', '360°'], correctIndex: 1, explanation: 'Interior angles of any triangle sum to 180°.' },
    { question: 'Convert 0.75 to a fraction:', options: ['1/4', '1/2', '3/4', '7/5'], correctIndex: 2, explanation: '0.75 = 75/100 = 3/4.' },
    { question: 'Which organ controls the nervous system?', options: ['Heart', 'Liver', 'Brain', 'Kidney'], correctIndex: 2, explanation: 'The brain is the control center.' },
    { question: 'SI unit of force:', options: ['Joule', 'Watt', 'Newton', 'Pascal'], correctIndex: 2, explanation: 'Force is measured in Newtons (N).' },
    { question: 'Which vitamin is produced with sunlight?', options: ['A', 'B', 'C', 'D'], correctIndex: 3, explanation: 'Vitamin D is synthesized in skin upon sun exposure.' },
    { question: 'A substance made of only one type of atom is an:', options: ['Element', 'Mixture', 'Solution', 'Compound'], correctIndex: 0, explanation: 'An element consists of a single type of atom.' },
    { question: 'The Ethiopian calendar has how many months?', options: ['11', '12', '13', '14'], correctIndex: 2, explanation: 'The Ethiopian calendar has 13 months.' },
    { question: 'Choose the correct preposition: "The book is ___ the table."', options: ['in', 'on', 'at', 'of'], correctIndex: 1, explanation: 'Objects resting on a surface use "on".' },
    { question: 'Passive voice: "The boy kicked the ball."', options: ['The ball was kicked by the boy.', 'The ball is kicked.', 'The boy is kicking.', 'Kicked the ball.'], correctIndex: 0, explanation: 'Object becomes subject with past participle in passive voice.' },
    { question: 'Synonym for "ancient":', options: ['New', 'Old', 'Fast', 'Bright'], correctIndex: 1, explanation: 'Ancient means very old.' },
    { question: '"If it rains, we ___ stay home."', options: ['will', 'would', 'had', 'did'], correctIndex: 0, explanation: 'First conditional uses "will".' },
    { question: 'Which is a compound word?', options: ['Running', 'Sunshine', 'Happy', 'Quickly'], correctIndex: 1, explanation: 'Sun + shine = sunshine.' },
  ]),

  'ET-G7': makeBank('ET-G7', 'Ethiopian Curriculum', 'Grade 7', [
    { question: 'What is (-8) + 5?', options: ['-13', '-3', '3', '13'], correctIndex: 1, explanation: '-8 + 5 = -3.' },
    { question: 'Solve: 3x = 27.', options: ['6', '8', '9', '12'], correctIndex: 2, explanation: 'x = 27 ÷ 3 = 9.' },
    { question: 'Area of a circle with radius r:', options: ['2πr', 'πr²', 'πd', 'r²'], correctIndex: 1, explanation: 'Circle area formula is πr².' },
    { question: 'What is the ratio 12:18 in simplest form?', options: ['1:2', '2:3', '3:4', '4:6'], correctIndex: 1, explanation: 'Divide both by 6 to get 2:3.' },
    { question: 'Value of 2³ × 2²:', options: ['16', '32', '64', '12'], correctIndex: 1, explanation: '2³ × 2² = 8 × 4 = 32.' },
    { question: 'Basic unit of life:', options: ['Tissue', 'Organ', 'Cell', 'System'], correctIndex: 2, explanation: 'The cell is the fundamental unit of life.' },
    { question: 'Speed = ?', options: ['Distance × Time', 'Distance / Time', 'Time / Distance', 'Force / Mass'], correctIndex: 1, explanation: 'Speed equals distance divided by time.' },
    { question: 'Chemical symbol for Sodium:', options: ['S', 'So', 'Na', 'Sd'], correctIndex: 2, explanation: 'Na stands for natrium (Sodium).' },
    { question: 'Boiling point of water at sea level:', options: ['0°C', '50°C', '100°C', '120°C'], correctIndex: 2, explanation: 'Water boils at 100°C.' },
    { question: 'The highest mountain peak in Ethiopia:', options: ['Ras Dashen', 'Bale', 'Entoto', 'Zuqualla'], correctIndex: 0, explanation: 'Ras Dashen is the highest peak.' },
    { question: 'Correct tense: "She has ___ here for 3 years."', options: ['live', 'lived', 'living', 'lives'], correctIndex: 1, explanation: 'Present perfect uses past participle "lived".' },
    { question: 'Antonym of "generous":', options: ['Kind', 'Selfish', 'Helpful', 'Brave'], correctIndex: 1, explanation: 'Selfish is the opposite of generous.' },
    { question: 'Choose the correct pronoun: "Between you and ___."', options: ['I', 'me', 'my', 'mine'], correctIndex: 1, explanation: 'Objects of prepositions use objective pronoun "me".' },
    { question: 'Which word is spelled correctly?', options: ['Recieve', 'Receive', 'Receve', 'Recive'], correctIndex: 1, explanation: '"i before e except after c" gives receive.' },
    { question: 'Direct to reported speech: He said, "I am tired."', options: ['He said he was tired.', 'He said I am tired.', 'He says he is tired.', 'He said he will be tired.'], correctIndex: 0, explanation: 'Past reporting shifts present tense to past tense.' },
  ]),

  'ET-G8': makeBank('ET-G8', 'Ethiopian Curriculum', 'Grade 8', [
    { question: 'Simplify: 2(x + 3) - x.', options: ['x + 3', 'x + 6', '3x + 6', 'x - 6'], correctIndex: 1, explanation: '2x + 6 - x = x + 6.' },
    { question: 'Pythagorean theorem for right triangle:', options: ['a + b = c', 'a² + b² = c²', 'ab = c', 'a² - b² = c²'], correctIndex: 1, explanation: 'a² + b² = c² in right triangles.' },
    { question: 'Solve: 2x - 5 = 11.', options: ['3', '6', '8', '16'], correctIndex: 2, explanation: '2x = 16 → x = 8.' },
    { question: 'Square root of 196:', options: ['12', '13', '14', '16'], correctIndex: 2, explanation: '14 × 14 = 196.' },
    { question: 'Volume of a cube with side 3 cm:', options: ['9 cm³', '18 cm³', '27 cm³', '36 cm³'], correctIndex: 2, explanation: 'Volume = 3³ = 27 cm³.' },
    { question: 'Unit of electric current:', options: ['Volt', 'Ohm', 'Ampere', 'Watt'], correctIndex: 2, explanation: 'Current is measured in Amperes.' },
    { question: 'Density = ?', options: ['Mass × Volume', 'Mass / Volume', 'Volume / Mass', 'Weight / Area'], correctIndex: 1, explanation: 'Density = Mass / Volume.' },
    { question: 'Atomic number of Carbon:', options: ['4', '6', '8', '12'], correctIndex: 1, explanation: 'Carbon has 6 protons.' },
    { question: 'Part of the cell containing DNA:', options: ['Cytoplasm', 'Nucleus', 'Cell wall', 'Vacuole'], correctIndex: 1, explanation: 'The nucleus houses genetic material.' },
    { question: 'Battle of Adwa took place in:', options: ['1889', '1896', '1900', '1936'], correctIndex: 1, explanation: 'Battle of Adwa was fought in 1896.' },
    { question: '"Neither Ali nor his friends ___ coming."', options: ['is', 'are', 'was', 'be'], correctIndex: 1, explanation: 'Verb agrees with the closer subject "friends" (plural).' },
    { question: 'Synonym for "diligent":', options: ['Lazy', 'Hardworking', 'Careless', 'Slow'], correctIndex: 1, explanation: 'Diligent means hardworking.' },
    { question: 'Correct form: "If I ___ you, I would study."', options: ['am', 'was', 'were', 'be'], correctIndex: 2, explanation: 'Hypothetical subjunctive uses "were".' },
    { question: 'Identify the clause: "Because it rained, we stayed inside."', options: ['Independent', 'Dependent', 'Relative', 'Noun'], correctIndex: 1, explanation: 'Starts with subordinating conjunction (dependent clause).' },
    { question: 'Antonym of "expand":', options: ['Grow', 'Contract', 'Stretch', 'Enlarge'], correctIndex: 1, explanation: 'Contract means to shrink or narrow.' },
  ]),

  'ET-G9': makeBank('ET-G9', 'Ethiopian Curriculum', 'Grade 9', [
    { question: 'Solve x² - 9 = 0.', options: ['3', '-3', '±3', '9'], correctIndex: 2, explanation: 'x² = 9 → x = ±3.' },
    { question: 'Slope of line y = 4x - 7:', options: ['-7', '4', '7', '-4'], correctIndex: 1, explanation: 'Coefficient of x is the slope (4).' },
    { question: 'Value of log₁₀(1000):', options: ['2', '3', '4', '10'], correctIndex: 1, explanation: '10³ = 1000, so log₁₀(1000) = 3.' },
    { question: 'Factor x² + 5x + 6:', options: ['(x+1)(x+6)', '(x+2)(x+3)', '(x-2)(x-3)', '(x+5)(x+1)'], correctIndex: 1, explanation: '2 and 3 multiply to 6 and add to 5.' },
    { question: 'Formula for kinetic energy:', options: ['mgh', '½mv²', 'mv', 'ma'], correctIndex: 1, explanation: 'KE = ½mv².' },
    { question: 'Ohm\'s Law:', options: ['V = I/R', 'V = IR', 'I = VR', 'R = VI'], correctIndex: 1, explanation: 'Voltage equals current times resistance.' },
    { question: 'Number of protons in Oxygen (Z=8):', options: ['6', '8', '16', '2'], correctIndex: 1, explanation: 'Atomic number 8 means 8 protons.' },
    { question: 'Formula for sulfuric acid:', options: ['HCl', 'HNO₃', 'H₂SO₄', 'NaOH'], correctIndex: 2, explanation: 'Sulfuric acid formula is H₂SO₄.' },
    { question: 'Process by which plants make food:', options: ['Respiration', 'Photosynthesis', 'Digestion', 'Osmosis'], correctIndex: 1, explanation: 'Photosynthesis synthesizes glucose.' },
    { question: 'Powerhouse of the cell:', options: ['Ribosome', 'Mitochondrion', 'Lysosome', 'Golgi'], correctIndex: 1, explanation: 'Mitochondria generate cellular ATP.' },
    { question: 'Choose the correct word: "The effect of the policy ___ significant."', options: ['were', 'are', 'was', 'be'], correctIndex: 2, explanation: '"Effect" is singular, taking "was".' },
    { question: 'Synonym for "concise":', options: ['Long', 'Brief', 'Vague', 'Complex'], correctIndex: 1, explanation: 'Concise means brief and clear.' },
    { question: '"She is not only smart ___ also kind."', options: ['and', 'or', 'but', 'so'], correctIndex: 2, explanation: 'Correlative conjunction pair: not only... but also.' },
    { question: 'Passive: "Scientists discovered the cure."', options: ['The cure was discovered by scientists.', 'The cure is discovered.', 'Scientists were discovered.', 'None'], correctIndex: 0, explanation: 'Past active changes to past passive.' },
    { question: 'Antonym of "scarce":', options: ['Rare', 'Abundant', 'Limited', 'Few'], correctIndex: 1, explanation: 'Abundant is the opposite of scarce.' },
  ]),

  'ET-G10': makeBank('ET-G10', 'Ethiopian Curriculum', 'Grade 10', [
    { question: 'sin²θ + cos²θ equals:', options: ['0', '1', '2', '-1'], correctIndex: 1, explanation: 'Pythagorean trigonometric identity equals 1.' },
    { question: 'Discriminant of ax² + bx + c = 0:', options: ['b² + 4ac', 'b² - 4ac', '4ac - b²', '-b/2a'], correctIndex: 1, explanation: 'Discriminant Δ = b² - 4ac.' },
    { question: 'Value of 2⁰:', options: ['0', '1', '2', 'Undefined'], correctIndex: 1, explanation: 'Any non-zero number to the power of 0 is 1.' },
    { question: 'Sum of interior angles of a pentagon:', options: ['360°', '540°', '720°', '900°'], correctIndex: 1, explanation: '(5 - 2) × 180° = 540°.' },
    { question: 'SI unit of work/energy:', options: ['Newton', 'Watt', 'Joule', 'Pascal'], correctIndex: 2, explanation: 'Work and energy are measured in Joules.' },
    { question: 'Law of conservation of energy states energy cannot be:', options: ['Transferred', 'Transformed', 'Created or destroyed', 'Stored'], correctIndex: 2, explanation: 'Energy is conserved, neither created nor destroyed.' },
    { question: 'Avogadro\'s number is approximately:', options: ['6.02×10²³', '3.14×10⁸', '9.81×10²', '1.6×10⁻¹⁹'], correctIndex: 0, explanation: 'Avogadro constant is 6.022 × 10²³ mol⁻¹.' },
    { question: 'pH less than 7 indicates:', options: ['Neutral', 'Acidic', 'Basic', 'Salt'], correctIndex: 1, explanation: 'pH < 7 is acidic.' },
    { question: 'Division producing two identical daughter cells:', options: ['Meiosis', 'Mitosis', 'Binary fusion', 'Osmosis'], correctIndex: 1, explanation: 'Mitosis produces genetically identical cells.' },
    { question: 'Blood cells responsible for oxygen transport:', options: ['White blood cells', 'Red blood cells', 'Platelets', 'Plasma'], correctIndex: 1, explanation: 'Red blood cells contain hemoglobin for O₂ transport.' },
    { question: '"Hardly had I arrived ___ it started raining."', options: ['than', 'when', 'then', 'while'], correctIndex: 1, explanation: 'Hardly... when is the correct correlative structure.' },
    { question: 'Synonym for "mitigate":', options: ['Worsen', 'Lessen', 'Ignore', 'Create'], correctIndex: 1, explanation: 'Mitigate means to lessen severity.' },
    { question: 'Correct form: "Each of the students ___ a textbook."', options: ['have', 'has', 'are', 'were'], correctIndex: 1, explanation: '"Each" is singular, taking "has".' },
    { question: 'Antonym of "transparent":', options: ['Clear', 'Opaque', 'Bright', 'Visible'], correctIndex: 1, explanation: 'Opaque blocks light, opposite of transparent.' },
    { question: 'Identify the error: "She don\'t like coffee."', options: ['She', 'don\'t', 'like', 'coffee'], correctIndex: 1, explanation: 'Singular subject "She" requires "doesn\'t".' },
  ]),

  'ET-G11': makeBank('ET-G11', 'Ethiopian Curriculum', 'Grade 11', [
    { question: 'Derivative of sin(x):', options: ['-cos(x)', 'cos(x)', '-sin(x)', 'tan(x)'], correctIndex: 1, explanation: 'Derivative of sine is cosine.' },
    { question: 'Sum of first n natural numbers:', options: ['n(n-1)/2', 'n(n+1)/2', 'n²', '2n+1'], correctIndex: 1, explanation: 'Sum formula is n(n+1)/2.' },
    { question: 'If matrix A is 2×3 and B is 3×4, size of AB is:', options: ['2×4', '3×3', '4×2', 'Undefined'], correctIndex: 0, explanation: 'Inner dimensions match (3=3), resulting in 2×4.' },
    { question: 'Solve: eˣ = 1.', options: ['0', '1', 'e', '-1'], correctIndex: 0, explanation: 'e⁰ = 1.' },
    { question: 'Momentum p = ?', options: ['mv', '½mv²', 'ma', 'F/t'], correctIndex: 0, explanation: 'Momentum equals mass times velocity.' },
    { question: 'SI unit of power:', options: ['Joule', 'Watt', 'Newton', 'Volt'], correctIndex: 1, explanation: 'Power is measured in Watts.' },
    { question: 'Ideal gas law:', options: ['PV = nRT', 'P/V = nRT', 'PT = nRV', 'V = nRP'], correctIndex: 0, explanation: 'PV = nRT.' },
    { question: 'Oxidation involves:', options: ['Gain of electrons', 'Loss of electrons', 'Gain of protons', 'Loss of neutrons'], correctIndex: 1, explanation: 'Oxidation is loss of electrons (OIL RIG).' },
    { question: 'Enzyme acts as a biological:', options: ['Catalyst', 'Solvent', 'Hormone', 'Lipid'], correctIndex: 0, explanation: 'Enzymes are biological catalysts.' },
    { question: 'Double helix structure describes:', options: ['RNA', 'DNA', 'Protein', 'Starch'], correctIndex: 1, explanation: 'DNA forms a double helix.' },
    { question: '"By next year, she ___ graduated."', options: ['will', 'will have', 'has', 'had'], correctIndex: 1, explanation: 'Future perfect uses "will have".' },
    { question: 'Synonym for "pragmatic":', options: ['Idealistic', 'Practical', 'Reckless', 'Emotional'], correctIndex: 1, explanation: 'Pragmatic means practical.' },
    { question: '"Not only ___ he pass, but he topped the class."', options: ['do', 'did', 'does', 'done'], correctIndex: 1, explanation: 'Inverted past tense uses "did".' },
    { question: 'Antonym of "ambiguous":', options: ['Vague', 'Clear', 'Uncertain', 'Obscure'], correctIndex: 1, explanation: 'Clear is the opposite of ambiguous.' },
    { question: 'Correct form: "The data ___ analyzed carefully."', options: ['is/are', 'was', 'be', 'being'], correctIndex: 1, explanation: 'Standard past reporting uses "was".' },
  ]),

  'ET-G12': makeBank('ET-G12', 'Ethiopian Curriculum', 'Grade 12', [
    { question: 'What is the derivative of f(x) = 3x² + 5x - 2?', options: ['3x + 5', '6x + 5', '6x - 2', '3x² + 5'], correctIndex: 1, explanation: 'Power rule: 6x + 5.' },
    { question: 'Evaluate lim (x → 2) of (x² - 4) / (x - 2).', options: ['0', '2', '4', 'Undefined'], correctIndex: 2, explanation: 'Factor numerator (x-2)(x+2) and cancel to get 4.' },
    { question: 'What is the integral of 2x dx?', options: ['x² + C', '2x² + C', 'x + C', '2 + C'], correctIndex: 0, explanation: 'Anti-derivative of 2x is x² + C.' },
    { question: 'According to Newton\'s second law, force equals:', options: ['m / a', 'm × a', 'v × t', 'P / V'], correctIndex: 1, explanation: 'F = ma.' },
    { question: 'What is the SI unit of electrical resistance?', options: ['Volt', 'Ampere', 'Ohm', 'Watt'], correctIndex: 2, explanation: 'Resistance is measured in Ohms (Ω).' },
    { question: 'A ball thrown straight up has what velocity at its maximum height?', options: ['9.8 m/s', '0 m/s', 'Maximum', 'Negative'], correctIndex: 1, explanation: 'Velocity is momentarily 0 at peak height.' },
    { question: 'What is the pH of a neutral aqueous solution at 25°C?', options: ['0', '5', '7', '14'], correctIndex: 2, explanation: 'Neutral pH is 7.' },
    { question: 'Which subatomic particle determines the atomic number of an element?', options: ['Neutron', 'Electron', 'Proton', 'Photon'], correctIndex: 2, explanation: 'Proton count defines atomic number.' },
    { question: 'What type of bond is formed by sharing electrons between atoms?', options: ['Ionic', 'Covalent', 'Metallic', 'Hydrogen'], correctIndex: 1, explanation: 'Covalent bonds share electron pairs.' },
    { question: 'Which molecule carries genetic instructions in most living organisms?', options: ['ATP', 'DNA', 'Glucose', 'Lipid'], correctIndex: 1, explanation: 'DNA is the hereditary material.' },
    { question: 'In which organelle does aerobic cellular respiration primarily occur?', options: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'], correctIndex: 2, explanation: 'Mitochondria are sites of aerobic respiration.' },
    { question: 'Choose the grammatically correct sentence:', options: ['Neither the teacher nor the students was late.', 'Neither the teacher nor the students were late.', 'Neither the teacher nor the students is late.', 'Neither the teacher nor the students be late.'], correctIndex: 1, explanation: 'Plural verb "were" agrees with "students".' },
    { question: 'Identify the synonym for "ubiquitous":', options: ['Rare', 'Everywhere', 'Hidden', 'Fragile'], correctIndex: 1, explanation: 'Ubiquitous means found everywhere.' },
    { question: '"If I ____ harder, I would have passed the exam."', options: ['studied', 'had studied', 'study', 'would study'], correctIndex: 1, explanation: 'Third conditional uses past perfect "had studied".' },
    { question: 'Which word best completes the sentence: "The evidence was ____; everyone agreed with the conclusion."', options: ['ambiguous', 'compelling', 'irrelevant', 'fragile'], correctIndex: 1, explanation: 'Compelling evidence leads to unanimous agreement.' },
  ]),

  'ET-UNI': makeBank('ET-UNI', 'Ethiopian University / BSc Core', 'University / BSc Core & Software/STEM', [
    { question: 'What is the time complexity of binary search on a sorted array of size n?', options: ['O(n)', 'O(log n)', 'O(n²)', 'O(1)'], correctIndex: 1, explanation: 'Binary search runs in logarithmic time O(log n).' },
    { question: 'Determinant of [[a, b], [c, d]]:', options: ['ac - bd', 'ad - bc', 'ab - cd', 'ad + bc'], correctIndex: 1, explanation: '2×2 determinant formula is ad - bc.' },
    { question: 'If P(A) = 0.4 and P(B) = 0.5 independently, P(A and B) = ?', options: ['0.9', '0.2', '0.1', '0.45'], correctIndex: 1, explanation: 'Independent probability multiplication: 0.4 × 0.5 = 0.2.' },
    { question: 'Integral of 1/x dx:', options: ['x²/2 + C', 'ln|x| + C', '-1/x² + C', 'eˣ + C'], correctIndex: 1, explanation: 'Anti-derivative of 1/x is ln|x| + C.' },
    { question: 'Which data structure follows LIFO?', options: ['Queue', 'Stack', 'Heap', 'Graph'], correctIndex: 1, explanation: 'Stack operates on Last In, First Out (LIFO).' },
    { question: 'HTTP status code for "Not Found":', options: ['200', '301', '404', '500'], correctIndex: 2, explanation: '404 indicates resource not found.' },
    { question: 'Primary purpose of SQL indexing:', options: ['Encrypt data', 'Speed up queries', 'Delete rows', 'Compress text'], correctIndex: 1, explanation: 'Indexes accelerate database search queries.' },
    { question: 'Which protocol encrypts web traffic?', options: ['HTTP', 'FTP', 'HTTPS/TLS', 'Telnet'], correctIndex: 2, explanation: 'HTTPS/TLS encrypts web transmissions.' },
    { question: 'What does a p-value < 0.05 typically indicate?', options: ['Error', 'Statistical significance', 'Null accepted', 'Zero variance'], correctIndex: 1, explanation: 'p < 0.05 denotes statistical significance.' },
    { question: 'Best control for confounding variables in experiments:', options: ['Randomization', 'Ignoring outliers', 'Smaller sample', 'Bias'], correctIndex: 0, explanation: 'Randomization effectively controls confounders.' },
    { question: 'Academic writing should avoid:', options: ['Evidence', 'Informal slang', 'Citations', 'Structure'], correctIndex: 1, explanation: 'Formal academic writing avoids slang.' },
    { question: 'Synonym for "corroborate":', options: ['Refute', 'Confirm', 'Ignore', 'Delay'], correctIndex: 1, explanation: 'Corroborate means to confirm or verify.' },
    { question: '"The committee ___ reached its decision."', options: ['have', 'has', 'are', 'were'], correctIndex: 1, explanation: 'Collective noun acting as single unit takes singular "has".' },
    { question: 'Antonym of "empirical":', options: ['Observational', 'Theoretical', 'Measured', 'Tested'], correctIndex: 1, explanation: 'Theoretical is the opposite of empirical (observed).' },
    { question: 'Choose the concise phrasing:', options: ['Due to the fact that', 'Because', 'In light of the fact that', 'On account of'], correctIndex: 1, explanation: '"Because" is direct and concise.' },
  ]),

  'CAM-Y1': makeBank('CAM-Y1', 'Cambridge International', 'Year 1 / Primary 1', [
    { question: 'Which number completes the number bond to 10: 6 + __ = 10?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: '6 + 4 = 10.' },
    { question: 'What is 14 - 5?', options: ['8', '9', '10', '11'], correctIndex: 1, explanation: '14 - 5 = 9.' },
    { question: 'Which 2D shape has 3 sides and 3 corners?', options: ['Square', 'Circle', 'Triangle', 'Rectangle'], correctIndex: 2, explanation: 'A triangle has 3 sides and 3 corners.' },
    { question: 'What comes next in the pattern: 2, 4, 6, 8, __?', options: ['9', '10', '11', '12'], correctIndex: 1, explanation: 'Counting in twos gives 10 after 8.' },
    { question: 'Which is the heaviest object?', options: ['A feather', 'A pencil', 'A full school bag', 'A leaf'], correctIndex: 2, explanation: 'A full school bag weighs significantly more than feathers, pencils, or leaves.' },
    { question: 'Which of these is a living thing?', options: ['Stone', 'Toy car', 'Cat', 'Spoon'], correctIndex: 2, explanation: 'A cat is a living animal.' },
    { question: 'Which body part do we use to hear sounds?', options: ['Eyes', 'Ears', 'Nose', 'Hands'], correctIndex: 1, explanation: 'Ears detect sound waves.' },
    { question: 'What material is best for making a raincoat?', options: ['Paper', 'Waterproof plastic', 'Cotton wool', 'Cardboard'], correctIndex: 1, explanation: 'Waterproof plastic repels water.' },
    { question: 'What do plants need to grow?', options: ['Light and water', 'Sand and metal', 'Snow only', 'Plastic'], correctIndex: 0, explanation: 'Plants require light and water for growth.' },
    { question: 'Which season is usually the coldest in the Northern Hemisphere?', options: ['Summer', 'Spring', 'Winter', 'Autumn'], correctIndex: 2, explanation: 'Winter features cold temperatures.' },
    { question: 'Which word rhymes with "cat"?', options: ['dog', 'hat', 'sun', 'cup'], correctIndex: 1, explanation: 'Hat rhymes with cat.' },
    { question: 'Choose the sentence with the correct capital letter and full stop:', options: ['the dog runs.', 'The dog runs', 'The dog runs.', 'the Dog runs'], correctIndex: 2, explanation: 'Starts with capital letter and ends with full stop.' },
    { question: 'Which vowel is missing in "s _ n" (meaning the star in the sky)?', options: ['a', 'e', 'u', 'o'], correctIndex: 2, explanation: 'Sun is spelled s-u-n.' },
    { question: 'What is the opposite of "big"?', options: ['tall', 'small', 'fast', 'loud'], correctIndex: 1, explanation: 'Small is the opposite of big.' },
    { question: 'How many syllables are in the word "apple"?', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: 'Ap-ple has 2 syllables.' },
  ]),

  'CAM-Y2': makeBank('CAM-Y2', 'Cambridge International', 'Year 2', [
    { question: 'What is 18 + 7?', options: ['23', '24', '25', '26'], correctIndex: 2, explanation: '18 + 7 = 25.' },
    { question: 'What is 30 - 12?', options: ['16', '17', '18', '19'], correctIndex: 2, explanation: '30 - 12 = 18.' },
    { question: 'How many corners does a cube have?', options: ['4', '6', '8', '12'], correctIndex: 2, explanation: 'A cube has 8 vertices (corners).' },
    { question: 'What is double 9?', options: ['16', '18', '20', '19'], correctIndex: 1, explanation: '9 × 2 = 18.' },
    { question: 'Which unit measures length?', options: ['Kilogram', 'Litre', 'Centimetre', 'Second'], correctIndex: 2, explanation: 'Centimetre measures length.' },
    { question: 'Which material is naturally found in rocks?', options: ['Plastic', 'Glass', 'Metal ore', 'Nylon'], correctIndex: 2, explanation: 'Metal ores are extracted from natural rocks.' },
    { question: 'What happens to butter when you heat it?', options: ['Freezes', 'Melts', 'Hardens', 'Disappears'], correctIndex: 1, explanation: 'Butter melts upon heating.' },
    { question: 'Which animal hatches from an egg?', options: ['Dog', 'Cat', 'Chicken', 'Cow'], correctIndex: 2, explanation: 'Chickens hatch from eggs.' },
    { question: 'Which part of the body helps us move?', options: ['Hair', 'Muscles', 'Nails', 'Teeth'], correctIndex: 1, explanation: 'Muscles contract and relax to enable movement.' },
    { question: 'Light travels from a source to our:', options: ['Ears', 'Eyes', 'Nose', 'Hands'], correctIndex: 1, explanation: 'Light enters our eyes for vision.' },
    { question: 'Choose the past tense of "jump":', options: ['jumps', 'jumping', 'jumped', 'jump'], correctIndex: 2, explanation: 'Jumped is the past tense.' },
    { question: 'Which word is a compound word?', options: ['Running', 'Playground', 'Happy', 'Table'], correctIndex: 1, explanation: 'Play + ground = playground.' },
    { question: 'Add the right punctuation: "What is your name__"', options: ['.', ',', '?', '!'], correctIndex: 2, explanation: 'Direct questions end with a question mark.' },
    { question: 'Choose the synonym for "quick":', options: ['Slow', 'Fast', 'Lazy', 'Late'], correctIndex: 1, explanation: 'Fast is synonymous with quick.' },
    { question: 'Which word is a noun?', options: ['Blue', 'Sing', 'Chair', 'Softly'], correctIndex: 2, explanation: 'Chair is a noun.' },
  ]),

  'CAM-Y3': makeBank('CAM-Y3', 'Cambridge International', 'Year 3', [
    { question: 'What is 4 × 8?', options: ['24', '28', '32', '36'], correctIndex: 2, explanation: '4 × 8 = 32.' },
    { question: 'What is 45 ÷ 5?', options: ['7', '8', '9', '10'], correctIndex: 2, explanation: '45 ÷ 5 = 9.' },
    { question: 'Which fraction is larger?', options: ['1/4', '1/2', '1/8', '1/10'], correctIndex: 1, explanation: '1/2 is larger than 1/4, 1/8, and 1/10.' },
    { question: 'How many days are in a normal year?', options: ['360', '364', '365', '366'], correctIndex: 2, explanation: 'A standard non-leap year has 365 days.' },
    { question: 'What is 350 + 150?', options: ['400', '450', '500', '550'], correctIndex: 2, explanation: '350 + 150 = 500.' },
    { question: 'Which part of a plant makes food?', options: ['Root', 'Stem', 'Leaf', 'Seed'], correctIndex: 2, explanation: 'Leaves perform photosynthesis to make food.' },
    { question: 'What force pulls objects down toward Earth?', options: ['Friction', 'Gravity', 'Magnetism', 'Wind'], correctIndex: 1, explanation: 'Gravity pulls objects toward Earth\'s center.' },
    { question: 'Which of these is transparent?', options: ['Wood', 'Clear glass', 'Brick', 'Metal'], correctIndex: 1, explanation: 'Clear glass allows light to pass through transparently.' },
    { question: 'What type of animal is a frog?', options: ['Mammal', 'Reptile', 'Amphibian', 'Fish'], correctIndex: 2, explanation: 'Frogs are amphibians.' },
    { question: 'Which skeleton part protects the brain?', options: ['Ribs', 'Skull', 'Spine', 'Pelvis'], correctIndex: 1, explanation: 'The skull protects the brain.' },
    { question: 'Choose the adjective: "The bright star shone."', options: ['star', 'shone', 'bright', 'the'], correctIndex: 2, explanation: 'Bright describes the star.' },
    { question: 'Plural of "baby":', options: ['babys', 'babies', 'babyes', 'babis'], correctIndex: 1, explanation: 'Baby becomes babies.' },
    { question: 'Choose the contraction for "do not":', options: ["don't", "do'nt", "doesn't", 'wont'], correctIndex: 0, explanation: "Don't is the correct contraction." },
    { question: 'Past tense of "eat":', options: ['eated', 'ate', 'eaten', 'eating'], correctIndex: 1, explanation: 'Ate is the past tense of eat.' },
    { question: 'Which word is an adverb?', options: ['Quickly', 'Quick', 'Quicker', 'Quickness'], correctIndex: 0, explanation: 'Quickly is an adverb modifying verbs.' },
  ]),

  'CAM-Y4': makeBank('CAM-Y4', 'Cambridge International', 'Year 4', [
    { question: 'What is 7 × 9?', options: ['54', '56', '63', '72'], correctIndex: 2, explanation: '7 × 9 = 63.' },
    { question: 'Convert 1.5 metres to centimetres:', options: ['15 cm', '150 cm', '1500 cm', '105 cm'], correctIndex: 1, explanation: '1.5 m × 100 cm/m = 150 cm.' },
    { question: 'What is 1/4 of 40?', options: ['4', '8', '10', '12'], correctIndex: 2, explanation: '40 ÷ 4 = 10.' },
    { question: 'An angle smaller than 90° is called:', options: ['Right', 'Acute', 'Obtuse', 'Reflex'], correctIndex: 1, explanation: 'Angles under 90° are acute angles.' },
    { question: 'Round 642 to the nearest hundred:', options: ['600', '640', '650', '700'], correctIndex: 0, explanation: '642 rounds down to 600.' },
    { question: 'Which state of matter fills any container completely?', options: ['Solid', 'Liquid', 'Gas', 'Ice'], correctIndex: 2, explanation: 'Gases expand to fill any container.' },
    { question: 'What happens when water vapor cools into liquid?', options: ['Evaporation', 'Condensation', 'Melting', 'Freezing'], correctIndex: 1, explanation: 'Condensation turns gas into liquid.' },
    { question: 'Which material is an electrical conductor?', options: ['Rubber', 'Plastic', 'Copper', 'Wood'], correctIndex: 2, explanation: 'Copper is an excellent electrical conductor.' },
    { question: 'Sound is produced by:', options: ['Shadows', 'Vibrations', 'Reflections', 'Colors'], correctIndex: 1, explanation: 'Vibrations create sound waves.' },
    { question: 'Which organ begins breaking down food in the mouth?', options: ['Liver', 'Stomach', 'Teeth and saliva', 'Lung'], correctIndex: 2, explanation: 'Teeth chew and saliva starts chemical digestion in the mouth.' },
    { question: '"She ___ to London twice."', options: ['has been', 'have been', 'is been', 'was been'], correctIndex: 0, explanation: 'Present perfect uses "has been".' },
    { question: 'Identify the pronoun: "Give the book to them."', options: ['Give', 'book', 'to', 'them'], correctIndex: 3, explanation: 'Them is an objective pronoun.' },
    { question: 'Synonym for "enormous":', options: ['Tiny', 'Huge', 'Narrow', 'Weak'], correctIndex: 1, explanation: 'Huge means enormous.' },
    { question: 'Choose the correct homophone: "I will ___ you tomorrow."', options: ['sea', 'see', 'c', 'saw'], correctIndex: 1, explanation: 'See is the correct verb.' },
    { question: 'Antonym of "polite":', options: ['Kind', 'Rude', 'Calm', 'Friendly'], correctIndex: 1, explanation: 'Rude is the opposite of polite.' },
  ]),

  'CAM-Y5': makeBank('CAM-Y5', 'Cambridge International', 'Year 5', [
    { question: 'What is 24 × 100?', options: ['240', '2,400', '24,000', '204'], correctIndex: 1, explanation: '24 × 100 = 2,400.' },
    { question: 'What is 3/5 as a decimal?', options: ['0.3', '0.5', '0.6', '0.75'], correctIndex: 2, explanation: '3/5 = 0.6.' },
    { question: 'Area of a triangle (base 10 cm, height 6 cm):', options: ['60 cm²', '30 cm²', '16 cm²', '20 cm²'], correctIndex: 1, explanation: 'Area = ½ × 10 × 6 = 30 cm².' },
    { question: 'Which number is prime?', options: ['9', '15', '17', '21'], correctIndex: 2, explanation: '17 has no positive divisors other than 1 and itself.' },
    { question: 'Sum of angles on a straight line:', options: ['90°', '180°', '270°', '360°'], correctIndex: 1, explanation: 'Straight angles sum to 180°.' },
    { question: 'What causes day and night on Earth?', options: ['Earth orbiting Sun', 'Earth spinning on its axis', 'Moon blocking Sun', 'Clouds'], correctIndex: 1, explanation: 'Earth\'s rotation on its axis causes day and night.' },
    { question: 'Which part of a flower produces pollen?', options: ['Petal', 'Anther', 'Sepal', 'Root'], correctIndex: 1, explanation: 'The anther produces pollen grains.' },
    { question: 'Which force slows down a sliding box?', options: ['Gravity', 'Friction', 'Magnetism', 'Upthrust'], correctIndex: 1, explanation: 'Friction opposes motion between surfaces.' },
    { question: 'Boiling point of pure water:', options: ['0°C', '50°C', '100°C', '150°C'], correctIndex: 2, explanation: 'Water boils at 100°C at standard pressure.' },
    { question: 'A food chain always begins with a:', options: ['Predator', 'Producer (plant)', 'Decomposer', 'Carnivore'], correctIndex: 1, explanation: 'Producers generate energy via photosynthesis.' },
    { question: '"If it is sunny, we ___ go to the park."', options: ['will', 'would', 'had', 'did'], correctIndex: 0, explanation: 'First conditional uses "will".' },
    { question: 'Which is a relative pronoun?', options: ['Because', 'Which', 'Very', 'Slowly'], correctIndex: 1, explanation: '"Which" is a relative pronoun.' },
    { question: 'Synonym for "frequent":', options: ['Rare', 'Often', 'Late', 'Sudden'], correctIndex: 1, explanation: 'Frequent means happening often.' },
    { question: 'Choose the correct spelling:', options: ['Definately', 'Definitely', 'Definitly', 'Defiantly'], correctIndex: 1, explanation: 'Definitely is correctly spelled.' },
    { question: 'Identify the simile:', options: ['He is a lion.', 'He ran as fast as a cheetah.', 'The wind whispered.', 'Time flies.'], correctIndex: 1, explanation: 'Comparison using "as" is a simile.' },
  ]),

  'CAM-Y6': makeBank('CAM-Y6', 'Cambridge Primary Checkpoint', 'Year 6', [
    { question: 'What is 15% of 80?', options: ['8', '10', '12', '15'], correctIndex: 2, explanation: '0.15 × 80 = 12.' },
    { question: 'Solve: 4x - 3 = 17.', options: ['3.5', '4', '5', '6'], correctIndex: 2, explanation: '4x = 20 → x = 5.' },
    { question: 'Volume of a cuboid 5 cm × 4 cm × 3 cm:', options: ['12 cm³', '24 cm³', '60 cm³', '120 cm³'], correctIndex: 2, explanation: 'Volume = 5 × 4 × 3 = 60 cm³.' },
    { question: 'Mean of 4, 6, 8, 10:', options: ['6', '7', '8', '9'], correctIndex: 1, explanation: '(4+6+8+10) ÷ 4 = 28 ÷ 4 = 7.' },
    { question: 'Simplify ratio 18:24:', options: ['2:3', '3:4', '4:5', '6:8'], correctIndex: 1, explanation: 'Divide by 6 to get 3:4.' },
    { question: 'Which gas makes up about 78% of air?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Argon'], correctIndex: 2, explanation: 'Nitrogen comprises ~78% of Earth\'s atmosphere.' },
    { question: 'In a series circuit, adding another bulb makes bulbs:', options: ['Brighter', 'Dimmer', 'Unchanged', 'Explode'], correctIndex: 1, explanation: 'Adding resistance in series reduces current, making bulbs dimmer.' },
    { question: 'Which organ filters waste from the blood?', options: ['Heart', 'Lung', 'Kidney', 'Stomach'], correctIndex: 2, explanation: 'Kidneys filter blood and produce urine.' },
    { question: 'Reversible change example:', options: ['Burning wood', 'Melting ice', 'Rusting iron', 'Baking a cake'], correctIndex: 1, explanation: 'Melting ice can be refrozen (reversible).' },
    { question: 'Light travels in:', options: ['Curved waves', 'Straight lines', 'Circles', 'Zigzags'], correctIndex: 1, explanation: 'Light travels in straight lines (rectilinear propagation).' },
    { question: 'Passive voice: "The chef cooked the meal."', options: ['The meal was cooked by the chef.', 'The meal cooks.', 'The chef is cooking.', 'None'], correctIndex: 0, explanation: 'Past active transforms to past passive.' },
    { question: '"Although she was tired, she finished." — "Although" is a:', options: ['Noun', 'Conjunction', 'Verb', 'Pronoun'], correctIndex: 1, explanation: 'Although is a subordinating conjunction.' },
    { question: 'Antonym of "temporary":', options: ['Short', 'Permanent', 'Brief', 'Weak'], correctIndex: 1, explanation: 'Permanent is the opposite of temporary.' },
    { question: 'Synonym for "observe":', options: ['Ignore', 'Watch', 'Hide', 'Break'], correctIndex: 1, explanation: 'Observe means to watch carefully.' },
    { question: 'Correct form: "Neither the dog nor the cats ___ hungry."', options: ['is', 'are', 'was', 'be'], correctIndex: 1, explanation: 'Verb agrees with closer subject "cats" (plural).' },
  ]),

  'CAM-Y7': makeBank('CAM-Y7', 'Cambridge Lower Secondary', 'Year 7', [
    { question: 'What is (-6) × (-4)?', options: ['-24', '-10', '10', '24'], correctIndex: 3, explanation: 'Negative × negative = positive: (-6)(-4) = 24.' },
    { question: 'Expand: 3(2x - 5).', options: ['6x - 5', '6x - 15', '5x - 15', '6x + 15'], correctIndex: 1, explanation: '3(2x) - 3(5) = 6x - 15.' },
    { question: 'What is 2/3 × 3/4?', options: ['1/2', '5/7', '6/7', '1/3'], correctIndex: 0, explanation: '6/12 simplifies to 1/2.' },
    { question: 'Interior angle sum of a quadrilateral:', options: ['180°', '270°', '360°', '540°'], correctIndex: 2, explanation: 'Quadrilateral interior angles sum to 360°.' },
    { question: 'Median of 3, 9, 5, 1, 7:', options: ['3', '5', '7', '9'], correctIndex: 1, explanation: 'Ordered: 1, 3, 5, 7, 9. Median is 5.' },
    { question: 'Plant cells have this structure that animal cells lack:', options: ['Nucleus', 'Cell membrane', 'Cell wall', 'Cytoplasm'], correctIndex: 2, explanation: 'Plant cells possess a rigid cell wall.' },
    { question: 'Unit of energy:', options: ['Newton', 'Joule', 'Watt', 'Ampere'], correctIndex: 1, explanation: 'Energy is measured in Joules.' },
    { question: 'Chemical symbol for Potassium:', options: ['P', 'Po', 'K', 'Pt'], correctIndex: 2, explanation: 'K represents potassium.' },
    { question: 'A solution with pH 12 is a strong:', options: ['Acid', 'Base (Alkali)', 'Neutral', 'Salt'], correctIndex: 1, explanation: 'pH 12 is strongly alkaline (basic).' },
    { question: 'Weight = mass × ?', options: ['Speed', 'Volume', 'Gravitational field strength', 'Density'], correctIndex: 2, explanation: 'Weight W = mg.' },
    { question: '"She is interested ___ astronomy."', options: ['on', 'in', 'at', 'for'], correctIndex: 1, explanation: 'Interested is followed by preposition "in".' },
    { question: 'Synonym for "vivid":', options: ['Dull', 'Bright/clear', 'Faint', 'Quiet'], correctIndex: 1, explanation: 'Vivid means bright and clear.' },
    { question: 'Identify the metaphor:', options: ['As cold as ice', 'The classroom was a zoo', 'He runs like the wind', 'She smiled brightly'], correctIndex: 1, explanation: 'Direct comparison without "like" or "as" is a metaphor.' },
    { question: 'Correct form: "By 8 pm, they ___ left."', options: ['has', 'had', 'have', 'will'], correctIndex: 1, explanation: 'Past perfect uses "had left".' },
    { question: 'Antonym of "confident":', options: ['Sure', 'Anxious', 'Bold', 'Certain'], correctIndex: 1, explanation: 'Anxious is the opposite of confident.' },
  ]),

  'CAM-Y8': makeBank('CAM-Y8', 'Cambridge Lower Secondary', 'Year 8', [
    { question: 'Gradient of line y = -2x + 5:', options: ['5', '2', '-2', '-5'], correctIndex: 2, explanation: 'Coefficient of x is gradient (-2).' },
    { question: 'Solve: 5x + 2 = 3x + 10.', options: ['2', '4', '6', '8'], correctIndex: 1, explanation: '2x = 8 → x = 4.' },
    { question: 'Circumference of a circle with diameter 10 cm (π≈3.14):', options: ['15.7 cm', '31.4 cm', '62.8 cm', '78.5 cm'], correctIndex: 1, explanation: 'C = πd = 3.14 × 10 = 31.4 cm.' },
    { question: 'Standard form of 45,000:', options: ['4.5×10³', '4.5×10⁴', '45×10³', '0.45×10⁵'], correctIndex: 1, explanation: '4.5 × 10⁴.' },
    { question: 'Value of 5⁰ + 3¹:', options: ['3', '4', '8', '1'], correctIndex: 1, explanation: '1 + 3 = 4.' },
    { question: 'Pressure = Force ÷ ?', options: ['Volume', 'Mass', 'Area', 'Length'], correctIndex: 2, explanation: 'Pressure P = F / A.' },
    { question: 'Group 1 elements in the periodic table are called:', options: ['Halogens', 'Noble gases', 'Alkali metals', 'Transition metals'], correctIndex: 2, explanation: 'Group 1 are alkali metals.' },
    { question: 'Gas exchanged into the blood at the alveoli:', options: ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon'], correctIndex: 1, explanation: 'Oxygen diffuses into blood capillaries.' },
    { question: 'Angle of incidence equals angle of:', options: ['Refraction', 'Reflection', 'Diffraction', 'Dispersion'], correctIndex: 1, explanation: 'Law of reflection: i = r.' },
    { question: 'In an exothermic reaction, temperature of surroundings:', options: ['Decreases', 'Increases', 'Stays zero', 'Vanishes'], correctIndex: 1, explanation: 'Exothermic reactions release heat, increasing surroundings temperature.' },
    { question: '"If I ___ known, I would have helped."', options: ['have', 'had', 'would', 'did'], correctIndex: 1, explanation: 'Third conditional requires "had known".' },
    { question: 'Synonym for "elaborate":', options: ['Simple', 'Detailed', 'Short', 'Plain'], correctIndex: 1, explanation: 'Elaborate means detailed and complex.' },
    { question: 'Correct form: "The news ___ very surprising."', options: ['are', 'is', 'were', 'be'], correctIndex: 1, explanation: 'News is treated as a singular noun.' },
    { question: 'Antonym of "hostile":', options: ['Angry', 'Friendly', 'Harsh', 'Aggressive'], correctIndex: 1, explanation: 'Friendly is the opposite of hostile.' },
    { question: 'Which word means "cannot be read"?', options: ['Illegible', 'Eligible', 'Edible', 'Audible'], correctIndex: 0, explanation: 'Illegible means unreadable.' },
  ]),

  'CAM-Y9': makeBank('CAM-Y9', 'Cambridge Checkpoint', 'Year 9', [
    { question: 'Factorise x² - 16:', options: ['(x-4)²', '(x+4)(x-4)', '(x+8)(x-2)', '(x+16)(x-1)'], correctIndex: 1, explanation: 'Difference of squares: (x+4)(x-4).' },
    { question: 'Solve simultaneous: x + y = 7, x - y = 3.', options: ['(5,2)', '(4,3)', '(2,5)', '(6,1)'], correctIndex: 0, explanation: '2x = 10 → x = 5, y = 2.' },
    { question: 'Pythagoras: right triangle legs 6 and 8, hypotenuse = ?', options: ['9', '10', '12', '14'], correctIndex: 1, explanation: '6² + 8² = 36 + 64 = 100 → √100 = 10.' },
    { question: 'Increase 200 by 15%:', options: ['215', '220', '230', '245'], correctIndex: 2, explanation: '200 + 30 = 230.' },
    { question: 'Probability of rolling a 6 on a fair die:', options: ['1/2', '1/3', '1/6', '5/6'], correctIndex: 2, explanation: '1 favorable outcome out of 6.' },
    { question: 'Formula for density:', options: ['m×V', 'm/V', 'V/m', 'F/A'], correctIndex: 1, explanation: 'Density = mass / volume.' },
    { question: 'Atomic mass equals protons plus:', options: ['Electrons', 'Neutrons', 'Shells', 'Ions'], correctIndex: 1, explanation: 'Nucleon number = protons + neutrons.' },
    { question: 'Movement of water across a partially permeable membrane:', options: ['Diffusion', 'Osmosis', 'Active transport', 'Transpiration'], correctIndex: 1, explanation: 'Osmosis is water movement across membranes.' },
    { question: 'In a parallel circuit, voltage across each branch is:', options: ['Zero', 'The same', 'Halved', 'Doubled'], correctIndex: 1, explanation: 'Parallel branches share identical supply voltage.' },
    { question: 'Neutralisation reaction produces a salt and:', options: ['Hydrogen', 'Oxygen', 'Water', 'Carbon'], correctIndex: 2, explanation: 'Acid + base → salt + water.' },
    { question: '"Hardly ___ the bell rung when they left."', options: ['has', 'had', 'did', 'was'], correctIndex: 1, explanation: 'Hardly had ... when structure.' },
    { question: 'Synonym for "inevitable":', options: ['Avoidable', 'Unavoidable', 'Optional', 'Rare'], correctIndex: 1, explanation: 'Inevitable means unavoidable.' },
    { question: 'Antonym of "reluctant":', options: ['Hesitant', 'Eager', 'Unsure', 'Shy'], correctIndex: 1, explanation: 'Eager is the opposite of reluctant.' },
    { question: 'Reported speech: "I will call you," she said.', options: ['She said she would call me.', 'She said she will call me.', 'She calls me.', 'None'], correctIndex: 0, explanation: 'Will shifts to would in past reporting.' },
    { question: 'Choose the correct word: "The principle/principal reason is cost."', options: ['principle', 'principal', 'principel', 'principles'], correctIndex: 1, explanation: 'Principal means primary or main.' },
  ]),

  'CAM-Y10': makeBank('CAM-Y10', 'Cambridge IGCSE', 'Year 10', [
    { question: 'Quadratic formula denominator:', options: ['a', '2a', '4a', '-b'], correctIndex: 1, explanation: 'Denominator in quadratic formula is 2a.' },
    { question: 'Simplify (x³)²:', options: ['x⁵', 'x⁶', 'x⁹', '2x³'], correctIndex: 1, explanation: 'Power of a power: (x³)ᵗ = x⁶.' },
    { question: 'sin(30°) equals:', options: ['0', '0.5', '0.866', '1'], correctIndex: 1, explanation: 'sin(30°) = 0.5.' },
    { question: 'Gradient perpendicular to m = 2:', options: ['2', '-2', '-1/2', '1/2'], correctIndex: 2, explanation: 'Negative reciprocal of 2 is -1/2.' },
    { question: 'Acceleration = change in velocity ÷ ?', options: ['Distance', 'Time', 'Mass', 'Force'], correctIndex: 1, explanation: 'Acceleration a = Δv / t.' },
    { question: 'Wave speed v = ?', options: ['f / λ', 'f × λ', 'λ / f', 'f + λ'], correctIndex: 1, explanation: 'v = fλ.' },
    { question: 'Number of moles = mass ÷ ?', options: ['Volume', 'Molar mass (Mr)', 'Density', 'Avogadro\'s number'], correctIndex: 1, explanation: 'Moles = mass / Mr.' },
    { question: 'Covalent bonding occurs between:', options: ['Metal & non-metal', 'Two non-metals', 'Two metals', 'Ions only'], correctIndex: 1, explanation: 'Covalent bonds form between non-metal atoms.' },
    { question: 'Anaerobic respiration in yeast produces ethanol and:', options: ['Oxygen', 'Carbon dioxide', 'Lactic acid', 'Water'], correctIndex: 1, explanation: 'Yeast fermentation yields ethanol and CO₂.' },
    { question: 'Vessels carrying blood away from the heart:', options: ['Veins', 'Capillaries', 'Arteries', 'Valves'], correctIndex: 2, explanation: 'Arteries carry blood away from the heart.' },
    { question: 'Synonym for "coherent":', options: ['Confusing', 'Logical/clear', 'Broken', 'Random'], correctIndex: 1, explanation: 'Coherent means logical and clear.' },
    { question: '"Not only ___ she fluent in French, but also German."', options: ['is', 'are', 'does', 'has'], correctIndex: 0, explanation: 'Inverted subject-verb structure: "Not only is she...".' },
    { question: 'Antonym of "benign":', options: ['Kind', 'Harmless', 'Malignant', 'Gentle'], correctIndex: 2, explanation: 'Malignant is the opposite of benign.' },
    { question: 'Correct form: "I wish I ___ taller."', options: ['am', 'were', 'be', 'will be'], correctIndex: 1, explanation: 'Subjunctive mood for counterfactual wishes uses "were".' },
    { question: '"A stitch in time saves nine" is an example of a:', options: ['Simile', 'Proverb', 'Alliteration', 'Onomatopoeia'], correctIndex: 1, explanation: 'It is a traditional proverb.' },
  ]),

  'CAM-Y11': makeBank('CAM-Y11', 'Cambridge IGCSE', 'Year 11 / Upper Secondary', [
    { question: 'Vector magnitude of (3, 4):', options: ['5', '7', '12', '25'], correctIndex: 0, explanation: '√(3² + 4²) = √25 = 5.' },
    { question: 'If f(x) = 2x + 1, what is f⁻¹(x)?', options: ['(x-1)/2', '(x+1)/2', '2x-1', 'x/2 - 1'], correctIndex: 0, explanation: 'y = 2x+1 → x = 2y+1 → y = (x-1)/2.' },
    { question: 'Area of a circle sector with angle θ:', options: ['(θ/360)πr²', '(θ/180)πr²', '(θ/360)2πr', 'πr²'], correctIndex: 0, explanation: 'Sector area = (θ/360)πr².' },
    { question: 'Discriminant for equal real roots:', options: ['> 0', '= 0', '< 0', '= 1'], correctIndex: 1, explanation: 'Equal roots occur when Δ = 0.' },
    { question: 'Transformer equation: Vp/Vs = ?', options: ['Ns/Np', 'Np/Ns', 'Ip/Is', 'R/I'], correctIndex: 1, explanation: 'Vp/Vs = Np/Ns.' },
    { question: 'Half-life is the time for half of unstable nuclei to:', options: ['Double', 'Decay', 'Melt', 'Ionize'], correctIndex: 1, explanation: 'Half-life measures radioactive decay.' },
    { question: 'Electrolysis of molten NaCl produces chlorine gas at the:', options: ['Cathode', 'Anode', 'Electrolyte', 'Salt bridge'], correctIndex: 1, explanation: 'Negative chloride ions discharge at the anode (positive electrode).' },
    { question: 'General formula for alkanes:', options: ['CₙH₂ₙ', 'CₙH₂ₙ₊₂', 'CₙH₂ₙ₋₂', 'CₙHₙ'], correctIndex: 1, explanation: 'Alkanes follow CₙH₂ₙ₊₂.' },
    { question: 'Natural selection favors individuals best:', options: ['Biggest', 'Adapted to environment', 'Oldest', 'Fastest'], correctIndex: 1, explanation: 'Survival of the best adapted.' },
    { question: 'Auxin hormone in plants controls:', options: ['Digestion', 'Phototropism', 'Respiration', 'Circulation'], correctIndex: 1, explanation: 'Auxins mediate plant growth responses like phototropism.' },
    { question: 'Synonym for "scrutinize":', options: ['Glance', 'Examine closely', 'Ignore', 'Forget'], correctIndex: 1, explanation: 'Scrutinize means to examine closely.' },
    { question: 'Antonym of "ephemeral":', options: ['Brief', 'Fleeting', 'Enduring', 'Temporary'], correctIndex: 2, explanation: 'Enduring is the opposite of ephemeral (short-lived).' },
    { question: '"Had he studied, he ___ passed."', options: ['would', 'would have', 'will have', 'had'], correctIndex: 1, explanation: 'Third conditional inversion: "would have passed".' },
    { question: 'Identify the tone of "The company\'s reckless negligence harmed thousands."', options: ['Neutral', 'Critical', 'Humorous', 'Joyful'], correctIndex: 1, explanation: 'The tone is strongly critical.' },
    { question: 'Correct form: "Scarcely had we started ___ the power failed."', options: ['than', 'when', 'then', 'after'], correctIndex: 1, explanation: 'Scarcely ... when structure.' },
  ]),

  'CAM-Y12': makeBank('CAM-Y12', 'Cambridge AS Level', 'Year 12 / AS Level', [
    { question: 'Derivative of ln(x):', options: ['1/x', 'eˣ', 'x ln(x)', '-1/x²'], correctIndex: 0, explanation: 'Derivative of ln(x) is 1/x.' },
    { question: '∫ cos(x) dx = ?', options: ['-sin(x) + C', 'sin(x) + C', '-cos(x) + C', 'tan(x) + C'], correctIndex: 1, explanation: 'Integral of cosine is sine.' },
    { question: 'Sum to infinity of geometric series (|r|<1):', options: ['a/(1+r)', 'a/(1-r)', 'a(1-r)', 'ar'], correctIndex: 1, explanation: 'S_inf = a / (1 - r).' },
    { question: 'Binomial expansion first term of (a+b)ⁿ:', options: ['aⁿ', 'bⁿ', 'naⁿ⁻¹b', 'ab'], correctIndex: 0, explanation: 'First term of binomial expansion is aⁿ.' },
    { question: 'SUVAT equation without time t:', options: ['v = u + at', 's = ut + ½at²', 'v² = u² + 2as', 's = ½(u+v)t'], correctIndex: 2, explanation: 'v² = u² + 2as.' },
    { question: 'De Broglie wavelength λ = ?', options: ['h/p', 'h×p', 'p/h', 'mc²'], correctIndex: 0, explanation: 'λ = h / p.' },
    { question: 'Shape of methane (CH₄) molecule:', options: ['Linear', 'Trigonal planar', 'Tetrahedral', 'Bent'], correctIndex: 2, explanation: 'Methane has a tetrahedral 109.5° geometry.' },
    { question: 'Enthalpy change of an endothermic reaction is:', options: ['Negative', 'Positive', 'Zero', 'Constant'], correctIndex: 1, explanation: 'Endothermic reactions absorb heat (ΔH > 0).' },
    { question: 'Bond joining amino acids in a protein:', options: ['Glycosidic', 'Peptide', 'Ester', 'Hydrogen'], correctIndex: 1, explanation: 'Peptide bonds link amino acids.' },
    { question: 'DNA replication is described as:', options: ['Conservative', 'Semi-conservative', 'Dispersive', 'Random'], correctIndex: 1, explanation: 'DNA replication is semi-conservative.' },
    { question: 'Synonym for "substantiate":', options: ['Disprove', 'Support with evidence', 'Dismiss', 'Doubt'], correctIndex: 1, explanation: 'Substantiate means to support with evidence.' },
    { question: 'Antonym of "superficial":', options: ['Shallow', 'Profound', 'Surface', 'Light'], correctIndex: 1, explanation: 'Profound is the opposite of superficial.' },
    { question: '"Seldom ___ one see such precision."', options: ['do', 'does', 'did', 'is'], correctIndex: 1, explanation: 'Present tense inversion with singular "one" uses "does".' },
    { question: 'Correct usage: "Her argument was ___ rather than emotional."', options: ['empirical', 'hysterical', 'arbitrary', 'biased'], correctIndex: 0, explanation: 'Empirical (evidence-based) contrasts with emotional.' },
    { question: 'Which rhetorical device uses deliberate exaggeration?', options: ['Hyperbole', 'Euphemism', 'Litotes', 'Oxymoron'], correctIndex: 0, explanation: 'Hyperbole is deliberate exaggeration.' },
  ]),

  'CAM-Y13': makeBank('CAM-Y13', 'Cambridge A Level', 'Year 13 / A Level', [
    { question: 'Derivative of e^(3x):', options: ['e^(3x)', '3e^(3x)', 'e^(3x)/3', '3xe^(3x)'], correctIndex: 1, explanation: 'Chain rule yields 3e^(3x).' },
    { question: 'Product rule: d/dx [u(x)v(x)] = ?', options: ["u'v'", "u'v + uv'", "u'v - uv'", "(u'v - uv')/v²"], correctIndex: 1, explanation: 'Product rule formula.' },
    { question: 'Modulus of complex number 3 + 4i:', options: ['3', '4', '5', '7'], correctIndex: 2, explanation: '√(3² + 4²) = 5.' },
    { question: 'Solution to dy/dx = ky:', options: ['y = kx + C', 'y = Ae^(kx)', 'y = k ln(x)', 'y = xᵏ'], correctIndex: 1, explanation: 'Exponential growth/decay solution.' },
    { question: 'In simple harmonic motion, acceleration is proportional to:', options: ['Velocity', '-Displacement', 'Amplitude squared', 'Time'], correctIndex: 1, explanation: 'a = -ω²x.' },
    { question: 'Energy of a photon:', options: ['E = hf', 'E = h/f', 'E = ½mv²', 'E = I²R'], correctIndex: 0, explanation: 'Planck relation E = hf.' },
    { question: 'Buffer solutions resist changes in:', options: ['Volume', 'pH', 'Temperature', 'Color'], correctIndex: 1, explanation: 'Buffers stabilize pH.' },
    { question: 'Gibbs free energy formula:', options: ['ΔG = ΔH + TΔS', 'ΔG = ΔH - TΔS', 'ΔG = TΔS - ΔH', 'ΔG = ΔH/T'], correctIndex: 1, explanation: 'ΔG = ΔH - TΔS.' },
    { question: 'ATP is synthesized in mitochondria primarily during:', options: ['Glycolysis', 'Oxidative phosphorylation', 'Transcription', 'Osmosis'], correctIndex: 1, explanation: 'Oxidative phosphorylation produces the bulk of cellular ATP.' },
    { question: 'Enzyme that synthesizes RNA from a DNA template:', options: ['DNA ligase', 'RNA polymerase', 'Helicase', 'Amylase'], correctIndex: 1, explanation: 'RNA polymerase carries out transcription.' },
    { question: 'Synonym for "ubiquitous":', options: ['Rare', 'Omnipresent', 'Finite', 'Local'], correctIndex: 1, explanation: 'Omnipresent means ubiquitous.' },
    { question: 'Antonym of "mitigate":', options: ['Alleviate', 'Exacerbate', 'Soften', 'Reduce'], correctIndex: 1, explanation: 'Exacerbate means to worsen (opposite of mitigate).' },
    { question: '"Were the data ___ verified, the paper would publish."', options: ['to be', 'being', 'been', 'be'], correctIndex: 0, explanation: 'Conditional inversion: "Were the data to be verified...".' },
    { question: 'Logical fallacy attacking the person instead of the argument:', options: ['Straw man', 'Ad hominem', 'Slippery slope', 'Red herring'], correctIndex: 1, explanation: 'Ad hominem attacks the arguer.' },
    { question: 'Correct form: "Neither the premises nor the conclusion ___ valid."', options: ['are', 'is', 'were', 'be'], correctIndex: 1, explanation: 'Closer subject "conclusion" is singular, taking "is".' },
  ]),

  'IB-PYP': makeBank('IB-PYP', 'International Baccalaureate (IB)', 'Primary Years Programme (PYP)', [
    { question: 'Which fraction is equal to 0.5?', options: ['1/4', '1/2', '3/4', '1/5'], correctIndex: 1, explanation: '1/2 equals 0.5.' },
    { question: 'A garden bed is 6 m long and 4 m wide. What is its perimeter?', options: ['10 m', '20 m', '24 m', '12 m'], correctIndex: 1, explanation: 'Perimeter = 2×(6 + 4) = 20 m.' },
    { question: 'What is 8 × 7?', options: ['48', '54', '56', '64'], correctIndex: 2, explanation: '8 × 7 = 56.' },
    { question: 'Which 2D shape has 5 sides?', options: ['Hexagon', 'Pentagon', 'Octagon', 'Quadrilateral'], correctIndex: 1, explanation: 'A pentagon has 5 sides.' },
    { question: 'Round 3,482 to the nearest hundred:', options: ['3,400', '3,500', '3,480', '3,000'], correctIndex: 1, explanation: '3,482 rounds up to 3,500.' },
    { question: 'In a food chain, green plants are called:', options: ['Consumers', 'Producers', 'Decomposers', 'Predators'], correctIndex: 1, explanation: 'Plants produce their own food via photosynthesis.' },
    { question: 'Which change of state happens when ice turns into liquid water?', options: ['Freezing', 'Melting', 'Evaporation', 'Condensation'], correctIndex: 1, explanation: 'Melting turns solid ice into liquid water.' },
    { question: 'Which simple machine is a ramp?', options: ['Lever', 'Pulley', 'Inclined plane', 'Wedge'], correctIndex: 2, explanation: 'A ramp is an inclined plane.' },
    { question: 'What causes shadows to change length during the day?', options: ['Wind', 'Earth\'s rotation', 'Clouds', 'Gravity'], correctIndex: 1, explanation: 'Earth\'s rotation shifts the sun\'s angle, changing shadow lengths.' },
    { question: 'Recycling paper and plastic helps reduce:', options: ['Sunlight', 'Waste/pollution', 'Rainfall', 'Oxygen'], correctIndex: 1, explanation: 'Recycling reduces environmental waste and pollution.' },
    { question: 'Choose the correct verb: "The students ___ researching planets."', options: ['is', 'are', 'was', 'be'], correctIndex: 1, explanation: 'Plural subject "students" takes "are".' },
    { question: 'Which word is a synonym for "curious"?', options: ['Bored', 'Inquisitive', 'Tired', 'Angry'], correctIndex: 1, explanation: 'Inquisitive means curious.' },
    { question: 'Identify the adjective: "The young explorer asked thoughtful questions."', options: ['explorer', 'asked', 'thoughtful', 'questions'], correctIndex: 2, explanation: 'Thoughtful describes the questions.' },
    { question: 'Which sentence is punctuated correctly?', options: ['What are you wondering about.', 'What are you wondering about?', 'what are you wondering about?', 'What are you wondering about!'], correctIndex: 1, explanation: 'Questions start with capital letter and end with a question mark.' },
    { question: 'What does "transdisciplinary" mean in learning?', options: ['One subject only', 'Connecting across subjects', 'No reading', 'Memorizing dates'], correctIndex: 1, explanation: 'Transdisciplinary connects concepts across multiple disciplines.' },
  ]),

  'IB-MYP': makeBank('IB-MYP', 'International Baccalaureate (IB)', 'Middle Years Programme (MYP)', [
    { question: 'Solve: 3(x - 4) = 15.', options: ['5', '7', '9', '11'], correctIndex: 2, explanation: 'x - 4 = 5 → x = 9.' },
    { question: 'Gradient of the line through (0, 2) and (4, 10):', options: ['1', '2', '3', '4'], correctIndex: 1, explanation: '(10 - 2) / (4 - 0) = 8 / 4 = 2.' },
    { question: 'Simplify: (x⁴ × x²) / x³.', options: ['x²', 'x³', 'x⁵', 'x⁶'], correctIndex: 1, explanation: 'x^(4+2-3) = x³.' },
    { question: 'Probability of flipping two heads in a row on a fair coin:', options: ['1/2', '1/4', '1/3', '3/4'], correctIndex: 1, explanation: '1/2 × 1/2 = 1/4.' },
    { question: 'Area of a circle with radius 5 cm (π≈3.14):', options: ['15.7 cm²', '31.4 cm²', '78.5 cm²', '25 cm²'], correctIndex: 2, explanation: '3.14 × 25 = 78.5 cm².' },
    { question: 'Independent variable in an experiment is the one you:', options: ['Measure', 'Deliberately change', 'Keep constant', 'Ignore'], correctIndex: 1, explanation: 'The independent variable is manipulated by the experimenter.' },
    { question: 'Atomic number of an element equals the number of:', options: ['Neutrons', 'Protons', 'Molecules', 'Bonds'], correctIndex: 1, explanation: 'Atomic number = number of protons.' },
    { question: 'Force = mass × ?', options: ['Speed', 'Acceleration', 'Distance', 'Volume'], correctIndex: 1, explanation: 'F = ma.' },
    { question: 'Process moving water across a semi-permeable membrane:', options: ['Diffusion', 'Osmosis', 'Respiration', 'Mitosis'], correctIndex: 1, explanation: 'Osmosis is water movement across membranes.' },
    { question: 'A primary historical source is:', options: ['Modern textbook', 'Eyewitness diary', 'Encyclopedia', 'Summary blog'], correctIndex: 1, explanation: 'Eyewitness diaries provide primary first-hand evidence.' },
    { question: '"Although the data was limited, the conclusion remained valid." — "Although" signals:', options: ['Cause', 'Contrast', 'Sequence', 'Result'], correctIndex: 1, explanation: 'Although introduces a contrast.' },
    { question: 'Synonym for "evaluate":', options: ['Ignore', 'Assess', 'Repeat', 'Memorize'], correctIndex: 1, explanation: 'Evaluate means to assess or appraise.' },
    { question: 'Correct form: "Neither the hypothesis nor the results ___ conclusive."', options: ['is', 'are', 'was', 'be'], correctIndex: 1, explanation: 'Closer subject "results" is plural, taking "are".' },
    { question: 'Passive voice: "Researchers tested the solar panel."', options: ['The solar panel was tested by researchers.', 'The solar panel tests researchers.', 'Researchers were tested.', 'None'], correctIndex: 0, explanation: 'Active changes to past passive.' },
    { question: 'Antonym of "biased":', options: ['Unfair', 'Objective', 'Partial', 'Prejudiced'], correctIndex: 1, explanation: 'Objective is the opposite of biased.' },
  ]),

  'IB-DP': makeBank('IB-DP', 'International Baccalaureate (IB)', 'Diploma Programme (DP)', [
    { question: 'Derivative of f(x) = x³ · ln(x) uses which rule?', options: ['Quotient rule', 'Product rule', 'Chain rule only', 'Power rule only'], correctIndex: 1, explanation: 'Products of functions require the product rule.' },
    { question: 'If f(x) = 2x + 3 and g(x) = x², what is (f ∘ g)(2)?', options: ['7', '11', '19', '49'], correctIndex: 1, explanation: 'g(2) = 4 → f(4) = 2(4)+3 = 11.' },
    { question: 'Sum of an infinite geometric series with a = 6, r = 1/3:', options: ['8', '9', '12', '18'], correctIndex: 1, explanation: 'S_inf = 6 / (1 - 1/3) = 6 / (2/3) = 9.' },
    { question: 'Standard deviation measures:', options: ['Central tendency', 'Spread of data', 'Sample size', 'Correlation'], correctIndex: 1, explanation: 'Standard deviation quantifies dispersion or spread.' },
    { question: 'Unit of electric potential difference (voltage):', options: ['Ampere', 'Ohm', 'Volt', 'Coulomb'], correctIndex: 2, explanation: 'Voltage is measured in Volts.' },
    { question: 'In chemistry, ΔG < 0 indicates a reaction is:', options: ['Endothermic', 'Spontaneous', 'At equilibrium', 'Impossible'], correctIndex: 1, explanation: 'Negative Gibbs free energy signifies spontaneity.' },
    { question: 'Enzyme active sites are complementary to their:', options: ['Products', 'Substrates', 'Inhibitors only', 'Buffers'], correctIndex: 1, explanation: 'Enzymes bind specific substrates.' },
    { question: 'Conservation of linear momentum applies in a system with zero:', options: ['Mass', 'Velocity', 'External net force', 'Energy'], correctIndex: 2, explanation: 'Momentum is conserved when net external force is zero.' },
    { question: 'Knowledge based on direct observation and experiment is called:', options: ['Rationalism', 'Empiricism', 'Relativism', 'Dogmatism'], correctIndex: 1, explanation: 'Empiricism relies on sensory experience and experimentation.' },
    { question: 'Confirmation bias occurs when a researcher:', options: ['Tests null hypotheses', 'Favors evidence supporting existing beliefs', 'Randomizes samples', 'Uses blind trials'], correctIndex: 1, explanation: 'Confirmation bias favors preexisting hypotheses.' },
    { question: 'Synonym for "nuanced":', options: ['Simplistic', 'Subtle/complex', 'Obvious', 'False'], correctIndex: 1, explanation: 'Nuanced means having subtle, complex distinctions.' },
    { question: 'Antonym of "ubiquitous":', options: ['Widespread', 'Rare', 'Common', 'Constant'], correctIndex: 1, explanation: 'Rare is the opposite of ubiquitous.' },
    { question: '"Had the study ___ a larger sample, the error margin would drop."', options: ['used', 'use', 'using', 'uses'], correctIndex: 0, explanation: 'Third conditional past perfect uses "used".' },
    { question: 'Logical fallacy assuming correlation proves causation:', options: ['Post hoc / false cause', 'Ad hominem', 'Straw man', 'Slippery slope'], correctIndex: 0, explanation: 'Post hoc ergo propter hoc fallacy.' },
    { question: 'Correct phrasing: "The criteria ___ clearly outlined in the rubric."', options: ['is', 'was', 'are', 'be'], correctIndex: 2, explanation: '"Criteria" is plural, taking "are".' },
  ]),

  'US-ELEM': makeBank('US-ELEM', 'American Curriculum (US)', 'Elementary (Grades 1–5)', [
    { question: 'What is 3/5 + 1/5?', options: ['4/10', '4/5', '3/10', '2/5'], correctIndex: 1, explanation: '3/5 + 1/5 = 4/5.' },
    { question: 'What is 12 × 6?', options: ['62', '72', '82', '76'], correctIndex: 1, explanation: '12 × 6 = 72.' },
    { question: 'Place value of 7 in 4,723:', options: ['7', '70', '700', '7,000'], correctIndex: 2, explanation: '7 is in the hundreds place (700).' },
    { question: 'A triangle has angles 60° and 60°. What is the third angle?', options: ['30°', '60°', '90°', '120°'], correctIndex: 1, explanation: '180° - 120° = 60° (equilateral triangle).' },
    { question: 'What is 100 - 37?', options: ['53', '63', '67', '73'], correctIndex: 1, explanation: '100 - 37 = 63.' },
    { question: 'Which planet is known as the Red Planet?', options: ['Venus', 'Mars', 'Jupiter', 'Saturn'], correctIndex: 1, explanation: 'Mars appears red due to iron oxide.' },
    { question: 'Water freezes at what temperature in Fahrenheit?', options: ['0°F', '32°F', '100°F', '212°F'], correctIndex: 1, explanation: 'Water freezes at 32°F.' },
    { question: 'Which animal is a mammal?', options: ['Frog', 'Eagle', 'Whale', 'Shark'], correctIndex: 2, explanation: 'Whales are aquatic mammals.' },
    { question: 'How many states are in the United States?', options: ['48', '49', '50', '52'], correctIndex: 2, explanation: 'There are 50 states.' },
    { question: 'The compass direction opposite East is:', options: ['North', 'South', 'West', 'Northwest'], correctIndex: 2, explanation: 'West is opposite East.' },
    { question: 'Choose the plural of "mouse":', options: ['mouses', 'mice', 'mices', 'mousies'], correctIndex: 1, explanation: 'Mouse plural is mice.' },
    { question: 'Which word is a verb in "Maya painted a bright picture"?', options: ['Maya', 'painted', 'bright', 'picture'], correctIndex: 1, explanation: 'Painted is the action verb.' },
    { question: 'Antonym of "quiet":', options: ['Soft', 'Loud', 'Calm', 'Still'], correctIndex: 1, explanation: 'Loud is the opposite of quiet.' },
    { question: '"They ___ excited for the field trip."', options: ['is', 'am', 'are', 'be'], correctIndex: 2, explanation: 'Plural subject "They" takes "are".' },
    { question: 'Main idea of a paragraph is:', options: ['The first word', 'The central point', 'A random detail', 'The title length'], correctIndex: 1, explanation: 'The main idea is the central point of the text.' },
  ]),

  'US-MID': makeBank('US-MID', 'American Curriculum (US)', 'Middle School (Grades 6–8)', [
    { question: 'Solve: -4x + 8 = 24.', options: ['-4', '4', '-8', '8'], correctIndex: 0, explanation: '-4x = 16 → x = -4.' },
    { question: 'Slope-intercept form of a linear equation:', options: ['y = mx + b', 'ax + by = c', 'y = x² + c', 'm = rise × run'], correctIndex: 0, explanation: 'y = mx + b.' },
    { question: 'What is 20% of 150?', options: ['20', '25', '30', '35'], correctIndex: 2, explanation: '0.20 × 150 = 30.' },
    { question: 'Pythagorean theorem applies to which triangle?', options: ['Acute', 'Obtuse', 'Right', 'Equilateral'], correctIndex: 2, explanation: 'Right triangles satisfy a² + b² = c².' },
    { question: 'Simplify: 3² + 4².', options: ['14', '25', '49', '12'], correctIndex: 1, explanation: '9 + 16 = 25.' },
    { question: 'Earth\'s layers from outside to inside:', options: ['Core, Mantle, Crust', 'Crust, Mantle, Core', 'Mantle, Crust, Core', 'Crust, Core, Mantle'], correctIndex: 1, explanation: 'Crust (outer), Mantle, Core (inner).' },
    { question: 'Which organelle stores water in plant cells?', options: ['Ribosome', 'Vacuole', 'Nucleus', 'Mitochondrion'], correctIndex: 1, explanation: 'Central vacuoles store water and nutrients.' },
    { question: 'Chemical formula for table salt:', options: ['H₂O', 'CO₂', 'NaCl', 'O₂'], correctIndex: 2, explanation: 'Sodium chloride is NaCl.' },
    { question: 'The three branches of US government are Legislative, Executive, and:', options: ['Federal', 'Judicial', 'Military', 'Local'], correctIndex: 1, explanation: 'Legislative, Executive, Judicial.' },
    { question: 'Supply and demand determines:', options: ['Gravity', 'Market price', 'Climate', 'Latitude'], correctIndex: 1, explanation: 'Market price is set by supply and demand equilibrium.' },
    { question: 'Choose the correct homophone: "The dog wagged ___ tail."', options: ["it's", 'its', "its'", 'it'], correctIndex: 1, explanation: 'Possessive pronoun is "its".' },
    { question: 'Synonym for "resilient":', options: ['Fragile', 'Adaptable/strong', 'Weak', 'Quiet'], correctIndex: 1, explanation: 'Resilient means strong and adaptable.' },
    { question: 'Identify the theme of a story:', options: ['The setting', 'The underlying message', 'Character names', 'Page count'], correctIndex: 1, explanation: 'Theme is the underlying message or lesson.' },
    { question: 'Correct form: "Each of the players ___ ready."', options: ['are', 'is', 'were', 'be'], correctIndex: 1, explanation: '"Each" is singular, taking "is".' },
    { question: 'Which is a thesis statement?', options: ['A question', 'A clear main claim', 'A bibliography entry', 'A dictionary definition'], correctIndex: 1, explanation: 'A thesis states a clear main claim or argument.' },
  ]),

  'US-HIGH': makeBank('US-HIGH', 'American Curriculum (US)', 'High School (Grades 9–12 / SAT/AP)', [
    { question: 'If f(x) = 3x - 5, find f(4).', options: ['7', '12', '17', '-7'], correctIndex: 0, explanation: '3(4) - 5 = 12 - 5 = 7.' },
    { question: 'Factor: x² - 5x + 6.', options: ['(x-2)(x-3)', '(x+2)(x+3)', '(x-6)(x+1)', '(x-5)(x-1)'], correctIndex: 0, explanation: '-2 and -3 multiply to 6 and add to -5.' },
    { question: 'If sin(θ) = 3/5 in a right triangle, what is cos(θ)?', options: ['3/4', '4/5', '5/4', '2/5'], correctIndex: 1, explanation: 'cos(θ) = √(1 - 9/25) = 4/5.' },
    { question: 'Solve: 2^(x+1) = 16.', options: ['2', '3', '4', '5'], correctIndex: 1, explanation: '16 = 2⁴ → x + 1 = 4 → x = 3.' },
    { question: 'Mean of 10, 15, 20, 25, 30:', options: ['15', '20', '25', '18'], correctIndex: 1, explanation: 'Sum = 100 ÷ 5 = 20.' },
    { question: 'Newton\'s Third Law states:', options: ['F = ma', 'Every action has an equal and opposite reaction', 'Objects stay at rest', 'E = mc²'], correctIndex: 1, explanation: 'Action and reaction are equal and opposite.' },
    { question: 'In DNA base pairing, Adenine (A) pairs with:', options: ['Cytosine (C)', 'Guanine (G)', 'Thymine (T)', 'Uracil (U)'], correctIndex: 2, explanation: 'A pairs with T in DNA.' },
    { question: 'Molarity (M) equals moles of solute divided by:', options: ['Grams of water', 'Liters of solution', 'Milliliters of solute', 'Density'], correctIndex: 1, explanation: 'Molarity = moles / liters of solution.' },
    { question: 'Inflation is best defined as:', options: ['Falling prices', 'General rise in price level', 'Lower taxes', 'Higher GDP only'], correctIndex: 1, explanation: 'Inflation is the general rise in price levels.' },
    { question: 'Checks and balances prevent any single branch from becoming:', options: ['Elected', 'Too powerful', 'Funded', 'Reviewed'], correctIndex: 1, explanation: 'Separation of powers and checks and balances prevent authoritarian overreach.' },
    { question: 'Synonym for "mitigate":', options: ['Aggravate', 'Alleviate', 'Ignore', 'Provoke'], correctIndex: 1, explanation: 'Mitigate means to alleviate or lessen.' },
    { question: '"The author\'s tone is skeptical." This means the author is:', options: ['Enthusiastic', 'Doubtful/questioning', 'Angry', 'Confused'], correctIndex: 1, explanation: 'Skeptical means doubtful or questioning.' },
    { question: 'Correct parallelism: "She likes hiking, swimming, and ___."', options: ['to bike', 'biking', 'bike', 'biked'], correctIndex: 1, explanation: 'Gerund parallelism: hiking, swimming, and biking.' },
    { question: 'Antonym of "pragmatic":', options: ['Practical', 'Realistic', 'Idealistic', 'Logical'], correctIndex: 2, explanation: 'Idealistic is the opposite of pragmatic.' },
    { question: 'Choose the concise sentence:', options: ['He is a man who runs fast.', 'He runs fast.', 'In a fast manner, he is running.', 'Running fast is what he does.'], correctIndex: 1, explanation: '"He runs fast" is concise and direct.' },
  ]),
};

export function getLocaleBadgeInfo(locale: string = 'en'): { code: string; label: string; dir: 'ltr' | 'rtl' } {
  const clean = (locale || 'en').toLowerCase().trim();
  if (clean.startsWith('om')) return { code: 'ET', label: 'ET · Afaan Oromoo', dir: 'ltr' };
  if (clean.startsWith('ti')) return { code: 'ET', label: 'ET · ትግርኛ', dir: 'ltr' };
  if (clean.startsWith('so')) return { code: 'SO', label: 'SO · Soomaali', dir: 'ltr' };
  if (clean.startsWith('ar')) return { code: 'SA', label: 'SA · العربية', dir: 'rtl' };
  if (clean.startsWith('fr')) return { code: 'FR', label: 'FR · Français', dir: 'ltr' };
  if (clean.startsWith('es')) return { code: 'ES', label: 'ES · Español', dir: 'ltr' };
  if (clean.startsWith('de')) return { code: 'DE', label: 'DE · Deutsch', dir: 'ltr' };
  if (clean.startsWith('zh')) return { code: 'CN', label: 'CN · 中文', dir: 'ltr' };
  if (clean.startsWith('sw')) return { code: 'TZ', label: 'TZ · Kiswahili', dir: 'ltr' };
  if (clean.startsWith('am')) return { code: 'ET', label: 'ET · አማርኛ', dir: 'ltr' };
  return { code: 'EN', label: 'EN · English', dir: 'ltr' };
}

export function getAssessmentQuestionsForTrack(trackKey: string, tutorMetadata?: any, locale: string = 'en', ownerUid?: string): AcademicQuestion[] {
  const cleanLocale = (locale || 'en').toLowerCase().trim();
  const resolvedUid = String(
    ownerUid ||
      tutorMetadata?.id ||
      tutorMetadata?.tutorId ||
      (typeof window !== 'undefined' ? window.sessionStorage?.getItem('ador_tab_owner_uid_v1') || '' : '')
  )
    .trim()
    .replace(/[^a-zA-Z0-9@._-]/g, '_');
  const cacheKey =
    resolvedUid && resolvedUid.toLowerCase() !== 'guest'
      ? `ador:${resolvedUid}:tutor:${cleanLocale}:assessment_bank_${trackKey}`
      : '';
  if (cacheKey) {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.ownerUid === resolvedUid && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          return parsed.questions;
        }
        localStorage.removeItem(cacheKey);
      }
    } catch {}
  }

  let resolvedKey = trackKey;
  if (!TUTOR_ASSESSMENT_BANKS[resolvedKey] && tutorMetadata) {
    const raw = JSON.stringify(tutorMetadata).toLowerCase();
    if (raw.includes('pyp') || raw.includes('elementary') || (raw.includes('primary') && raw.includes('ib'))) resolvedKey = 'IB-PYP';
    else if (raw.includes('myp') || (raw.includes('middle') && raw.includes('ib'))) resolvedKey = 'IB-MYP';
    else if (raw.includes('dp') || raw.includes('diploma')) resolvedKey = 'IB-DP';
    else if (raw.includes('elementary') || raw.includes('grades 1') || raw.includes('us-elem')) resolvedKey = 'US-ELEM';
    else if (raw.includes('middle school') || raw.includes('us-mid')) resolvedKey = 'US-MID';
    else if (raw.includes('high school') || raw.includes('ap ') || raw.includes('sat') || raw.includes('us-high')) resolvedKey = 'US-HIGH';
    else if (raw.includes('kg') || raw.includes('kindergarten')) resolvedKey = 'ET-KG';
    else if (raw.includes('grade 1') || raw.includes('g1')) resolvedKey = 'ET-G1';
    else if (raw.includes('grade 2') || raw.includes('g2')) resolvedKey = 'ET-G2';
    else if (raw.includes('grade 3') || raw.includes('g3')) resolvedKey = 'ET-G3';
    else if (raw.includes('grade 4') || raw.includes('g4')) resolvedKey = 'ET-G4';
    else if (raw.includes('grade 5') || raw.includes('g5')) resolvedKey = 'ET-G5';
    else if (raw.includes('grade 6') || raw.includes('g6')) resolvedKey = 'ET-G6';
    else if (raw.includes('grade 7') || raw.includes('g7')) resolvedKey = 'ET-G7';
    else if (raw.includes('grade 8') || raw.includes('g8')) resolvedKey = 'ET-G8';
    else if (raw.includes('grade 9') || raw.includes('g9')) resolvedKey = 'ET-G9';
    else if (raw.includes('grade 10') || raw.includes('g10')) resolvedKey = 'ET-G10';
    else if (raw.includes('grade 11') || raw.includes('g11')) resolvedKey = 'ET-G11';
    else if (raw.includes('grade 12') || raw.includes('g12') || raw.includes('prep') || raw.includes('entrance')) resolvedKey = 'ET-G12';
    else if (raw.includes('uni') || raw.includes('bsc') || raw.includes('ba') || raw.includes('llb') || raw.includes('degree') || raw.includes('software')) resolvedKey = 'ET-UNI';
    else if (raw.includes('cambridge')) {
      if (raw.includes('year 13') || raw.includes('a level') || raw.includes('a-level')) resolvedKey = 'CAM-Y13';
      else if (raw.includes('year 12') || raw.includes('as level') || raw.includes('as-level')) resolvedKey = 'CAM-Y12';
      else if (raw.includes('year 11') || raw.includes('igcse') || raw.includes('upper')) resolvedKey = 'CAM-Y11';
      else if (raw.includes('year 10')) resolvedKey = 'CAM-Y10';
      else if (raw.includes('year 9') || raw.includes('checkpoint')) resolvedKey = 'CAM-Y9';
      else if (raw.includes('year 8')) resolvedKey = 'CAM-Y8';
      else if (raw.includes('year 7')) resolvedKey = 'CAM-Y7';
      else if (raw.includes('year 6')) resolvedKey = 'CAM-Y6';
      else if (raw.includes('year 5')) resolvedKey = 'CAM-Y5';
      else if (raw.includes('year 4')) resolvedKey = 'CAM-Y4';
      else if (raw.includes('year 3')) resolvedKey = 'CAM-Y3';
      else if (raw.includes('year 2')) resolvedKey = 'CAM-Y2';
      else resolvedKey = 'CAM-Y1';
    }
  }

  const bank = TUTOR_ASSESSMENT_BANKS[resolvedKey] || TUTOR_ASSESSMENT_BANKS['ET-G5'];
  const baseQuestions = bank && Array.isArray(bank.questions) && bank.questions.length > 0 ? bank.questions : TUTOR_ASSESSMENT_BANKS['ET-G5'].questions;

  const localizedQuestions = baseQuestions.map(q => {
    if (cleanLocale !== 'en' && q.translations && q.translations[cleanLocale]) {
      const tr = q.translations[cleanLocale];
      return {
        ...q,
        question: tr.question || q.question,
        options: tr.options ? [...tr.options] : q.options,
        explanation: tr.explanation || q.explanation,
        subject: tr.subject || q.subject,
      };
    }
    return q;
  });

  if (cacheKey) {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ ownerUid: resolvedUid, questions: localizedQuestions }));
    } catch {}
  }

  return localizedQuestions;
}

export function resolveTrackKeyFromMetadata(curriculum?: string, gradeOrYear?: string): string {
  const curr = (curriculum || '').toLowerCase();
  const grade = (gradeOrYear || '').toLowerCase();
  const combined = `${curr} ${grade}`;

  // 1. French System Aliases
  if (combined.includes('terminale')) return 'CAM-Y13';
  if (combined.includes('1ère') || combined.includes('premiere')) return 'CAM-Y12';
  if (combined.includes('2nde') || combined.includes('seconde')) return 'CAM-Y11';
  if (combined.includes('3ème') || combined.includes('3e')) return 'CAM-Y10';
  if (combined.includes('4ème') || combined.includes('4e')) return 'CAM-Y9';
  if (combined.includes('5ème') || combined.includes('5e')) return 'CAM-Y8';
  if (combined.includes('6ème') || combined.includes('6e')) return 'CAM-Y7';
  if (combined.includes('cm2')) return 'CAM-Y6';
  if (combined.includes('cm1')) return 'CAM-Y5';
  if (combined.includes('ce2')) return 'CAM-Y4';
  if (combined.includes('ce1')) return 'CAM-Y3';
  if (combined.includes('cp')) return 'CAM-Y2';

  // 2. IB System
  if (combined.includes('ib') || combined.includes('international baccalaureate')) {
    if (combined.includes('dp') || combined.includes('diploma') || combined.includes('11') || combined.includes('12')) return 'IB-DP';
    if (combined.includes('myp') || combined.includes('middle') || combined.includes('6') || combined.includes('7') || combined.includes('8') || combined.includes('9') || combined.includes('10')) return 'IB-MYP';
    return 'IB-PYP';
  }

  // 3. American System
  if (combined.includes('american') || combined.includes('us ') || combined.includes('common core') || combined.includes('sat') || combined.includes('ap ')) {
    if (combined.includes('high') || combined.includes('9') || combined.includes('10') || combined.includes('11') || combined.includes('12') || combined.includes('ap') || combined.includes('sat')) return 'US-HIGH';
    if (combined.includes('middle') || combined.includes('6') || combined.includes('7') || combined.includes('8')) return 'US-MID';
    return 'US-ELEM';
  }

  // 4. British / Cambridge / Commonwealth (Key Stages, Forms, IGCSE, A-Level)
  if (combined.includes('key stage 3') || combined.includes('ks3')) return 'CAM-Y8';
  if (combined.includes('key stage 2') || combined.includes('ks2')) return 'CAM-Y5';
  if (combined.includes('key stage 1') || combined.includes('ks1')) return 'CAM-Y2';
  if (combined.includes('form 6') || combined.includes('a-level') || combined.includes('as-level') || combined.includes('a level')) return 'CAM-Y13';
  if (combined.includes('form 5') || combined.includes('form 4') || combined.includes('igcse') || combined.includes('o-level')) return 'CAM-Y11';
  if (combined.includes('form 3')) return 'CAM-Y10';
  if (combined.includes('form 2')) return 'CAM-Y9';
  if (combined.includes('form 1')) return 'CAM-Y8';

  if (curr.includes('cambridge') || curr.includes('igcse') || curr.includes('british') || curr.includes('o-level') || curr.includes('a-level') || curr.includes('as-level')) {
    if (combined.includes('13') || combined.includes('a level') || combined.includes('a-level')) return 'CAM-Y13';
    if (combined.includes('12') || combined.includes('as level') || combined.includes('as-level')) return 'CAM-Y12';
    if (combined.includes('11') || combined.includes('igcse') || combined.includes('upper')) return 'CAM-Y11';
    if (combined.includes('10')) return 'CAM-Y10';
    if (combined.includes('9') || combined.includes('checkpoint')) return 'CAM-Y9';
    if (combined.includes('8')) return 'CAM-Y8';
    if (combined.includes('7')) return 'CAM-Y7';
    if (combined.includes('6')) return 'CAM-Y6';
    if (combined.includes('5')) return 'CAM-Y5';
    if (combined.includes('4')) return 'CAM-Y4';
    if (combined.includes('3')) return 'CAM-Y3';
    if (combined.includes('2')) return 'CAM-Y2';
    return 'CAM-Y1';
  }

  // 5. Universal Numeric Extraction (Lowest Grade Rule for Indian Class/Standard, German, Australian, Canadian, etc.)
  const gradeMatches = combined.match(/(?:grade|year|class|standard|std|g|y|form)\s*(\d+)/gi);
  if (gradeMatches && gradeMatches.length > 0) {
    const numbers = gradeMatches
      .map((m) => {
        const numMatch = m.match(/\d+/);
        return numMatch ? parseInt(numMatch[0], 10) : 999;
      })
      .filter((n) => !isNaN(n) && n >= 1 && n <= 13);
    
    if (numbers.length > 0) {
      const lowestNum = Math.min(...numbers);
      if (lowestNum <= 1) return combined.includes('cambridge') ? 'CAM-Y1' : 'ET-G1';
      if (lowestNum === 2) return combined.includes('cambridge') ? 'CAM-Y2' : 'ET-G2';
      if (lowestNum === 3) return combined.includes('cambridge') ? 'CAM-Y3' : 'ET-G3';
      if (lowestNum === 4) return combined.includes('cambridge') ? 'CAM-Y4' : 'ET-G4';
      if (lowestNum === 5) return combined.includes('cambridge') ? 'CAM-Y5' : 'ET-G5';
      if (lowestNum === 6) return combined.includes('cambridge') ? 'CAM-Y6' : 'ET-G6';
      if (lowestNum === 7) return combined.includes('cambridge') ? 'CAM-Y7' : 'ET-G7';
      if (lowestNum === 8) return combined.includes('cambridge') ? 'CAM-Y8' : 'ET-G8';
      if (lowestNum === 9) return combined.includes('cambridge') ? 'CAM-Y9' : 'ET-G9';
      if (lowestNum === 10) return combined.includes('cambridge') ? 'CAM-Y10' : 'ET-G10';
      if (lowestNum === 11) return combined.includes('cambridge') ? 'CAM-Y11' : 'ET-G11';
      if (lowestNum === 12) return combined.includes('cambridge') ? 'CAM-Y12' : 'ET-G12';
      if (lowestNum >= 13) return 'CAM-Y13';
    }
  }

  if (combined.includes('kg') || combined.includes('kindergarten') || combined.includes('reception') || combined.includes('pre-k') || combined.includes('early years')) return 'ET-KG';
  if (combined.includes('grade 1') || combined.includes('g1') || combined.includes('grade1')) return 'ET-G1';
  if (combined.includes('grade 2') || combined.includes('g2') || combined.includes('grade2')) return 'ET-G2';
  if (combined.includes('grade 3') || combined.includes('g3') || combined.includes('grade3')) return 'ET-G3';
  if (combined.includes('grade 4') || combined.includes('g4') || combined.includes('grade4')) return 'ET-G4';
  if (combined.includes('grade 5') || combined.includes('g5') || combined.includes('grade5')) return 'ET-G5';
  if (combined.includes('grade 6') || combined.includes('g6') || combined.includes('grade6')) return 'ET-G6';
  if (combined.includes('grade 7') || combined.includes('g7') || combined.includes('grade7')) return 'ET-G7';
  if (combined.includes('grade 8') || combined.includes('g8') || combined.includes('grade8')) return 'ET-G8';
  if (combined.includes('grade 9') || combined.includes('g9') || combined.includes('grade9')) return 'ET-G9';
  if (combined.includes('grade 10') || combined.includes('g10') || combined.includes('grade10')) return 'ET-G10';
  if (combined.includes('grade 11') || combined.includes('g11') || combined.includes('grade11')) return 'ET-G11';
  if (combined.includes('grade 12') || combined.includes('g12') || combined.includes('prep') || combined.includes('entrance') || combined.includes('grade12')) return 'ET-G12';
  if (combined.includes('uni') || combined.includes('bsc') || combined.includes('ba') || combined.includes('llb') || combined.includes('degree') || combined.includes('master') || combined.includes('software')) return 'ET-UNI';

  return 'ET-G5';
}
