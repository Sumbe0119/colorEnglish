// mobile/tool/export_sentence_builder.cjs
// "Өгүүлбэр бүтээх" тоглоомын өгөгдлийг (frontend/src/lib/sentence-builder.ts) JSON болгон экспортолно:
//   node mobile/tool/export_sentence_builder.cjs        (repo-ийн root-оос)
// → mobile/assets/content/games/sentence_builder.json
//
// Өгүүлбэр, утга, level, тогтмолууд бүгд вэбээс шууд уншигдана (гараар хуулахгүй).
// Нэмэлтээр үг бүрт ColorEnglish-ийн өгүүлбэрийн гишүүний өнгө (PARTS) өгнө:
//   s = Эзэн (subject), v = Үйл үг (verb), o = Тусагдахуун (object), m = Нөхцөл (modifier)
// Үсэг бүр нэг үгэнд харгалзана (wordsOf-ийн дараалал). Вэбд шинэ өгүүлбэр нэмбэл энд мөр нэмнэ;
// олдохгүй эсвэл үгийн тоо таарахгүй бол анхааруулга хэвлээд тэр өгүүлбэр өнгөгүй (саарал) гарна.
// Тэмдэглэгээний дүрэм (lib/grammar-ийн markup-тай ижил): туслах үг / not / going to → v,
// to-тэй инфинитив болон "that / whether ..." өгүүлбэр-тусагдахуун → o, цаг/газар/байдлын үг, угтвар
// үгтэй хэлц, холбоос (if, when, while, although …) → m. Тодотгол өгүүлбэр (who / which / that …)
// нь өөрийн тодотгож буй нэр үгийн гишүүнд багтана.
const path = require('path');
const fs = require('fs');

const repoRoot = path.resolve(__dirname, '..', '..');
require(require.resolve('sucrase/register', { paths: [repoRoot] }));

const sb = require(path.join(repoRoot, 'frontend', 'src', 'lib', 'sentence-builder.ts'));

