// frontend/src/lib/grammar/a1/rule-10.ts
// A1 дүрэм 10: There is / There are
// Агуулгыг гараар засаж болно. `en` талбарын markup: [текст](s|v|o|m) — s эзэн, v үйл үг, o тусагдахуун, m нөхцөл.
import type { GrammarRule } from '../types';

const quizHint = "Байгаа зүйлийг тоолж болох уу? Хэдэн зүйл байна вэ?";

export const rule10: GrammarRule = {
  id: 10,
  title: 'There is / There are',
  titleMn: 'Юу байна, юу байдгийг хэлэх',
  hook: "Өрөөнд юу байгааг танилцуулна.",
  summary: "«Ширээн дээр ном байна» гэдгийг номын тооноос хамаарч There is a book эсвэл There are books гэж эхлүүлнэ. Хаана байгааг нь дараа нь нэмнэ. Ус шиг тоолдоггүй зүйлд there is хэрэглэнэ.",
  selfCheck: { prompt: "Өрөөнд хоёр сандал байна.", answer: "There are two chairs in the room." },
  structure: 'There + is / are + noun + place',
  structureParts: [
    { text: 'There', part: 'subject' },
    { text: 'is / are', part: 'verb' },
    { text: 'noun', part: 'object' },
    { text: 'place', part: 'modifier' },
  ],
  tip: 'Ардах нэр үгээ хараарай: нэг юм эсвэл үл тоологдох (a book, some water) → There is · олон (two cats, many students) → There are.',
  examples: [
    { en: '[There](s) [is](v) [a book](o) [on the desk](m).', mn: 'Ширээн дээр ном байна.' },
    { en: '[There](s) [are](v) [two cats](o) [outside](m).', mn: 'Гадаа хоёр муур байна.' },
    { en: '[There](s) [is](v) [some water](o) [in the bottle](m).', mn: 'Лонхонд жаахан ус байна.' },
    { en: '[There](s)[\'s](v) [a shop](o) [near here](m).', mn: 'Энд ойрхон дэлгүүр бий.' },
  ],
  useCases: [
    {
      title: 'Нэг хүн, нэг юм байгааг хэлэх',
      description: 'Ганц тооны тоологдох нэр үгтэй There is хэрэглэнэ. Нэр үгийн өмнө a / an ялгац гишүүн заавал орно: a park, a student, a problem.',
      examples: [
        {
          en: '[There](s) [is](v) [a park](o) [near here](m).',
          mn: 'Энд ойрхон цэцэрлэгт хүрээлэн байдаг.',
        },
        { en: '[There](s) [is](v) [a student](o) [outside](m).', mn: 'Гадаа нэг оюутан байна.' },
        { en: '[There](s) [is](v) [a problem](o).', mn: 'Нэг асуудал байна.' },
      ],
    },
    {
      title: 'Олон хүн, олон юм байгааг хэлэх',
      description: 'Олон тооны нэр үгтэй There are хэрэглэнэ. Тоо (two, three), many, some гэсэн үгс олон тоог дохионо. Нэр үг өөрөө -s авсан байхыг мартуузай: three shops.',
      examples: [
        {
          en: '[There](s) [are](v) [three shops](o) [on this street](m).',
          mn: 'Энэ гудамжинд гурван дэлгүүр байдаг.',
        },
        { en: '[There](s) [are](v) [many students](o) [here](m).', mn: 'Энд олон оюутан байна.' },
        {
          en: '[There](s) [are](v) [some apples](o) [in the bag](m).',
          mn: 'Цүнхэнд хэдэн алим байна.',
        },
      ],
    },
    {
      title: 'Үл тоологдох нэр үгтэй',
      description: 'milk, water, coffee, money гэх мэт үл тоологдох нэр үг олон тоо болдоггүй. Тиймээс үргэлж There is. Батлах өгүүлбэрт some нэмбэл «жаахан, хэсэг» гэсэн утга өгнө.',
      examples: [
        {
          en: '[There](s) [is](v) [some milk](o) [in the fridge](m).',
          mn: 'Хөргөгчинд жаахан сүү байна.',
        },
        { en: '[There](s) [is](v) [water](o) [on the floor](m).', mn: 'Шалан дээр ус байна.' },
      ],
    },
    {
      title: 'Байхгүйг хэлэх',
      description: 'is / are-ийн ард not залгаж товчилно: There isn\'t / There aren\'t. Үгүйсгэх өгүүлбэрт some биш, any хэрэглэнэ.',
      examples: [
        { en: '[There](s) [isn\'t](v) [a bank](o) [here](m).', mn: 'Энд банк байхгүй.' },
        { en: '[There](s) [aren\'t](v) [any chairs](o).', mn: 'Сандал огт байхгүй.' },
        { en: '[There](s) [isn\'t](v) [any milk](o).', mn: 'Сүү байхгүй.' },
      ],
    },
    {
      title: 'Байгаа эсэхийг асуух',
      description: 'is / are-ийг there-ийн урд гаргана: Is there …? / Are there …? Асуултад any түгээмэл. Богино хариулт: Yes, there is. / No, there aren\'t.',
      examples: [
        { en: '[Is](v) [there](s) [a bathroom](o)?', mn: 'Ариун цэврийн өрөө байдаг уу?' },
        { en: '[Are](v) [there](s) [any questions](o)?', mn: 'Асуулт байна уу?' },
        { en: '[Is](v) [there](s) [any coffee](o)?', mn: 'Кофе байна уу?' },
      ],
    },
  ],
  forms: [
    {
      structure: 'There is + ганц тоо / үл тоологдох · There are + олон тоо',
      examples: [
        { en: '[There](s) [is](v) [a café](o).', mn: 'Кафе байдаг.' },
        { en: '[There](s) [are](v) [two cafés](o).', mn: 'Хоёр кафе байдаг.' },
        { en: '[There](s)[\'s](v) [a café](o) [near here](m).', mn: 'Энд ойрхон кафе бий.' },
      ],
      label: 'Батлах',
    },
    {
      structure: 'There isn\'t … · There aren\'t …',
      examples: [
        { en: '[There](s) [isn\'t](v) [a lift](o).', mn: 'Лифт байхгүй.' },
        { en: '[There](s) [aren\'t](v) [any taxis](o).', mn: 'Такси байхгүй.' },
      ],
      label: 'Үгүйсгэх',
    },
    {
      structure: 'Is there …? · Are there …?',
      examples: [
        { en: '[Is](v) [there](s) [a shop](o)?', mn: 'Дэлгүүр байдаг уу?' },
        { en: '[Are](v) [there](s) [any shops](o)?', mn: 'Дэлгүүрүүд байдаг уу?' },
      ],
      label: 'Асуух',
    },
    {
      structure: 'Yes, there is / are. · No, there isn\'t / aren\'t.',
      examples: [
        { en: '[Yes](o), [there](s) [is](v).', mn: 'Тийм, байдаг.' },
        { en: '[No](o), [there](s) [aren\'t](v).', mn: 'Үгүй, байхгүй.' },
        { en: '[Yes](o), [there](s) [are](v).', mn: 'Тийм, байдаг.' },
      ],
      label: 'Богино хариулт',
    },
  ],
  signalWords: ['a / an', 'some', 'any', 'many', 'two, three …'],
  notes: [
    'There is-ийг ярианд There\'s гэж товчилно: There\'s a shop near here. Харин There are-ийг ихэвчлэн товчилдоггүй, бүтнээр нь хэлнэ.',
    'Олон тооны нэр үгтэй батлах өгүүлбэрт стандарт, бичгийн хэлээр There are хэрэглэнэ. Ярианд «There\'s two cafés» гэж сонсогдож болох ч шалгалт, бичгийн ажилд There are гэж бичээрэй.',
    'some нь батлах өгүүлбэрт, any нь асуух болон үгүйсгэх хэлбэрт түгээмэл: There is some water. · Is there any water? · There isn\'t any water.',
    'There is / There are шинэ зүйлийг анх танилцуулна. It is / They are нь өмнө дурдсан зүйлээ тайлбарлана: There is a park near here. It is very big.',
    'Хэлбэрийг зөвхөн ардах нэр үг шийднэ: a, an, one эсвэл some + үл тоологдох нэр үг → is; two, three, many, some + олон тооны нэр үг → are.',
    'Богино хариултад нэр үгээ давтахгүй: Is there a bank? — Yes, there is. / No, there isn\'t. «Yes, there is a bank» гэж бүтнээр хэлэх шаардлагагүй.',
  ],
  commonMistakes: [
    {
      wrong: 'There is two students.',
      correct: 'There are two students.',
      explanation: 'two students олон тоо. Хэлбэрийг There биш, ардах нэр үг шийднэ. Олон тоо → are.',
    },
    {
      wrong: 'Are there a bank?',
      correct: 'Is there a bank?',
      explanation: 'a bank ганц тоо. Асуултад ч мөн адил: ганц тоо → Is there, олон тоо → Are there.',
    },
    {
      wrong: 'It is a park near my house.',
      correct: 'There is a park near my house.',
      explanation: '«Байдаг» гэж шинээр танилцуулж байгаа тул There is. It is бол өмнө дурдсан зүйлийг тайлбарлахад л тохирно.',
    },
    {
      wrong: 'There is a milk in the fridge.',
      correct: 'There is some milk in the fridge.',
      explanation: 'milk үл тоологдох нэр үг тул a / an авахгүй. Оронд нь some хэрэглэнэ эсвэл ялгац гишүүнгүй орхино: There is milk.',
    },
  ],
  mongolianContrast: {
    title: 'Монгол хэлтэй харьцуулбал',
    points: [
      'Монголоор «Ширээн дээр ном байна» — нэр үг өгүүлбэрийн дунд, «байна» хамгийн сүүлд. Англиар дараалал урвуу: эхлээд There is, дараа нь нэр үг, хамгийн сүүлд газар: There is a book on the desk.',
      'There-ийг «тэнд» гэж орчуулах хэрэггүй. «There is a park» гэдэг нь «Тэнд цэцэрлэгт хүрээлэн байна» биш, зүгээр л «Цэцэрлэгт хүрээлэн байдаг». Хаана байгааг хэлэх бол төгсгөлд нь near here, in the bag гэж тусад нь нэмнэ.',
      'Монголоор «байна» тоогоор өөрчлөгддөггүй: «Нэг муур байна», «Хоёр муур байна». Англиар нэр үгээ дагаж is / are солигдоно, нэр үг ч -s авна: There is a cat. / There are two cats.',
      'Монголоор «гурван оюутан» гэхэд нэр үг ганц тоонд үлдэнэ, ялгац гишүүн ч байхгүй. Англиар тооны дараа -s заавал (three students), ганц тооны нэр үгийн өмнө a / an заавал (a student).',
    ],
  },
  dialogue: [
    {
      en: '[Is](v) [there](s) [a shop](o) [near your house](m)?',
      mn: 'Танай гэрийн ойролцоо дэлгүүр байдаг уу?',
      speaker: 'Saraa',
    },
    {
      en: '[Yes](o), [there](s) [is](v). [There](s)[\'s](v) [a small shop](o) [on the corner](m).',
      mn: 'Байдаг. Булан дээр жижиг дэлгүүр бий.',
      speaker: 'Bat',
    },
    { en: '[Are](v) [there](s) [any cafés](o)?', mn: 'Кафе байдаг уу?', speaker: 'Saraa' },
    {
      en: '[No](o), [there](s) [aren\'t](v). But [there](s) [are](v) [two restaurants](o) [on the next street](m).',
      mn: 'Үгүй ээ, байхгүй. Харин дараагийн гудамжинд хоёр ресторан бий.',
      speaker: 'Bat',
    },
    { en: '[Is](v) [there](s) [a park](o)?', mn: 'Цэцэрлэгт хүрээлэн байдаг уу?', speaker: 'Saraa' },
    {
      en: '[Yes](o), [there](s) [is](v). [There](s) [is](v) [a big park](o) [behind the school](m).',
      mn: 'Байдаг. Сургуулийн ард том цэцэрлэгт хүрээлэн бий.',
      speaker: 'Bat',
    },
  ],
  quiz: [
    {
      hint: quizHint,
      id: '10-1',
      explanation: "Three students нь олон тоо тул There are гэж эхэлнэ.",
      ruleId: 10,
      kind: 'fill',
      question: '___ three students in the classroom.',
      options: ['There is', 'There are', 'It is', 'They is'],
      answer: 'There are',
    },
    {
      hint: quizHint,
      id: '10-2',
      explanation: "Milk-ийг энд ширхгээр тоолоогүй тул Is there any milk …? гэж асууна.",
      ruleId: 10,
      kind: 'fill',
      question: "___ any milk in the fridge? (ердийн асуултын дараалал)",
      options: ['Is there', 'Are there', 'There is', 'Is it'],
      answer: 'Is there',
    },
    {
      hint: quizHint,
      id: '10-3',
      explanation: "Chairs нь олон тоо. Нэг ч сандал байхгүйг There aren’t any chairs гэж хэлнэ.",
      ruleId: 10,
      kind: 'correct',
      question: "Өрөөнд нэг ч сандал байхгүйг аль өгүүлбэр зөв илэрхийлсэн бэ?",
      options: [
        'There aren\'t any chairs in the room.',
        'There isn\'t any chairs in the room.',
        'There aren\'t a chairs in the room.',
        'There not are any chairs in the room.',
      ],
      answer: 'There aren\'t any chairs in the room.',
    },
    {
      hint: quizHint,
      id: '10-4',
      explanation: "Нэг цэцэрлэгт хүрээлэн байгааг танилцуулж байгаа тул There is a park гэнэ.",
      ruleId: 10,
      kind: 'translate',
      question: 'Манай гэрийн ойролцоо цэцэрлэгт хүрээлэн байдаг.',
      options: [
        'There is a park near my house.',
        'It is a park near my house.',
        'There are a park near my house.',
        'There has a park near my house.',
      ],
      answer: 'There is a park near my house.',
    },
    {
      hint: quizHint,
      id: "a1-10-5", ruleId: 10, kind: "fill",
      question: "There ___ a bank nearby.",
      options: ["is","are","am","be"], answer: "is",
      explanation: "A bank нь нэг банк учраас there is гэнэ.",
    },
    {
      hint: quizHint,
      id: "a1-10-6", ruleId: 10, kind: "fill",
      question: "There ___ three books here.",
      options: ["is","are","am","be"], answer: "are",
      explanation: "Three books нь олон тоо тул there are хэрэглэнэ.",
    },
    {
      hint: quizHint,
      id: "a1-10-7", ruleId: 10, kind: "fill",
      question: "There ___ some tea left.",
      options: ["is","are","am","be"], answer: "is",
      explanation: "Tea-г энд шингэнээр нь хэлж байгаа тул there is орно.",
    },
    {
      hint: quizHint,
      id: "a1-10-8", ruleId: 10, kind: "fill",
      question: "There ___ no buses today.",
      options: ["is","are","am","be"], answer: "are",
      explanation: "Buses нь олон тоо. Нэг ч автобус байхгүйг there are no buses гэнэ.",
    },
    {
      hint: quizHint,
      id: "a1-10-9", ruleId: 10, kind: "fill",
      question: "There ___ an apple in my bag.",
      options: ["is","are","am","be"], answer: "is",
      explanation: "An apple нь ганц тоо тул there is хэрэглэнэ.",
    },
    {
      hint: quizHint,
      id: "a1-10-10", ruleId: 10, kind: "fill",
      question: "There ___ two men outside.",
      options: ["is","are","am","be"], answer: "are",
      explanation: "Men нь man гэдэг үгийн олон тоо. Хоёр хүн байгаа тул there are гэнэ.",
    },
  ],
};
