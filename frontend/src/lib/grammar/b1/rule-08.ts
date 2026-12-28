// frontend/src/lib/grammar/b1/rule-08.ts
// B1 дүрэм 8: Reported speech — statements
// Агуулгыг гараар засаж болно. `en` талбарын markup: [текст](s|v|o|m) — s эзэн, v үйл үг, o тусагдахуун, m нөхцөл.
import type { GrammarRule } from '../types';

const quizHint = "Сонсогчийг шууд нэрлэсэн үү? Үйл үгийн цагийг ухраах уу?";

export const b1Rule08: GrammarRule = {
  id: 8,
  title: 'Reported speech: statements',
  titleMn: 'Шууд бус яриа — хэн нэгний хэлснийг дамжуулах (мэдэгдэл)',
  hook: "Хүний хэлснийг өөрийн үгээр дамжуулна.",
  summary: "Сараа “I am tired” гэв. Үүнийг хожим дамжуулахдаа Sara said she was tired гэж ярьж болно. I нь Сарааг заасан тул she болно. Сонсогчийг нэрлэвэл told me эсвэл said to me хэрэглэнэ.",
  selfCheck: { prompt: "Бат надад завгүй байгаагаа хэлсэн.", answer: "Bat told me he was busy." },
  structure: 'Subject + said (that) / told + person (that) + subject + verb (нэг алхам ухарсан цаг)',
  structureParts: [
    { text: 'She', part: 'subject' },
    { text: 'said (that) / told me (that)', part: 'verb' },
    { text: 'she', part: 'subject' },
    { text: 'was tired (backshift)', part: 'verb' },
  ],
  tip: 'Backshift: Present → Past, Past → Past Perfect, will → would, can → could. said that (хүнгүй) · told + хүн that (хүнтэй). I → he/she, now → then, tomorrow → the next day.',
  examples: [
    { en: '"I am tired." → [She](s) [said](v) [that she was tired](o).', mn: '«Би ядарч байна.» → Тэр ядарч байна гэж хэлсэн.' },
    { en: '"I will call you." → [He](s) [told](v) [me](o) [that he would call me](o).', mn: '«Би чам руу залгана.» → Тэр над руу залгана гэж надад хэлсэн.' },
    { en: '"We went to Paris." → [They](s) [said](v) [they had gone to Paris](o).', mn: '«Бид Парис явсан.» → Тэд Парис явсан гэж хэлсэн.' },
    { en: '"I can\'t come tomorrow." → [She](s) [said](v) [she couldn\'t come the next day](o).', mn: '«Би маргааш ирж чадахгүй.» → Тэр маргааш нь ирж чадахгүй гэж хэлсэн.' },
  ],
  useCases: [
    {
      title: 'Цагийг нэг алхам ухраах — backshift',
      description: 'Дамжуулах үйл үг (said, told) өнгөрсөн цагт байвал хашилт доторх үйл үгийн цагийг нэг алхам ухраана. Present Simple → Past Simple, Present Continuous → Past Continuous, Present Perfect / Past Simple → Past Perfect.',
      examples: [
        { en: '"I live in Darkhan." → [He](s) [said](v) [he lived in Darkhan](o).', mn: '«Би Дарханд амьдардаг.» → Тэр Дарханд амьдардаг гэж хэлсэн.' },
        { en: '"I\'m studying." → [She](s) [said](v) [she was studying](o).', mn: '«Би хичээлээ давтаж байна.» → Тэр хичээлээ давтаж байна гэж хэлсэн.' },
        { en: '"I have finished." → [He](s) [said](v) [he had finished](o).', mn: '«Би дуусгасан.» → Тэр дуусгасан гэж хэлсэн.' },
      ],
    },
    {
      title: 'Модаль үгсийн өөрчлөлт — will, can, may, must',
      description: 'will → would, can → could, may → might, must → had to (эсвэл must хэвээр). would, could, should, might аль хэдийн өнгөрсөн хэлбэр тул өөрчлөгдөхгүй.',
      examples: [
        { en: '"I will help you." → [She](s) [said](v) [she would help me](o).', mn: '«Би чамд туслана.» → Тэр надад туслана гэж хэлсэн.' },
        { en: '"I can swim." → [He](s) [said](v) [he could swim](o).', mn: '«Би сэлж чадна.» → Тэр сэлж чадна гэж хэлсэн.' },
        { en: '"You must leave." → [They](s) [told](v) [us](o) [we had to leave](o).', mn: '«Та нар явах ёстой.» → Тэд биднийг явах ёстой гэж хэлсэн.' },
      ],
    },
    {
      title: 'say ба tell — хүнтэй юу, хүнгүй юу',
      description: 'said-ийн ард шууд that (эсвэл юу ч үгүй) ирнэ, хүн ирэхгүй. told-ийн ард заавал хүн (me, him, us) ирнэ, тэгээд that. said to me гэж хэлж болно, гэхдээ told me илүү байгалийн.',
      examples: [
        { en: '[She](s) [said](v) [that she was busy](o).', mn: 'Тэр завгүй байна гэж хэлсэн.' },
        { en: '[She](s) [told](v) [me](o) [that she was busy](o).', mn: 'Тэр надад завгүй байна гэж хэлсэн.' },
        { en: '[He](s) [told](v) [his boss](o) [he needed a day off](o).', mn: 'Тэр даргадаа нэг өдөр амрах хэрэгтэй гэж хэлсэн.' },
      ],
    },
    {
      title: 'Төлөөний үг, цаг хугацаа, газрын үгс өөрчлөгдөнө',
      description: 'Дамжуулагчийн өнцгөөс төлөөний үг (I → he), эзэмшил (my → his), цаг (today → that day), газар (here → there) өөрчлөгдөнө. Логикоор бодоорой: хэн хэлсэн, хэзээ, хаана.',
      examples: [
        { en: '"I\'ll see you here tomorrow." → [He](s) [said](v) [he would see me there the next day](o).', mn: '«Би чамтай маргааш энд уулзана.» → Тэр надтай маргааш нь тэнд уулзана гэж хэлсэн.' },
        { en: '"My car is broken." → [She](s) [said](v) [her car was broken](o).', mn: '«Миний машин эвдэрсэн.» → Тэр машин нь эвдэрсэн гэж хэлсэн.' },
        { en: '"We did it yesterday." → [They](s) [said](v) [they had done it the day before](o).', mn: '«Бид өчигдөр хийсэн.» → Тэд өмнөх өдөр нь хийсэн гэж хэлсэн.' },
      ],
    },
    {
      title: 'Хэзээ цагийг ухраахгүй вэ',
      description: 'Дамжуулах үйл үг одоо цагт (says, is saying) байвал ухраахгүй. Мөн хэлсэн зүйл одоо ч үнэн хэвээр (ерөнхий үнэн, тогтмол баримт) байвал ухраахгүй байж болно.',
      examples: [
        { en: '[She](s) [says](v) [she is tired](o).', mn: 'Тэр ядарч байна гэж хэлж байна. (одоо цаг — ухраахгүй)' },
        { en: '[The teacher](s) [said](v) [water boils at 100 degrees](o).', mn: 'Багш ус 100 хэмд буцалдаг гэж хэлсэн. (ерөнхий үнэн)' },
        { en: '[He](s) [told](v) [me](o) [he lives in Erdenet](o). (одоо ч тэнд амьдардаг)', mn: 'Тэр надад Эрдэнэтэд амьдардаг гэж хэлсэн.' },
      ],
    },
  ],
  forms: [
    {
      label: 'Одоо цагууд → өнгөрсөн цагууд',
      structure: 'am/is/are → was/were · V1/V-s → V2 · am/is/are + V-ing → was/were + V-ing',
      examples: [
        { en: '"I am happy." → [She](s) [said](v) [she was happy](o).', mn: '«Би баяртай байна.» → Тэр баяртай байна гэж хэлсэн.' },
        { en: '"I work here." → [He](s) [said](v) [he worked there](o).', mn: '«Би энд ажилладаг.» → Тэр тэнд ажилладаг гэж хэлсэн.' },
        { en: '"They are waiting." → [She](s) [said](v) [they were waiting](o).', mn: '«Тэд хүлээж байна.» → Тэр тэднийг хүлээж байна гэж хэлсэн.' },
      ],
    },
    {
      label: 'Өнгөрсөн ба төгссөн цагууд → Past Perfect',
      structure: 'V2 → had + V3 · have/has + V3 → had + V3',
      examples: [
        { en: '"I saw him." → [She](s) [said](v) [she had seen him](o).', mn: '«Би түүнийг харсан.» → Тэр түүнийг харсан гэж хэлсэн.' },
        { en: '"We have eaten." → [They](s) [said](v) [they had eaten](o).', mn: '«Бид хооллосон.» → Тэд хооллосон гэж хэлсэн.' },
        { en: '"I lost my keys." → [He](s) [told](v) [me](o) [he had lost his keys](o).', mn: '«Би түлхүүрээ гээсэн.» → Тэр надад түлхүүрээ гээсэн гэж хэлсэн.' },
      ],
    },
    {
      label: 'Модаль үгс',
      structure: 'will → would · can → could · may → might · must → had to · would/could/should → өөрчлөгдөхгүй',
      examples: [
        { en: '"I\'ll be late." → [She](s) [said](v) [she would be late](o).', mn: '«Би хоцорно.» → Тэр хоцорно гэж хэлсэн.' },
        { en: '"It may rain." → [He](s) [said](v) [it might rain](o).', mn: '«Бороо орж магадгүй.» → Тэр бороо орж магадгүй гэж хэлсэн.' },
        { en: '"You should rest." → [The doctor](s) [said](v) [I should rest](o).', mn: '«Та амрах хэрэгтэй.» → Эмч намайг амрах хэрэгтэй гэж хэлсэн.' },
      ],
    },
    {
      label: 'Цаг, газрын үгс',
      structure: 'now → then · today → that day · tomorrow → the next day · yesterday → the day before · here → there · this → that',
      examples: [
        { en: '"I\'m busy now." → [She](s) [said](v) [she was busy then](o).', mn: '«Би одоо завгүй.» → Тэр тэр үед завгүй байна гэж хэлсэн.' },
        { en: '"I\'ll come tomorrow." → [He](s) [said](v) [he would come the next day](o).', mn: '«Би маргааш ирнэ.» → Тэр маргааш нь ирнэ гэж хэлсэн.' },
        { en: '"I like this book." → [She](s) [said](v) [she liked that book](o).', mn: '«Би энэ номд дуртай.» → Тэр тэр номд дуртай гэж хэлсэн.' },
      ],
    },
  ],
  signalWords: ['said (that)', 'told me (that)', 'explained', 'mentioned', 'that', 'the next day', 'the day before', 'then'],
  notes: [
    'that-ыг орхиж болно: She said she was tired = She said that she was tired. Ярианд ихэвчлэн орхидог.',
    'tell-ийн ард заавал хүн ирнэ: told me, told him, told the teacher. say-ийн ард хүн шууд ирэхгүй: said me (буруу) → said to me / told me (зөв).',
    'Past Perfect-ийг цаашид ухраах боломжгүй тул Past Perfect хэвээр үлдэнэ: "I had seen it" → He said he had seen it.',
    'Ярианы хэлэнд Past Simple-ийг заримдаа Past Perfect болгохгүй, хэвээр нь үлдээдэг: "I saw him" → She said she saw him. Гэхдээ шалгалтад had seen илүү зөв.',
    'Бусад дамжуулах үйл үгс: explained, mentioned, added, replied, admitted, complained. Бүгд said шиг хэрэглэгдэнэ: He explained that he was late because …',
    'Дамжуулах үед контекст өөрчлөгдөөгүй бол (тэр өдөртөө, тэр газраа) цаг, газрын үгсийг өөрчлөх шаардлагагүй: She said she\'d come tomorrow (маргааш болоогүй бол).',
  ],
  commonMistakes: [
    {
      wrong: 'She said me that she was busy.',
      correct: 'She told me that she was busy.',
      explanation: 'say-ийн ард хүн шууд ирэхгүй. Хүнтэй бол tell (told me), хүнгүй бол say (said that). Монголоор «надад хэлсэн» гэдэг тул said me гэх алдаа гардаг.',
    },
    {
      wrong: 'He said that he is tired.',
      correct: 'He said that he was tired.',
      explanation: 'said өнгөрсөн цагт тул хашилт доторх is → was болж ухарна. Монголоор цаг ухраадаггүй (ядарч байна гэж хэлсэн) тул энэ алдаа түгээмэл.',
    },
    {
      wrong: 'She told that she would come.',
      correct: 'She said that she would come. / She told me that she would come.',
      explanation: 'told-ийн ард заавал хүн байна. Хүн байхгүй бол said хэрэглэнэ.',
    },
    {
      wrong: 'They said they will arrive tomorrow.',
      correct: 'They said they would arrive the next day.',
      explanation: 'will → would ухарна. tomorrow нь хэлсэн өдрөөс хойш маргааш тул дамжуулах үед the next day болно (хэрэв өдөр өөрчлөгдсөн бол).',
    },
  ],
  mongolianContrast: {
    title: 'Монгол хэлтэй харьцуулбал',
    points: [
      'Монголоор шууд бус ярианд «… гэж хэлсэн» гэж хэлсэн үгийг ХЭВЭЭР нь дамжуулдаг: «би ядарч байна гэж хэлсэн» — үйл үгийн цаг өөрчлөгдөхгүй. Англиар цаг заавал нэг алхам ухардаг (was tired). Энэ бол монгол сурагчдын хамгийн их гаргадаг алдаа.',
      'Монголоор «гэж» гэсэн нэг үг бүх дамжуулалтад хэрэглэгддэг. Англиар that (заримдаа орхиж болно) хэрэглэдэг ч say/tell хоёрыг хүнтэй эсэхээр нь ялгадаг. Монголоор «хэлсэн» ба «надад хэлсэн» гэсэн ялгаа яг said / told me-тэй таардаг.',
      'Монголоор төлөөний үгийг дамжуулахдаа заримдаа хэвээр үлдээдэг («би ирнэ гэж хэлсэн» — «би» нь хэлсэн хүн). Англиар заавал дамжуулагчийн өнцгөөс (he would come) өөрчилнө.',
      'Монголоор «маргааш» гэдгийг «маргааш нь» гэж «нь» нэмээд дамжуулдаг нь the next day-тэй яг адил логик. «Өчигдөр» → «өмнөх өдөр нь» = the day before. Монгол хэлний «нь» тодотгогч энд тусална.',
    ],
  },
  dialogue: [
    {
      en: 'Bat, [did](v) [you](s) [talk](v) [to Tuya](m) [yesterday](m)?',
      mn: 'Бат, чи өчигдөр Туяатай ярьсан уу?',
      speaker: 'Saraa',
    },
    {
      en: 'Yes. [She](s) [said](v) [she was moving to Korea next month](o).',
      mn: 'Тийм. Тэр ирэх сард Солонгос руу нүүж байгаа гэж хэлсэн.',
      speaker: 'Bat',
    },
    {
      en: 'Really? [Did](v) [she](s) [say](v) [why](o)?',
      mn: 'Нээрээ юу? Яагаад гэж хэлсэн үү?',
      speaker: 'Saraa',
    },
    {
      en: '[She](s) [told](v) [me](o) [that she had found a job there](o). [She](s) [said](v) [she would earn much more](o).',
      mn: 'Тэр надад тэнд ажил олсон гэж хэлсэн. Илүү их цалин авна гэсэн.',
      speaker: 'Bat',
    },
    {
      en: '[Did](v) [she](s) [mention](v) [when she was leaving](o)?',
      mn: 'Хэзээ явахаа хэлсэн үү?',
      speaker: 'Saraa',
    },
    {
      en: '[She](s) [said](v) [she couldn\'t remember the exact date](o), [but](m) [she](s) [told](v) [me](o) [she would call us before she left](o).',
      mn: 'Тэр яг өдрөө санахгүй байна гэсэн, гэхдээ явахаасаа өмнө бидэн рүү залгана гэж надад хэлсэн.',
      speaker: 'Bat',
    },
  ],
  quiz: [
    {
      hint: quizHint,
      id: 'b1-08-1',
      ruleId: 8,
      kind: 'fill',
      question: "“I am very tired.” → She said that she ___ very tired. (цагийг нэг шат ухраа)",
      options: ['is', 'was', 'has been', 'were'],
      answer: 'was',
      explanation: "Дам ярианд цагийг нэг шат ухраахад I am нь she was болно.",
    },
    {
      hint: quizHint,
      id: 'b1-08-2',
      ruleId: 8,
      kind: 'fill',
      question: "“I will call you tomorrow.” → He ___ me he would call me the next day.",
      options: ["told","said","spoke","told to"],
      answer: 'told',
      explanation: "Сонсогчийг шууд нэрлэсэн үед told me гэнэ. Said хэрэглэвэл said to me гэсэн бүтэцтэй.",
    },
    {
      hint: quizHint,
      id: 'b1-08-3',
      ruleId: 8,
      kind: 'correct',
      question: "“We went to the cinema yesterday.” Энэ үгийг хожим дамжуулахдаа цагийг нэг шат ухрааж, өдрийг нь тохируулна уу.",
      options: [
        'They said they went to the cinema yesterday.',
        'They said they had gone to the cinema the day before.',
        'They told that they had gone to the cinema the day before.',
        'They said they have gone to the cinema yesterday.',
      ],
      answer: 'They said they had gone to the cinema the day before.',
      explanation: "Цагийг ухраахад went нь had gone болно. Хожим дамжуулахдаа yesterday-г the day before гэж өөрчилжээ.",
    },
    {
      hint: quizHint,
      id: 'b1-08-4',
      ruleId: 8,
      kind: 'translate',
      question: "Тэр эмэгтэй надад англи хэл сурч байгаагаа хэлсэн. (цагийг нэг шат ухраа)",
      options: [
        'She told me that she was learning English.',
        'She said me that she is learning English.',
        'She told me that she is learning English.',
        'She told that she was learning English.',
      ],
      answer: 'She told me that she was learning English.',
      explanation: "Хэнд хэлснийг told me гэж заана. Цаг ухраахад am learning нь was learning болно.",
    },
    {
      hint: quizHint,
      id: "b1-8-5", ruleId: 8, kind: "fill",
      question: "He ___ me he was tired. (өнгөрсөн цаг)",
      options: ["said","told","say","tell"], answer: "told",
      explanation: "Me нь сонсогчийг шууд заасан тул told me орно.",
    },
    {
      hint: quizHint,
      id: "b1-8-6", ruleId: 8, kind: "fill",
      question: "She ___ that she was busy.",
      options: ["said","told","say","tell"], answer: "said",
      explanation: "Сонсогчийг нэрлээгүй тул she said that … гэж хэлнэ.",
    },
    {
      hint: quizHint,
      id: "b1-8-7", ruleId: 8, kind: "fill",
      question: "What did he ___ you?",
      options: ["said","told","say","tell"], answer: "tell",
      explanation: "Did-ийн дараа tell хувирахгүй. You нь хэнд хэлснийг заана.",
    },
    {
      hint: quizHint,
      id: "b1-8-8", ruleId: 8, kind: "fill",
      question: "“I will go.” He said he ___ go. (цаг ухраа)",
      options: ["was","would","had","is"], answer: "would",
      explanation: "Дам ярианд цаг ухраахад will go нь would go болно.",
    },
    {
      hint: quizHint,
      id: "b1-8-9", ruleId: 8, kind: "fill",
      question: "“I am busy.” She said she ___ busy. (цаг ухраа)",
      options: ["was","would","had","is"], answer: "was",
      explanation: "I am busy гэдгийг тэр эмэгтэйн тухай дамжуулахдаа she was busy гэнэ.",
    },
    {
      hint: quizHint,
      id: "b1-8-10", ruleId: 8, kind: "fill",
      question: "“I have left.” He said he ___ left. (цаг ухраа)",
      options: ["was","would","had","is"], answer: "had",
      explanation: "Have left нь цаг ухраахад had left болно.",
    },
  ],
};
