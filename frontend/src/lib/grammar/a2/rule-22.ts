import type { GrammarRule } from '../types';

const answerNote22 = "Будаа, ус зэрэг тоолдоггүй нэр үгийг хэмжихдээ нэгжийг нь тоолно. A bottle of water гэхэд a нь савыг заана. Аль савыг хэлж байгааг мэдэж байвал the bottle гэж хэлнэ.";

export const a2Rule22: GrammarRule = {
  id: 22,
  title: "Articles and quantities",
  titleMn: "Хүнс, барааг хэмжээгээр захиалах",
  hook: "Хүнсийг сав, баглаа, ширхгээр захиална.",
  summary: answerNote22,
  selfCheck: {
    prompt: "Нэг аяга ус авъя.",
    answer: "I’d like a glass of water."
  },
  structure: "Articles and quantities",
  structureParts: [
    {
      text: "Articles and quantities",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I need a loaf of bread.",
      mn: "Надад нэг талх хэрэгтэй."
    },
    {
      en: "We bought two bags of rice.",
      mn: "Бид хоёр уут будаа авсан."
    },
    {
      en: "Please pass me the salt.",
      mn: "Давсаа дамжуулаад өгөөч."
    },
    {
      en: "I’d like a glass of water.",
      mn: "Нэг аяга ус авъя."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I need two bottle of water.",
      correct: "I need two bottles of water.",
      explanation: answerNote22
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote22,
  quiz: [
    {
      id: "a2-22-1", ruleId: 22, kind: "translate",
      question: "Надад нэг талх хэрэгтэй.",
      options: ["I need a loaf of bread.","We bought two bags of rice.","Please pass me the salt.","I’d like a glass of water."], answer: "I need a loaf of bread.",
      explanation: "Талхыг бүхлээр тоолоход a loaf of bread гэнэ.",
    },
    {
      id: "a2-22-2", ruleId: 22, kind: "translate",
      question: "Бид хоёр уут будаа авсан.",
      options: ["I need a loaf of bread.","We bought two bags of rice.","Please pass me the salt.","I’d like a glass of water."], answer: "We bought two bags of rice.",
      explanation: "Будааг уутаар тоолох тул two bags of rice гэнэ.",
    },
    {
      id: "a2-22-3", ruleId: 22, kind: "translate",
      question: "Давсаа дамжуулаад өгөөч.",
      options: ["I need a loaf of bread.","We bought two bags of rice.","Please pass me the salt.","I’d like a glass of water."], answer: "Please pass me the salt.",
      explanation: "Хоолны ширээн дээрх тодорхой давсыг хэлж байгаа тул the salt орно.",
    },
    {
      id: "a2-22-4", ruleId: 22, kind: "translate",
      question: "Нэг аяга ус авъя.",
      options: ["I need a loaf of bread.","We bought two bags of rice.","Please pass me the salt.","I’d like a glass of water."], answer: "I’d like a glass of water.",
      explanation: "Нэг аяга ус гэдгийг a glass of water гэнэ.",
    },
    {
      id: "a2-22-5", ruleId: 22, kind: "fill",
      question: "We need ___ bags of flour. (хоёр)",
      options: ["a","an","two","the"], answer: "two",
      explanation: "Bags нь олон тоо. Хоёр уут гэвэл two bags гэнэ.",
    },
    {
      id: "a2-22-6", ruleId: 22, kind: "fill",
      question: "I bought ___ orange. (нэг)",
      options: ["a","an","two","the"], answer: "an",
      explanation: "Orange нь эгшиг авиагаар эхэлдэг тул an orange гэнэ.",
    },
    {
      id: "a2-22-7", ruleId: 22, kind: "fill",
      question: "Pass me ___ bottle we just opened. (яг тэр шилийг)",
      options: ["a","an","two","the"], answer: "the",
      explanation: "Сая нээсэн гэж тодруулсан учраас the bottle орно.",
    },
    {
      id: "a2-22-8", ruleId: 22, kind: "fill",
      question: "One ___ of bread, please.",
      options: ["loaf","loaves","loafs","loafes"], answer: "loaf",
      explanation: "Нэг талханд loaf гэсэн ганц тоо хэрэглэнэ.",
    },
    {
      id: "a2-22-9", ruleId: 22, kind: "fill",
      question: "Two ___ of bread, please.",
      options: ["loaf","loaves","loafs","loafes"], answer: "loaves",
      explanation: "Loaf нь олон тоонд loaves болж хувирна.",
    },
    {
      id: "a2-22-10", ruleId: 22, kind: "fill",
      question: "We sold ten ___ today.",
      options: ["loaf","loaves","loafs","loafes"], answer: "loaves",
      explanation: "Арван талх гэвэл ten loaves гэнэ.",
    },
  ],
};