const PARTS = {
  // ── Level 1 ──
  'I go to school today': 'svmmm',
  'She likes to read books': 'svooo',
  'We live in a city': 'svmmm',
  'He is a good doctor': 'svooo',
  'They play football on Sundays': 'svomm',
  'I have a black dog': 'svooo',
  'She drinks coffee every morning': 'svomm',
  'My mother is cooking dinner': 'ssvvo',
  'The cat is sleeping now': 'ssvvm',
  'We eat breakfast at seven': 'svomm',
  'I want some hot tea': 'svooo',
  'He works in a bank': 'svmmm',
  'It is very cold today': 'svoom',
  'They are my best friends': 'svooo',
  'She speaks English very well': 'svomm',
  'I love my little sister': 'svooo',
  'We watch TV after dinner': 'svomm',
  'He plays the guitar well': 'svoom',
  'I am very hungry now': 'svoom',
  'She has a new car': 'svooo',
  'They went to the park': 'svmmm',
  'The children are playing outside': 'ssvvm',
  'I need some cold water': 'svooo',
  'It is raining in Ulaanbaatar': 'svvmm',
  'He reads books at night': 'svomm',
  'My father drives a bus': 'ssvoo',
  'We swim in the summer': 'svmmm',
  'She is in the kitchen': 'svmmm',
  // ── Level 2 ──
  'I go to school every day': 'svmmmm',
  'She likes cats and small dogs': 'svoooo',
  'We live in a big city': 'svmmmm',
  'He is a doctor in Darkhan': 'svoomm',
  'They play football in the park': 'svommm',
  'She drinks coffee in the morning': 'svommm',
  'My brother works in a hospital': 'ssvmmm',
  'The cat sleeps on the bed': 'ssvmmm',
  "We eat breakfast at seven o'clock": 'svommm',
  'I want a cup of tea': 'svoooo',
  'It is very hot in summer': 'svoomm',
  'They are students at this school': 'svommm',
  'She speaks English and Mongolian well': 'svooom',
  'I listen to music every evening': 'svoomm',
  'He goes to bed at ten': 'svmmmm',
  'We watch a movie every Friday': 'svoomm',
  "I wake up at seven o'clock": 'svvmmm',
  'She has a small red car': 'svoooo',
  'They went to the park yesterday': 'svmmmm',
  'I call my father every Sunday': 'svoomm',
  'My mother is cooking dinner now': 'ssvvom',
  'We are happy to see you': 'svoooo',
  'I open the window every morning': 'svoomm',
  'She is reading a new book': 'svvooo',
  "The bus comes at eight o'clock": 'ssvmmm',
  'It is snowing in the mountains': 'svvmmm',
  'We need some bread and milk': 'svoooo',
  // ── Level 3 ──
  'I have a dog and a cat': 'svooooo',
  'The children are playing in the garden': 'ssvvmmm',
  'He writes a letter to his friend': 'svoommm',
  "We usually have lunch at twelve o'clock": 'smvommm',
  'My sister lives in a small town': 'ssvmmmm',
  'I like to play basketball with friends': 'svooomm',
  'They are watching TV in the room': 'svvommm',
  'He drinks a glass of milk daily': 'svoooom',
  'She is cooking rice for her family': 'svvommm',
  'I went to the shop with Bat': 'svmmmmm',
  'We go to the cinema on Saturdays': 'svmmmmm',
  'The weather is very nice in spring': 'ssvoomm',
  'My father reads the newspaper every morning': 'ssvoomm',
  'I am learning English at this school': 'svvommm',
  'They live in a big house now': 'svmmmmm',
  'She wants to buy a new phone': 'svooooo',
  'He plays the piano in the evening': 'svoommm',
  'We are going to the park tomorrow': 'svvmmmm',
  'I drink a cup of coffee daily': 'svoooom',
  'The students are listening to the teacher': 'ssvvooo',
  'My friend works at a small bank': 'ssvmmmm',
  'It is cold and windy in winter': 'svooomm',
  'She calls her mother every Sunday evening': 'svoommm',
  // ── Level 4 ──
  'She goes to work by bus every day': 'svmmmmmm',
  'I get up at six in the morning': 'svvmmmmm',
  'My brother and I play football after school': 'ssssvomm',
  'We are going to visit our grandmother tomorrow': 'svvvvoom',
  'The teacher gives us a lot of homework': 'ssvooooo',
  'He is reading a book in the library': 'svvoommm',
  'I want to learn English in one year': 'svooommm',
  'They have dinner with their family every evening': 'svommmmm',
  'She is wearing a beautiful red dress today': 'svvoooom',
  'My mother makes tea for us every morning': 'ssvommmm',
  'We watched a very good movie last night': 'svoooomm',
  'I go to the gym twice a week': 'svmmmmmm',
  'The children are swimming in the lake now': 'ssvvmmmm',
  'He works in a big hospital in Ulaanbaatar': 'svmmmmmm',
  'My sister is studying at the university now': 'ssvvmmmm',
  'We like to eat ice cream in summer': 'svoooomm',
  'I am waiting for my friend at home': 'svvooomm',
  'She bought some apples at the market yesterday': 'svoommmm',
  'They are building a new school in Darkhan': 'svvooomm',
  'The dog is sleeping under the table now': 'ssvvmmmm',
  'I drink a glass of water before breakfast': 'svoooomm',
  'We are very happy to see you again': 'svooooom',
  'He does not like to get up early': 'svvvooom',
  'Please close the door when you go out': 'mvoomsvm',
  // ── Level 5 ──
  'Yesterday we visited my grandparents in the countryside': 'msvoommm',
  'She will call you after the meeting tomorrow': 'svvommmm',
  'They did not go to school last Monday': 'svvvmmmm',
  'I am going to buy a new bicycle soon': 'svvvvooom',
  'We played basketball in the park last weekend': 'svommmmm',
  'He forgot his keys at the office again': 'svoommmm',
  'My parents will travel to Japan next spring': 'ssvvmmmm',
  'The students finished the exam before the bell rang': 'ssvoomssv',
  'Did you see the new movie last night': 'vsvooomm',
  'We are going to have a party on Friday': 'svvvvoomm',
  'She wrote a long letter to her best friend': 'svooommmm',
  'I will help you with your homework tonight': 'svvommmm',
  'The bus arrived twenty minutes late this morning': 'ssvmmmmm',
  // ── Level 6 ──
  'I have never been to the sea before': 'svmvmmmm',
  'She has already finished reading that long book': 'svmvoooo',
  'We were watching TV when the lights went out': 'svvomssvm',
  'Have you ever eaten Korean food in Ulaanbaatar': 'vsmvoomm',
  'They have lived in this city for ten years': 'svvmmmmmm',
  'He was sleeping while his mother was cooking dinner': 'svvmssvvo',
  'My brother has just bought a new phone': 'ssvmvooo',
  'It was raining when we left the house': 'svvmsvoo',
  'I have known my best friend since childhood': 'svvooomm',
  'The children were playing outside all afternoon yesterday': 'ssvvmmmm',
  'She has not seen her cousin for a long time': 'svvvoommmm',
  'We have just arrived at the airport in Tokyo': 'svmvmmmmm',
  'Somebody was knocking on the door at midnight': 'svvmmmmm',
  // ── Level 7 ──
  'You should drink more water during the hot summer': 'svvoommmm',
  'This mountain is much higher than the one near us': 'ssvoommmmm',
  'We must finish the project before the end of May': 'svvoommmmm',
  'She is the best singer in our whole school': 'svooommmm',
  'Can you speak a little more slowly please': 'vsvmmmmm',
  'My new laptop is faster than my old one': 'sssvommmm',
  'Students may not use their phones during the exam': 'svvvoommm',
  'He could swim across the river when he was young': 'svvmmmmsvo',
  'Winter in Mongolia is colder than winter in Korea': 'sssvommmm',
  'You do not have to come early tomorrow morning': 'svvvvvmmm',
  'This is the most interesting book I have read': 'svooooooo',
  'We might go camping if the weather is nice': 'svvomssvo',
  'Her little brother runs faster than anyone in the class': 'sssvmmmmmm',
  // ── Level 8 ──
  'If it rains tomorrow we will stay at home': 'msvmsvvmm',
  'The woman who lives next door is a famous doctor': 'ssssssvooo',
  'This is the restaurant where we had dinner last year': 'svoooooooo',
  'If I were rich I would travel around the world': 'msvosvvmmm',
  'The book that you gave me was really interesting': 'ssssssvoo',
  'I will lend you my car if you drive carefully': 'svvooomsvm',
  'He is the teacher whose class everyone wants to join': 'svoooooooo',
  'Unless you study harder you will fail the exam': 'msvmsvvoo',
  'The movie which we watched yesterday was about space': 'ssssssvmm',
  'When the water boils add the rice and some salt': 'mssvvooooo',
  'People who exercise every day usually feel much better': 'sssssmvoo',
  'If you heat ice it turns into water quickly': 'msvosvmmm',
  'I do not know the man who is talking to Bat': 'svvvooooooo',
  // ── Level 9 ──
  'This beautiful bridge was built more than a hundred years ago': 'sssvvmmmmmm',
  'She told me that she would come to the party': 'svoooooooo',
  'English is spoken in many countries around the world': 'svvmmmmmm',
  'The letter was sent to the wrong address by mistake': 'ssvvmmmmmm',
  'My teacher said that the test would be very easy': 'ssvooooooo',
  'The tea was too hot for the little girl to drink': 'ssvoommmmmm',
  'These old photos were taken by my grandfather in 1980': 'sssvvmmmmm',
  'He asked me whether I had seen his black jacket': 'svoooooooo',
  'The new hospital will be opened by the mayor next month': 'sssvvvmmmmm',
  'She is not old enough to drive a car yet': 'svvoooooom',
  'Thousands of trees are planted in the city every spring': 'sssvvmmmmm',
  'They said that they had never visited the Gobi desert': 'svoooooooo',
  'The homework must be handed in before Friday afternoon': 'ssvvvvmmm',
  // ── Level 10 ──
  'Although it was snowing heavily we decided to climb the mountain': 'msvvmsvoooo',
  'If she had studied harder she would have passed the exam': 'msvvmsvvvoo',
  'By the time we arrived the concert had already started': 'mmmsvssvmv',
  'I wish I could speak English as fluently as you': 'svoooooooo',
  'The man who was arrested yesterday had stolen three cars': 'ssssssvvoo',
  'Even though he was tired he kept working until midnight': 'mmsvosvomm',
  'She has been learning English since she was six years old': 'svvvomsvooo',
  'Nobody knew why the old factory had been closed so suddenly': 'svooooooooo',
  'The faster you finish your work the sooner you can leave': 'mmsvoommsvv',
  'It is important that children learn to read at an early age': 'svomsvoommmm',
  'He would have caught the train if he had left earlier': 'svvvoomsvvm',
  'We have been waiting for the bus for almost an hour': 'svvvooommmm',
  'Despite the heavy traffic they managed to arrive on time': 'mmmmsvoomm',
};

