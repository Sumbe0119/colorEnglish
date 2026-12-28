import type { GrammarRule } from '../types';

const answerNote22 = "«Цай авъя» гэхдээ I’d like tea гэнэ. Үйлдэл хүсвэл I’d like to …, хүнээс тусламж хүсвэл Could you …? гэж асууна. Could нь өмнө чаддаг байсан зүйлийг ч хэлнэ.";

export const rule22: GrammarRule = {
  id: 22,
  title: "I’d like, could",
  titleMn: "Эелдгээр захиалах, хүсэх",
  hook: "Эелдгээр захиалж, тусламж хүснэ.",
  summary: answerNote22,
  selfCheck: {
    prompt: "Би зургаан настайдаа сэлж чаддаг байсан.",
    answer: "I could swim at six."
  },
  structure: "I’d like, could",
  structureParts: [
    {
      text: "I’d like, could",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I’d like a coffee.",
      mn: "Кофе авъя."
    },
    {
      en: "I’d like to pay.",
      mn: "Тооцоогоо хийе."
    },
    {
      en: "Could you help me?",
      mn: "Та надад тусалж болох уу?"
    },
    {
      en: "I could swim at six.",
      mn: "Би зургаан настайдаа сэлж чаддаг байсан."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I’d like go home.",
      correct: "I’d like to go home.",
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
      id: "a1-22-1", ruleId: 22, kind: "translate",
      question: "Кофе авъя.",
      options: ["I’d like a coffee.","I’d like to pay.","Could you help me?","I could swim at six."], answer: "I’d like a coffee.",
      explanation: "Нэг аяга кофе захиалахдаа I’d like a coffee гэж хэлж болно.",
    },
    {
      id: "a1-22-2", ruleId: 22, kind: "translate",
      question: "Тооцоогоо хийе.",
      options: ["I’d like a coffee.","I’d like to pay.","Could you help me?","I could swim at six."], answer: "I’d like to pay.",
      explanation: "Төлбөр хийх хүсэлтэйгээ I’d like to pay гэж хэлнэ.",
    },
    {
      id: "a1-22-3", ruleId: 22, kind: "translate",
      question: "Та надад тусалж болох уу?",
      options: ["I’d like a coffee.","I’d like to pay.","Could you help me?","I could swim at six."], answer: "Could you help me?",
      explanation: "Тусламж хүсэхдээ Could you help me? гэнэ.",
    },
    {
      id: "a1-22-4", ruleId: 22, kind: "translate",
      question: "Би зургаан настайдаа сэлж чаддаг байсан.",
      options: ["I’d like a coffee.","I’d like to pay.","Could you help me?","I could swim at six."], answer: "I could swim at six.",
      explanation: "Зургаан настайдаа чаддаг байсныг could swim гэж хэлнэ.",
    },
    {
      id: "a1-22-5", ruleId: 22, kind: "fill",
      question: "I’d like ___ now.",
      options: ["go","to go","going","goes"], answer: "to go",
      explanation: "Would like-ийн дараах үйлдлийг to go гэж хэлнэ.",
    },
    {
      id: "a1-22-6", ruleId: 22, kind: "fill",
      question: "Could you ___ first?",
      options: ["go","to go","going","goes"], answer: "go",
      explanation: "Could-ийн дараа go гэж үндсэн хэлбэрээр нь хэлнэ.",
    },
    {
      id: "a1-22-7", ruleId: 22, kind: "fill",
      question: "Would you like ___ out?",
      options: ["go","to go","going","goes"], answer: "to go",
      explanation: "Гадуур гарах санал тавихдаа Would you like to go out? гэнэ.",
    },
    {
      id: "a1-22-8", ruleId: 22, kind: "fill",
      question: "Could you ___ us?",
      options: ["help","to help","helping","helps"], answer: "help",
      explanation: "Could you-ийн дараа help хувирахгүй.",
    },
    {
      id: "a1-22-9", ruleId: 22, kind: "fill",
      question: "I’d like ___ you.",
      options: ["help","to help","helping","helps"], answer: "to help",
      explanation: "Туслахыг хүсвэл I’d like to help гэнэ.",
    },
    {
      id: "a1-22-10", ruleId: 22, kind: "fill",
      question: "He couldn’t ___ me.",
      options: ["help","to help","helping","helps"], answer: "help",
      explanation: "Couldn’t-ийн дараа help үйл үг үндсэн хэлбэрээрээ орно.",
    },
  ],
};
