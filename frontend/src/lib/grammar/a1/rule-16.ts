import type { GrammarRule } from '../types';

const answerNote16 = "«Энэ, тэр» гэдгээс гадна хэдэн зүйл зааж байгаагаа англиар ялгана. Ойр бол this, these, хол бол that, those. Нэг зүйлд is, олон зүйлд are хэрэглэнэ.";

export const rule16: GrammarRule = {
  id: 16,
  title: "This, that, these, those",
  titleMn: "Ойр, холын зүйлийг заах",
  hook: "Энэ, тэр, эдгээр, тэдгээр гэж ялгаж заана.",
  summary: answerNote16,
  selfCheck: {
    prompt: "Тэдгээр нь манай адуу.",
    answer: "Those are our horses."
  },
  structure: "This, that, these, those",
  structureParts: [
    {
      text: "This, that, these, those",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "This is my cup.",
      mn: "Энэ миний аяга."
    },
    {
      en: "That is my bus.",
      mn: "Тэр миний суух автобус."
    },
    {
      en: "These are my shoes.",
      mn: "Эд бол миний гутал."
    },
    {
      en: "Those are our horses.",
      mn: "Тэдгээр нь манай адуу."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "This are my keys.",
      correct: "These are my keys.",
      explanation: answerNote16
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote16,
  quiz: [
    {
      id: "a1-16-1", ruleId: 16, kind: "translate",
      question: "Энэ миний аяга.",
      options: ["This is my cup.","That is my bus.","These are my shoes.","Those are our horses."], answer: "This is my cup.",
      explanation: "Нэг ойр зүйлийг this is гэж заана.",
    },
    {
      id: "a1-16-2", ruleId: 16, kind: "translate",
      question: "Тэр миний суух автобус.",
      options: ["This is my cup.","That is my bus.","These are my shoes.","Those are our horses."], answer: "That is my bus.",
      explanation: "Хол байгаа нэг автобусыг that is гэж заана.",
    },
    {
      id: "a1-16-3", ruleId: 16, kind: "translate",
      question: "Эд бол миний гутал.",
      options: ["This is my cup.","That is my bus.","These are my shoes.","Those are our horses."], answer: "These are my shoes.",
      explanation: "Гутал хос учраас shoes олон тоонд орно. Ойр байгаа тул these are гэнэ.",
    },
    {
      id: "a1-16-4", ruleId: 16, kind: "translate",
      question: "Тэдгээр нь манай адуу.",
      options: ["This is my cup.","That is my bus.","These are my shoes.","Those are our horses."], answer: "Those are our horses.",
      explanation: "Хол байгаа олон адууг those are гэж заана.",
    },
    {
      id: "a1-16-5", ruleId: 16, kind: "fill",
      question: "___ is my desk. (энэ)",
      options: ["This","That","These","Those"], answer: "This",
      explanation: "Ойр байгаа нэг ширээнд this хэрэглэнэ.",
    },
    {
      id: "a1-16-6", ruleId: 16, kind: "fill",
      question: "___ is a lake. (тэр)",
      options: ["This","That","These","Those"], answer: "That",
      explanation: "Тэртээх нэг нуурыг that гэж заана.",
    },
    {
      id: "a1-16-7", ruleId: 16, kind: "fill",
      question: "___ are my books. (эдгээр)",
      options: ["This","That","These","Those"], answer: "These",
      explanation: "Ойр байгаа олон номыг these гэж заана.",
    },
    {
      id: "a1-16-8", ruleId: 16, kind: "fill",
      question: "___ are mountains. (тэдгээр)",
      options: ["This","That","These","Those"], answer: "Those",
      explanation: "Хол байгаа олон уулыг those гэж заана.",
    },
    {
      id: "a1-16-9", ruleId: 16, kind: "fill",
      question: "___ bag is heavy. (энэ)",
      options: ["This","That","These","Those"], answer: "This",
      explanation: "Bag нь ганц тоо. Ойр байгаа учраас this bag гэнэ.",
    },
    {
      id: "a1-16-10", ruleId: 16, kind: "fill",
      question: "___ houses are new. (тэдгээр)",
      options: ["This","That","These","Those"], answer: "Those",
      explanation: "Houses нь олон тоо. Хол байгаа учраас those houses гэнэ.",
    },
  ],
};
