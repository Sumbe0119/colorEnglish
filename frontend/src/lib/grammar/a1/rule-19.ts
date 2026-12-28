import type { GrammarRule } from '../types';

const answerNote19 = "«Би үргэлж эрт босдог» гэхэд always нь get up-ийн өмнө орно. Харин am, is, are гол үйл үг бол давтамжийн үг араас нь орно. Never өөрөө үгүйсгэсэн утгатай.";

export const rule19: GrammarRule = {
  id: 19,
  title: "Always, often, never",
  titleMn: "Давтамжаа хэлэх",
  hook: "Хэр ойрхон хийдгээ хэлнэ.",
  summary: answerNote19,
  selfCheck: {
    prompt: "Тэр эрэгтэй мах огт иддэггүй.",
    answer: "He never eats meat."
  },
  structure: "Always, often, never",
  structureParts: [
    {
      text: "Always, often, never",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I always walk home.",
      mn: "Би үргэлж гэр лүүгээ алхдаг."
    },
    {
      en: "She is often busy.",
      mn: "Тэр эмэгтэй завгүй байх нь олонтаа."
    },
    {
      en: "We sometimes eat out.",
      mn: "Бид заримдаа гадуур хооллодог."
    },
    {
      en: "He never eats meat.",
      mn: "Тэр эрэгтэй мах огт иддэггүй."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I don’t never smoke.",
      correct: "I never smoke.",
      explanation: answerNote19
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote19,
  quiz: [
    {
      id: "a1-19-1", ruleId: 19, kind: "translate",
      question: "Би үргэлж гэртээ алхаж харьдаг.",
      options: ["I always walk home.","She is often busy.","We sometimes eat out.","He never eats meat."], answer: "I always walk home.",
      explanation: "Always нь walk-ийн өмнө орж «үргэлж» гэсэн утга илэрхийлнэ.",
    },
    {
      id: "a1-19-2", ruleId: 19, kind: "translate",
      question: "Тэр эмэгтэй завгүй байх нь элбэг.",
      options: ["I always walk home.","She is often busy.","We sometimes eat out.","He never eats meat."], answer: "She is often busy.",
      explanation: "Is нь үндсэн үйл үг тул often-ийг ард нь тавина.",
    },
    {
      id: "a1-19-3", ruleId: 19, kind: "translate",
      question: "Бид заримдаа гадуур хооллодог.",
      options: ["I always walk home.","She is often busy.","We sometimes eat out.","He never eats meat."], answer: "We sometimes eat out.",
      explanation: "Sometimes нь «заримдаа» гэсэн утгатай. Eat out гэвэл гадуур хооллохыг хэлнэ.",
    },
    {
      id: "a1-19-4", ruleId: 19, kind: "translate",
      question: "Тэр эрэгтэй мах огт иддэггүй.",
      options: ["I always walk home.","She is often busy.","We sometimes eat out.","He never eats meat."], answer: "He never eats meat.",
      explanation: "Never өөрөө үгүйсгэсэн утгатай тул doesn’t нэмж хэрэглэхгүй.",
    },
    {
      id: "a1-19-5", ruleId: 19, kind: "fill",
      question: "I ___ drink tea. (огт уудаггүй)",
      options: ["always","often","sometimes","never"], answer: "never",
      explanation: "Never нь нэг ч удаа уудаггүйг илэрхийлнэ.",
    },
    {
      id: "a1-19-6", ruleId: 19, kind: "fill",
      question: "We ___ wash our hands before meals. (үргэлж)",
      options: ["always","often","sometimes","never"], answer: "always",
      explanation: "Хоол бүрийн өмнө хийдэг зүйлийг always гэж тодотгоно.",
    },
    {
      id: "a1-19-7", ruleId: 19, kind: "fill",
      question: "It is ___ cold here. (ойр ойрхон)",
      options: ["always","often","sometimes","never"], answer: "often",
      explanation: "Байнга шахуу тохиолддогийг often гэнэ. Энд is-ийн ард орно.",
    },
    {
      id: "a1-19-8", ruleId: 19, kind: "fill",
      question: "She ___ runs. (заримдаа)",
      options: ["always","often","sometimes","never"], answer: "sometimes",
      explanation: "Заримдаа гүйдгийг sometimes runs гэж хэлнэ.",
    },
    {
      id: "a1-19-9", ruleId: 19, kind: "fill",
      question: "He is ___ late. (огт хоцордоггүй)",
      options: ["always","often","sometimes","never"], answer: "never",
      explanation: "He is never late гэдэг нь тэр огт хоцордоггүй гэсэн үг.",
    },
    {
      id: "a1-19-10", ruleId: 19, kind: "fill",
      question: "They ___ help me. (үргэлж)",
      options: ["always","often","sometimes","never"], answer: "always",
      explanation: "Үргэлж тусалдаг гэвэл always help гэнэ.",
    },
  ],
};
