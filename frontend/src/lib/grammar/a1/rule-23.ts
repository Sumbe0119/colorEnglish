import type { GrammarRule } from '../types';

const answerNote23 = "«Хийх гэж байгаа» гэдгээ хэлэхдээ am, is, are сонгоод going to болон хийх үйлдлээ нэмнэ. Асуухдаа am, is, are-ийг эзний өмнө гаргана.";

export const rule23: GrammarRule = {
  id: 23,
  title: "Be going to",
  titleMn: "Төлөвлөгөөгөө ярих",
  hook: "Хийхээр төлөвлөсөн зүйлээ ярина.",
  summary: answerNote23,
  selfCheck: {
    prompt: "Чи хичээл хийх гэж байна уу?",
    answer: "Are you going to study?"
  },
  structure: "Be going to",
  structureParts: [
    {
      text: "Be going to",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I’m going to cook.",
      mn: "Би хоол хийх гэж байна."
    },
    {
      en: "We’re going to move.",
      mn: "Бид нүүх гэж байна."
    },
    {
      en: "He isn’t going to come.",
      mn: "Тэр эрэгтэй ирэхгүй гэж байгаа."
    },
    {
      en: "Are you going to study?",
      mn: "Чи хичээл хийх гэж байна уу?"
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "She going to travel.",
      correct: "She is going to travel.",
      explanation: answerNote23
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote23,
  quiz: [
    {
      id: "a1-23-1", ruleId: 23, kind: "translate",
      question: "Би хоол хийх гэж байна.",
      options: ["I’m going to cook.","We’re going to move.","He isn’t going to come.","Are you going to study?"], answer: "I’m going to cook.",
      explanation: "I am going to cook гэдгийг товчилбол I’m going to cook болно.",
    },
    {
      id: "a1-23-2", ruleId: 23, kind: "translate",
      question: "Бид нүүх гэж байна.",
      options: ["I’m going to cook.","We’re going to move.","He isn’t going to come.","Are you going to study?"], answer: "We’re going to move.",
      explanation: "We-тэй are хэрэглэнэ. Move нь энд нүүх гэсэн утгатай.",
    },
    {
      id: "a1-23-3", ruleId: 23, kind: "translate",
      question: "Тэр залуу ирэхгүй.",
      options: ["I’m going to cook.","We’re going to move.","He isn’t going to come.","Are you going to study?"], answer: "He isn’t going to come.",
      explanation: "He-тэй is not going to буюу isn’t going to гэж үгүйсгэнэ.",
    },
    {
      id: "a1-23-4", ruleId: 23, kind: "translate",
      question: "Чи хичээл хийх гэж байна уу?",
      options: ["I’m going to cook.","We’re going to move.","He isn’t going to come.","Are you going to study?"], answer: "Are you going to study?",
      explanation: "You are going to study гэдгийг асуухдаа are-ийг эхэнд тавина.",
    },
    {
      id: "a1-23-5", ruleId: 23, kind: "fill",
      question: "I ___ going to rest.",
      options: ["am","is","are","be"], answer: "am",
      explanation: "I-тэй am going to хэрэглэнэ.",
    },
    {
      id: "a1-23-6", ruleId: 23, kind: "fill",
      question: "They ___ going to fly.",
      options: ["am","is","are","be"], answer: "are",
      explanation: "They-тэй are going to хэрэглэнэ.",
    },
    {
      id: "a1-23-7", ruleId: 23, kind: "fill",
      question: "She ___ going to call.",
      options: ["am","is","are","be"], answer: "is",
      explanation: "She-тэй is going to хэрэглэнэ.",
    },
    {
      id: "a1-23-8", ruleId: 23, kind: "fill",
      question: "We’re going to ___ you.",
      options: ["visit","visits","visited","visiting"], answer: "visit",
      explanation: "Going to-ийн дараа visit үндсэн хэлбэрээрээ орно.",
    },
    {
      id: "a1-23-9", ruleId: 23, kind: "fill",
      question: "Is he going to ___ Bat?",
      options: ["visit","visits","visited","visiting"], answer: "visit",
      explanation: "He-тэй is аль хэдийн тохирсон. Going to-ийн дараа visit орно.",
    },
    {
      id: "a1-23-10", ruleId: 23, kind: "fill",
      question: "I’m not going to ___ them.",
      options: ["visit","visits","visited","visiting"], answer: "visit",
      explanation: "Үгүйсгэсэн ч going to-ийн дараа visit хувирахгүй.",
    },
  ],
};