let warnings = 0;
function partsFor(p) {
  const n = sb.wordCount(p);
  const code = PARTS[p.answer];
  if (!code) {
    console.warn(`! өнгө алга: "${p.answer}"`);
    warnings++;
    return null;
  }
  if (code.length !== n || /[^svom]/.test(code)) {
    console.warn(`! өнгөний урт буруу (${code.length} ≠ ${n}): "${p.answer}"`);
    warnings++;
    return null;
  }
  return code;
}

const data = {
  constants: {
    roundsPerGame: sb.ROUNDS_PER_GAME,
    levelCount: sb.LEVEL_COUNT,
    baseRoundSeconds: sb.BASE_ROUND_SECONDS,
    secondsPerExtraWord: sb.SECONDS_PER_EXTRA_WORD,
    secondsPerWord: sb.SECONDS_PER_WORD,
    minWords: sb.MIN_WORDS,
    maxWords: sb.MAX_WORDS,
    pointsWithTip: sb.POINTS_WITH_TIP,
    pointsPerWord: sb.POINTS_PER_WORD,
    bonusMax: sb.BONUS_MAX,
  },
  levels: sb.SENTENCE_LEVELS.map((lv) => ({
    level: lv.level,
    title: lv.title,
    grammar: lv.grammar,
    sentences: lv.sentences.map((p) => {
      const out = { answer: p.answer, mn: p.mn };
      if (p.alt && p.alt.length) out.alt = p.alt;
      const parts = partsFor(p);
      if (parts) out.parts = parts;
      return out;
    }),
  })),
};

const unused = Object.keys(PARTS).filter((k) => !sb.SENTENCE_PUZZLES.some((p) => p.answer === k));
for (const k of unused) console.warn(`! вэбд байхгүй өгүүлбэрийн өнгө: "${k}"`);

const outDir = path.join(__dirname, '..', 'assets', 'content', 'games');
fs.mkdirSync(outDir, { recursive: true });
const file = path.join(outDir, 'sentence_builder.json');
fs.writeFileSync(file, JSON.stringify(data));
const total = data.levels.reduce((n, l) => n + l.sentences.length, 0);
console.log(`games/sentence_builder.json  ${(fs.statSync(file).size / 1024).toFixed(1)} KB · ${total} өгүүлбэр · ${warnings} анхааруулга`);
