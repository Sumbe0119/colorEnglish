import type { GrammarRule } from '../types';

const answerNote21 = "«Сайн дуучин» гэхэд хүнийг тодорхойлж a good singer гэнэ. «Сайн дуулдаг» гэвэл үйлдлийг тодорхойлж sings well гэнэ. Look, feel, seem нь төлөв илэрхийлж байвал араас нь тэмдэг нэр орно. Hard нь шаргуу, hardly нь бараг үгүй гэсэн өөр утгатай.";

export const b1Rule21: GrammarRule = {
  id: 21,
  title: "Adjectives and adverbs",
  titleMn: "Үйлдэл ба төлөвийг ялгаж тодорхойлох",
  hook: "Үйлдэл болон төлөвийг ялгаж тодорхойлно.",
  summary: answerNote21,
  selfCheck: {
    prompt: "Би чамайг бараг сонсохгүй байна.",
    answer: "I can hardly hear you."
  },
  structure: "Adjectives and adverbs",
  structureParts: [
    {
      text: "Adjectives and adverbs",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "She speaks clearly.",
      mn: "Тэр тод ярьдаг."
    },
    {
      en: "He looks tired.",
      mn: "Тэр ядарсан харагдаж байна."
    },
    {
      en: "They work hard.",
      mn: "Тэд шаргуу ажилладаг."
    },
    {
      en: "I can hardly hear you.",
      mn: "Би чамайг бараг сонсохгүй байна."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "He drives careful.",
      correct: "He drives carefully.",
      explanation: answerNote21
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote21,
  quiz: [
    {
      id: "b1-21-1", ruleId: 21, kind: "translate",
      question: "Тэр тод ярьдаг.",
      options: ["She speaks clearly.","He looks tired.","They work hard.","I can hardly hear you."], answer: "She speaks clearly.",
      explanation: "Яаж ярьдгийг clearly гэсэн дайвар үгээр тодотгоно.",
    },
    {
      id: "b1-21-2", ruleId: 21, kind: "translate",
      question: "Тэр ядарсан харагдаж байна.",
      options: ["She speaks clearly.","He looks tired.","They work hard.","I can hardly hear you."], answer: "He looks tired.",
      explanation: "Looks нь энд харагдах байдлыг заана. Араас нь tired гэсэн тэмдэг нэр орно.",
    },
    {
      id: "b1-21-3", ruleId: 21, kind: "translate",
      question: "Тэд шаргуу ажилладаг.",
      options: ["She speaks clearly.","He looks tired.","They work hard.","I can hardly hear you."], answer: "They work hard.",
      explanation: "Work hard гэвэл шаргуу ажиллах гэсэн утгатай.",
    },
    {
      id: "b1-21-4", ruleId: 21, kind: "translate",
      question: "Би чамайг бараг сонсохгүй байна.",
      options: ["She speaks clearly.","He looks tired.","They work hard.","I can hardly hear you."], answer: "I can hardly hear you.",
      explanation: "Hardly hear гэвэл бараг сонсохгүй байна гэсэн утгатай.",
    },
    {
      id: "b1-21-5", ruleId: 21, kind: "fill",
      question: "Please drive ___. (болгоомжтой)",
      options: ["careful","carefully","care","caring"], answer: "carefully",
      explanation: "Хэрхэн жолоодохыг carefully гэсэн дайвар үг заана.",
    },
    {
      id: "b1-21-6", ruleId: 21, kind: "fill",
      question: "She is a ___ driver. (болгоомжтой)",
      options: ["careful","carefully","care","caring"], answer: "careful",
      explanation: "Driver гэдэг нэр үгийг careful гэсэн тэмдэг нэр тодотгоно.",
    },
    {
      id: "b1-21-7", ruleId: 21, kind: "fill",
      question: "Read the question ___. (анхааралтай)",
      options: ["careful","carefully","care","caring"], answer: "carefully",
      explanation: "Read үйлдлийг carefully гэсэн дайвар үг тодотгоно.",
    },
    {
      id: "b1-21-8", ruleId: 21, kind: "fill",
      question: "He plays chess very ___. (сайн)",
      options: ["good","well","hard","hardly"], answer: "well",
      explanation: "Шатар хэр сайн тоглодгийг plays chess well гэж хэлнэ.",
    },
    {
      id: "b1-21-9", ruleId: 21, kind: "fill",
      question: "She is a ___ singer. (сайн)",
      options: ["good","well","hard","hardly"], answer: "good",
      explanation: "Singer гэдэг нэр үгийн өмнө good гэсэн тэмдэг нэр орно.",
    },
    {
      id: "b1-21-10", ruleId: 21, kind: "fill",
      question: "I can ___ see anything in the dark. (бараг юу ч харахгүй)",
      options: ["good","well","hard","hardly"], answer: "hardly",
      explanation: "Hardly нь энд бараг үгүй гэсэн утгатай. Can hardly see anything гэвэл бараг юу ч харахгүй байна гэсэн үг.",
    },
  ],
};
