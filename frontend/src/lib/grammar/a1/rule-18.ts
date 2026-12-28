import type { GrammarRule } from '../types';

const answerNote18 = "«Зургаан цагт, даваа гарагт, тавдугаар сард» гэж ялгаатай хэлдэг шиг цагийн өмнө at, өдөр болон огнооны өмнө on, сар, жил, улирлын өмнө in тавина. Өглөө гэвэл in the morning, шөнө гэвэл at night.";

export const rule18: GrammarRule = {
  id: 18,
  title: "At, on, in",
  titleMn: "Цаг, өдөр, сарыг хэлэх",
  hook: "Уулзах өдөр, цагаа алдаагүй хэлнэ.",
  summary: answerNote18,
  selfCheck: {
    prompt: "Би тавдугаар сард төрсөн.",
    answer: "I was born in May."
  },
  structure: "At, on, in",
  structureParts: [
    {
      text: "At, on, in",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "We meet at noon.",
      mn: "Бид үд дунд уулздаг."
    },
    {
      en: "I work on Fridays.",
      mn: "Би баасан гараг бүр ажилладаг."
    },
    {
      en: "It snows in winter.",
      mn: "Өвөл цас ордог."
    },
    {
      en: "I was born in May.",
      mn: "Би тавдугаар сард төрсөн."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I start on nine.",
      correct: "I start at nine.",
      explanation: answerNote18
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote18,
  quiz: [
    {
      id: "a1-18-1", ruleId: 18, kind: "translate",
      question: "Бид үд дунд уулздаг.",
      options: ["We meet at noon.","I work on Fridays.","It snows in winter.","I was born in May."], answer: "We meet at noon.",
      explanation: "Үд дунд гэвэл at noon гэнэ.",
    },
    {
      id: "a1-18-2", ruleId: 18, kind: "translate",
      question: "Би баасан гараг бүр ажилладаг.",
      options: ["We meet at noon.","I work on Fridays.","It snows in winter.","I was born in May."], answer: "I work on Fridays.",
      explanation: "Баасан гараг бүр гэвэл on Fridays гэнэ.",
    },
    {
      id: "a1-18-3", ruleId: 18, kind: "translate",
      question: "Өвөл цас ордог.",
      options: ["We meet at noon.","I work on Fridays.","It snows in winter.","I was born in May."], answer: "It snows in winter.",
      explanation: "Улирлын өмнө in ордог тул in winter гэнэ.",
    },
    {
      id: "a1-18-4", ruleId: 18, kind: "translate",
      question: "Би тавдугаар сард төрсөн.",
      options: ["We meet at noon.","I work on Fridays.","It snows in winter.","I was born in May."], answer: "I was born in May.",
      explanation: "Сарын нэрийн өмнө in орно.",
    },
    {
      id: "a1-18-5", ruleId: 18, kind: "fill",
      question: "We start ___ six o’clock.",
      options: ["at","on","in","to"], answer: "at",
      explanation: "Тодорхой цагийн өмнө at хэрэглэнэ.",
    },
    {
      id: "a1-18-6", ruleId: 18, kind: "fill",
      question: "We have class ___ Tuesday.",
      options: ["at","on","in","to"], answer: "on",
      explanation: "Гарагийн нэрийн өмнө on орно.",
    },
    {
      id: "a1-18-7", ruleId: 18, kind: "fill",
      question: "He was born ___ 2001.",
      options: ["at","on","in","to"], answer: "in",
      explanation: "Оны өмнө in алгасахгүй. In 2001 нь 2001 онд гэсэн үг.",
    },
    {
      id: "a1-18-8", ruleId: 18, kind: "fill",
      question: "I read ___ night.",
      options: ["at","on","in","to"], answer: "at",
      explanation: "Шөнө гэвэл at night гэж хэлдэг.",
    },
    {
      id: "a1-18-9", ruleId: 18, kind: "fill",
      question: "We travel ___ July.",
      options: ["at","on","in","to"], answer: "in",
      explanation: "July нь сар учраас in July гэнэ.",
    },
    {
      id: "a1-18-10", ruleId: 18, kind: "fill",
      question: "The exam is ___ 5 May.",
      options: ["at","on","in","to"], answer: "on",
      explanation: "Өдөр, сарыг хамт заасан огноонд on хэрэглэнэ.",
    },
  ],
};
