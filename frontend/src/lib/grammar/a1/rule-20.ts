import type { GrammarRule } from '../types';

const answerNote20 = "Шууд тоолж болох өндөг, аяганд how many, хэмжиж авдаг сүү, будаанд how much хэрэглэнэ. Байгааг хэлэхэд some, байгаа эсэхийг ерөнхийд нь асуух, үгүйсгэхэд any түгээмэл. Санал болгохдоо some хэрэглэж болно.";

export const rule20: GrammarRule = {
  id: 20,
  title: "How much, how many, some, any",
  titleMn: "Тоо хэмжээ асуух",
  hook: "Дэлгүүрт тоо хэмжээ асууна.",
  summary: answerNote20,
  selfCheck: {
    prompt: "Бидэнд сүү огт байхгүй.",
    answer: "We don’t have any milk."
  },
  structure: "How much, how many, some, any",
  structureParts: [
    {
      text: "How much, how many, some, any",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "How many apples do we need?",
      mn: "Хэдэн алим хэрэгтэй вэ?"
    },
    {
      en: "How much rice is left?",
      mn: "Хэр их будаа үлдсэн бэ?"
    },
    {
      en: "We have some bread.",
      mn: "Бидэнд жаахан талх бий."
    },
    {
      en: "We don’t have any milk.",
      mn: "Бидэнд сүү огт байхгүй."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "How many water do we need?",
      correct: "How much water do we need?",
      explanation: answerNote20
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote20,
  quiz: [
    {
      id: "a1-20-1", ruleId: 20, kind: "translate",
      question: "Хэдэн алим хэрэгтэй вэ?",
      options: ["How many apples do we need?","How much rice is left?","We have some bread.","We don’t have any milk."], answer: "How many apples do we need?",
      explanation: "Алимыг ширхгээр тоолох тул how many apples гэнэ.",
    },
    {
      id: "a1-20-2", ruleId: 20, kind: "translate",
      question: "Хэр их будаа үлдсэн бэ?",
      options: ["How many apples do we need?","How much rice is left?","We have some bread.","We don’t have any milk."], answer: "How much rice is left?",
      explanation: "Будааны хэмжээг how much rice гэж асууна.",
    },
    {
      id: "a1-20-3", ruleId: 20, kind: "translate",
      question: "Бидэнд бага зэрэг талх бий.",
      options: ["How many apples do we need?","How much rice is left?","We have some bread.","We don’t have any milk."], answer: "We have some bread.",
      explanation: "Some bread нь тодорхой бус хэмжээний талхыг заана.",
    },
    {
      id: "a1-20-4", ruleId: 20, kind: "translate",
      question: "Бидэнд сүү огт байхгүй.",
      options: ["How many apples do we need?","How much rice is left?","We have some bread.","We don’t have any milk."], answer: "We don’t have any milk.",
      explanation: "Сүү огт байхгүйг don’t have any milk гэж хэлнэ.",
    },
    {
      id: "a1-20-5", ruleId: 20, kind: "fill",
      question: "How ___ cups are there?",
      options: ["many","much","some","any"], answer: "many",
      explanation: "Аягыг ширхгээр тоолох тул how many cups гэнэ.",
    },
    {
      id: "a1-20-6", ruleId: 20, kind: "fill",
      question: "How ___ tea is left?",
      options: ["many","much","some","any"], answer: "much",
      explanation: "Цайг шингэнээр нь асууж байгаа тул how much tea гэнэ.",
    },
    {
      id: "a1-20-7", ruleId: 20, kind: "fill",
      question: "There isn’t ___ sugar. (огт байхгүй)",
      options: ["many","much","some","any"], answer: "any",
      explanation: "Огт сахар байхгүйг isn’t any sugar гэж хэлнэ.",
    },
    {
      id: "a1-20-8", ruleId: 20, kind: "fill",
      question: "I bought ___ cheese. (бага зэрэг)",
      options: ["many","much","some","any"], answer: "some",
      explanation: "Бага зэрэг бяслаг авсныг some cheese гэж хэлнэ.",
    },
    {
      id: "a1-20-9", ruleId: 20, kind: "fill",
      question: "How ___ bottles do we need?",
      options: ["many","much","some","any"], answer: "many",
      explanation: "Савны тоог how many bottles гэж асууна.",
    },
    {
      id: "a1-20-10", ruleId: 20, kind: "fill",
      question: "How ___ money do you have?",
      options: ["many","much","some","any"], answer: "much",
      explanation: "Money нь энд тоолдоггүй нэр үг тул how much money гэнэ.",
    },
  ],
};
