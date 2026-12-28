// frontend/src/lib/grammar/a1/rule-09.ts
// A1 дүрэм 9: have / has
// Агуулгыг гараар засаж болно. `en` талбарын markup: [текст](s|v|o|m) — s эзэн, v үйл үг, o тусагдахуун, m нөхцөл.
import type { GrammarRule } from '../types';

const quizHint = "Эзэн болон do, does орсон эсэхийг шалгаарай.";

export const rule09: GrammarRule = {
  id: 9,
  title: 'have / has',
  titleMn: 'have / has — …-тай байх, эзэмших',
  hook: "Өөрт болон бусдад юу байгааг хэлнэ.",
  summary: "«Надад дугуй байдаг» гэхдээ англиар I have a bike гэнэ. He, she, it дээр has болно. Харин Does орсон асуултад have хэвээр үлдэнэ.",
  selfCheck: { prompt: "Тэр эмэгтэй хоёр мууртай.", answer: "She has two cats." },
  structure: 'I/You/We/They + have · He/She/It + has',
  structureParts: [
    { text: 'I/You/We/They', part: 'subject' },
    { text: 'have', part: 'verb' },
    { text: '·', part: 'plain' },
    { text: 'He/She/It', part: 'subject' },
    { text: 'has', part: 'verb' },
  ],
  tip: 'He / She / It → has. Харин do/does, don\'t/doesn\'t гарч ирмэгц has «нуугдаад» дахин have болно: She has → Does she have? · She doesn\'t have.',
  examples: [
    { en: '[I](s) [have](v) [a bicycle](o).', mn: 'Би унадаг дугуйтай.' },
    { en: '[She](s) [has](v) [a cat](o).', mn: 'Тэр мууртай.' },
    { en: '[We](s) [have](v) [breakfast](o) [at 8](m).', mn: 'Бид 8 цагт өглөөний цай уудаг.' },
    { en: '[They](s) [have](v) [two children](o).', mn: 'Тэд хоёр хүүхэдтэй.' },
  ],
  useCases: [
    {
      title: 'Эзэмшил',
      description: 'Ямар нэг зүйлтэй байгаагаа хэлнэ. Монголоор «-тай/-тэй» гэж хэлдэг бүх зүйл энд орно: утастай, цүнхтэй, машинтай.',
      examples: [
        { en: '[I](s) [have](v) [a phone](o).', mn: 'Би утастай.' },
        { en: '[She](s) [has](v) [a new bag](o).', mn: 'Тэр шинэ цүнхтэй.' },
        { en: '[They](s) [have](v) [a car](o).', mn: 'Тэд машинтай.' },
      ],
    },
    {
      title: 'Гэр бүл, харилцаа',
      description: 'Ах, эгч, хүүхэд, найз зэрэг хэн нэгэнтэй холбоотой байгаагаа хэлнэ. Тооны дараа нэр үг олон тоонд орохыг анхаараарай: two brothers.',
      examples: [
        { en: '[I](s) [have](v) [two brothers](o).', mn: 'Би хоёр ахтай.' },
        { en: '[He](s) [has](v) [three children](o).', mn: 'Тэр гурван хүүхэдтэй.' },
        { en: '[We](s) [have](v) [many friends](o).', mn: 'Бид олон найзтай.' },
      ],
    },
    {
      title: 'Шинж, хэсэг',
      description: 'Хүн, амьтан, юм ямар хэсэг, ямар шинжтэйг хэлнэ. Нүдний өнгө, өрөөний тоо, чихний хэлбэр — бүгд have/has.',
      examples: [
        { en: '[She](s) [has](v) [blue eyes](o).', mn: 'Тэр цэнхэр нүдтэй.' },
        {
          en: '[The house](s) [has](v) [three bedrooms](o).',
          mn: 'Байшин гурван унтлагын өрөөтэй.',
        },
        { en: '[The dog](s) [has](v) [long ears](o).', mn: 'Нохой урт чихтэй.' },
      ],
    },
    {
      title: 'Өвчин, зовиур',
      description: 'Нийтлэг зовиурыг have + нэр үг хэлбэрээр хэлнэ. Монголоор «толгой өвдөж байна» гэдэг бол англиар «толгойн өвчинтэй» гэсэн бүтэц.',
      examples: [
        { en: '[I](s) [have](v) [a headache](o).', mn: 'Миний толгой өвдөж байна.' },
        { en: '[She](s) [has](v) [a cold](o).', mn: 'Тэр ханиад хүрсэн байна.' },
        { en: '[He](s) [has](v) [a toothache](o).', mn: 'Түүний шүд өвдөж байна.' },
      ],
    },
    {
      title: 'Тогтсон үйлдлийн хэллэг',
      description: 'have breakfast / lunch / dinner, have a shower, have a rest, have fun гэх мэт. Энд have нь эзэмших биш, «хийх» гэсэн утгатай.',
      examples: [
        { en: '[We](s) [have](v) [lunch](o) [at noon](m).', mn: 'Бид үд дунд өдрийн хоол иддэг.' },
        {
          en: '[I](s) [have](v) [a shower](o) [every morning](m).',
          mn: 'Би өглөө бүр шүршүүрт ордог.',
        },
        { en: '[Have](v) [fun](o)!', mn: 'Сайхан өнгөрүүлээрэй!' },
      ],
    },
  ],
  forms: [
    {
      structure: 'I/You/We/They + have · He/She/It + has',
      examples: [
        { en: '[I](s) [have](v) [a bike](o).', mn: 'Би дугуйтай.' },
        { en: '[She](s) [has](v) [a bike](o).', mn: 'Тэр дугуйтай.' },
        { en: '[My parents](s) [have](v) [a big house](o).', mn: 'Аав ээж маань том байшинтай.' },
      ],
      label: 'Батлах',
    },
    {
      structure: 'Subject + don\'t / doesn\'t + have',
      examples: [
        { en: '[I](s) [don\'t have](v) [a car](o).', mn: 'Би машингүй.' },
        { en: '[He](s) [doesn\'t have](v) [a car](o).', mn: 'Тэр машингүй.' },
        { en: '[We](s) [don\'t have](v) [time](o).', mn: 'Бидэнд цаг алга.' },
      ],
      label: 'Үгүйсгэх',
    },
    {
      structure: 'Do / Does + subject + have …?',
      examples: [
        { en: '[Do](v) [you](s) [have](v) [a pen](o)?', mn: 'Танд үзэг байна уу?' },
        { en: '[Does](v) [she](s) [have](v) [a sister](o)?', mn: 'Тэр эгчтэй юу?' },
        { en: '[What](m) [do](v) [you](s) [have](v) [in your bag](m)?', mn: 'Цүнхэндээ юутай вэ?' },
      ],
      label: 'Асуух',
    },
    {
      structure: 'Yes, I/you/we/they do. · Yes, he/she/it does. · No, … don\'t / doesn\'t.',
      examples: [
        { en: '[Yes](o), [I](s) [do](v).', mn: 'Тийм ээ, (байгаа).' },
        { en: '[No](o), [she](s) [doesn\'t](v).', mn: 'Үгүй, (байхгүй).' },
      ],
      label: 'Богино хариулт',
    },
  ],
  notes: [
    'has нь зөвхөн энгийн одоо цагийн he/she/it батлах өгүүлбэрт орно: She has, He has, It has, My mother has. Бусад бүх эзэн have авна.',
    'Үгүйсгэх, асуух хэлбэрт does/doesn\'t гуравдугаар биеийг аль хэдийн заасан тул has биш have: «Does she have a cat?», «She doesn\'t have a cat.» «Does she has…?» гэж хэлэхгүй.',
    'Нэмэлт: Британийн англи хэлэнд эзэмшил заахад have got / has got маш түгээмэл: «I\'ve got a car.» = «I have a car.», «She\'s got a cat.» = «She has a cat.»',
    'have олон тогтсон хэллэгт ордог тул үргэлж «байх / эзэмших» гэж шууд орчуулж болохгүй: have breakfast = өглөөний цай уух, have a shower = шүршүүрт орох, have fun = сайхан өнгөрүүлэх.',
    'Эзэмшил, харилцаа, зовиур хэлэхэд be (am/is/are) огт хэрэггүй. «I have a headache.» гэнэ, «I am have» гэхгүй. Эзний дараа шууд have/has тавина.',
    'Эзэмших утгаараа have бол төлөв заасан үйл үг тул -ing хэлбэрт ордоггүй: «I am having a car» буруу. Харин have lunch, have a shower гэх үйлдлийг «I\'m having lunch.» гэж болно.',
  ],
  commonMistakes: [
    {
      wrong: 'She have a cat.',
      correct: 'She has a cat.',
      explanation: 'She бол гуравдугаар биеийн ганц тоо. Батлах өгүүлбэрт he/she/it заавал has авна; have нь I/You/We/They-д л таарна.',
    },
    {
      wrong: 'Does he has a car?',
      correct: 'Does he have a car?',
      explanation: 'Does аль хэдийн he-г заасан. Гуравдугаар биеийн тэмдэг нэг өгүүлбэрт хоёр удаа орохгүй, тиймээс does-ийн дараа үйл үгийн үндсэн хэлбэр have.',
    },
    {
      wrong: 'I am have a headache.',
      correct: 'I have a headache.',
      explanation: 'Монголоор «өвдөж байна» гэхэд байгаа «байна» англиар am болдоггүй. Эзэмшил, зовиурт be хэрэггүй: эзэн + have + нэр үг.',
    },
    {
      wrong: 'I have two brother.',
      correct: 'I have two brothers.',
      explanation: 'Монголоор «хоёр ах» гэж ганц тоогоор хэлдэг ч англиар тооны дараа нэр үг олон тоонд орно: two brothers, three children.',
    },
  ],
  mongolianContrast: {
    title: 'Монгол хэлтэй харьцуулбал',
    points: [
      'Монгол хэлэнд have гэсэн тусдаа үйл үг байхгүй. Эзэмшлийг «-тай/-тэй/-той» залгавар (Би машинтай) эсвэл «Надад машин бий» гэж хэлдэг. Англиар заавал эзэн + have + тусагдахуун: «I have a car.» «Надад» гэдгээс болж «To me a car» гэж орчуулж болохгүй.',
      'Монголоор «Надад муур бий», «Түүнд муур бий» — эзэн солигдсон ч «бий» өөрчлөгдөхгүй. Англиар эзэн солигдоход have → has болно: I have, she has. Энэ өөрчлөлт монголд байхгүй учраас «She have» гэх алдаа хамгийн их гардаг.',
      'Монголоор «Би машинтай» — ялгац гишүүн байхгүй, тооны дараа нэр үг ганц тоогоор: «хоёр ах». Англиар ганц тоологдох зүйлд a/an заавал (I have a car), тооны дараа олон тоо (two brothers).',
      'Монголоор «Толгой өвдөж байна» — эзэн нь толгой, үйл үг нь өвдөх. Англиар эзэн нь хүн, зовиур нь нэр үг: «I have a headache.» «Байна» гэдгээс болж am/is нэмэх хэрэггүй. «Ханиад хүрсэн» = have a cold.',
    ],
  },
  dialogue: [
    {
      en: '[Do](v) [you](s) [have](v) [a pet](o)?',
      mn: 'Чи гэрийн тэжээвэр амьтантай юу?',
      speaker: 'Tuya',
    },
    {
      en: '[Yes](o), [I](s) [do](v). [I](s) [have](v) [a dog](o). [His name](s) [is](v) [Bankhar](o).',
      mn: 'Тийм ээ. Би нохойтой. Нэрийг нь Банхар гэдэг.',
      speaker: 'Naran',
    },
    {
      en: '[Does](v) [your sister](s) [have](v) [a pet](o) [too](m)?',
      mn: 'Эгч чинь бас амьтантай юу?',
      speaker: 'Tuya',
    },
    {
      en: '[No](o), [she](s) [doesn\'t](v). [She](s) [has](v) [a small flat](o).',
      mn: 'Үгүй. Тэр жижигхэн байртай.',
      speaker: 'Naran',
    },
    {
      en: '[I](s) [have](v) [two cats](o). [Come](v) and [see](v) [them](o)!',
      mn: 'Би хоёр мууртай. Ирж хараарай!',
      speaker: 'Tuya',
    },
    {
      en: '[Great](o)! [I](s) [have](v) [time](o) [after school](m).',
      mn: 'Тэгье! Хичээлийн дараа би завтай.',
      speaker: 'Naran',
    },
  ],
  quiz: [
    {
      hint: quizHint,
      id: '9-1',
      explanation: "Emma нь ганц хүн тул одоо цагт has орно.",
      ruleId: 9,
      kind: 'fill',
      question: 'Emma ___ a new phone.',
      options: ['have', 'has', 'having', 'haves'],
      answer: 'has',
    },
    {
      hint: quizHint,
      id: '9-2',
      explanation: "He-тэй doesn’t хэрэглэж, has-ийг have болгож буцаана.",
      ruleId: 9,
      kind: 'fill',
      question: 'He ___ a bike, so he walks to school.',
      options: ['doesn\'t have', 'don\'t have', 'doesn\'t has', 'not have'],
      answer: 'doesn\'t have',
    },
    {
      hint: quizHint,
      id: '9-3',
      explanation: "Does орсон асуултад has дахин хэрэглэхгүй. Does she have …? гэж асууна.",
      ruleId: 9,
      kind: 'correct',
      question: "Тэр охин эгч эсвэл эмэгтэй дүүтэй эсэхийг асууна уу.",
      options: [
        'Does she have a sister?',
        'Does she has a sister?',
        'Do she have a sister?',
        'She have a sister?',
      ],
      answer: 'Does she have a sister?',
    },
    {
      hint: quizHint,
      id: '9-4',
      explanation: "«Толгой өвдөж байна» гэдгийг I have a headache гэж хэлж болно. Headache-ийн өмнө a орно.",
      ruleId: 9,
      kind: 'translate',
      question: 'Миний толгой өвдөж байна.',
      options: ['I have a headache.', 'I am have a headache.', 'I has a headache.', 'My head is a headache.'],
      answer: 'I have a headache.',
    },
    {
      hint: quizHint,
      id: "a1-9-5", ruleId: 9, kind: "fill",
      question: "My aunt ___ a car.",
      options: ["have","has","having","haves"], answer: "has",
      explanation: "My aunt нь нэг хүн учраас has орно.",
    },
    {
      hint: quizHint,
      id: "a1-9-6", ruleId: 9, kind: "fill",
      question: "Do you ___ time to talk?",
      options: ["have","has","having","haves"], answer: "have",
      explanation: "Do you-ийн араас have хувирахгүй.",
    },
    {
      hint: quizHint,
      id: "a1-9-7", ruleId: 9, kind: "fill",
      question: "My cousins ___ a farm.",
      options: ["have","has","having","haves"], answer: "have",
      explanation: "Cousins нь олон тоо тул have орно.",
    },
    {
      hint: quizHint,
      id: "a1-9-8", ruleId: 9, kind: "fill",
      question: "She doesn't ___ a ticket.",
      options: ["have","has","having","haves"], answer: "have",
      explanation: "Doesn’t-ийн дараа has нь have болдог.",
    },
    {
      hint: quizHint,
      id: "a1-9-9", ruleId: 9, kind: "fill",
      question: "He ___ a new coat.",
      options: ["have","has","having","haves"], answer: "has",
      explanation: "He-тэй эзэмшлийг has гэж хэлнэ.",
    },
    {
      hint: quizHint,
      id: "a1-9-10", ruleId: 9, kind: "fill",
      question: "Does the room ___ a window?",
      options: ["have","has","having","haves"], answer: "have",
      explanation: "Does the room гэж эхэлсэн тул have үндсэн хэлбэрээрээ орно.",
    },
  ],
};
