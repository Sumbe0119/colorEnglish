import type { GrammarRule } from '../types';

const answerNote24 = "Нэг зүйлийг онцлоход very big буюу маш том, хоёр зүйлийг жишихэд bigger than буюу …-аас том, бүлгээс онцлоход the biggest буюу хамгийн том гэж хэлнэ.";

export const rule24: GrammarRule = {
  id: 24,
  title: "Bigger, biggest, very",
  titleMn: "Шинж чанарыг харьцуулах",
  hook: "Хоёр зүйлийг жишиж, хамгийн ихийг онцолно.",
  summary: answerNote24,
  selfCheck: {
    prompt: "Энэ хамгийн урт зам.",
    answer: "This is the longest road."
  },
  structure: "Bigger, biggest, very",
  structureParts: [
    {
      text: "Bigger, biggest, very",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "It is very hot.",
      mn: "Маш халуун байна."
    },
    {
      en: "This room is smaller.",
      mn: "Энэ өрөө арай жижиг."
    },
    {
      en: "Bat is taller than me.",
      mn: "Бат надаас өндөр."
    },
    {
      en: "This is the longest road.",
      mn: "Энэ хамгийн урт зам."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "It is more bigger.",
      correct: "It is bigger.",
      explanation: answerNote24
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote24,
  quiz: [
    {
      id: "a1-24-1", ruleId: 24, kind: "translate",
      question: "Маш халуун байна.",
      options: ["It is very hot.","This room is smaller.","Bat is taller than me.","This is the longest road."], answer: "It is very hot.",
      explanation: "Very нь hot гэсэн шинжийг хүч нэмэн тодотгоно.",
    },
    {
      id: "a1-24-2", ruleId: 24, kind: "translate",
      question: "Энэ өрөө арай жижиг.",
      options: ["It is very hot.","This room is smaller.","Bat is taller than me.","This is the longest road."], answer: "This room is smaller.",
      explanation: "Small дээр -er нэмж арай жижиг гэдгийг илэрхийлнэ.",
    },
    {
      id: "a1-24-3", ruleId: 24, kind: "translate",
      question: "Бат надаас өндөр.",
      options: ["It is very hot.","This room is smaller.","Bat is taller than me.","This is the longest road."], answer: "Bat is taller than me.",
      explanation: "Надаас өндөр гэвэл taller than me гэнэ.",
    },
    {
      id: "a1-24-4", ruleId: 24, kind: "translate",
      question: "Энэ хамгийн урт зам.",
      options: ["It is very hot.","This room is smaller.","Bat is taller than me.","This is the longest road."], answer: "This is the longest road.",
      explanation: "Хамгийн урт гэвэл the longest гэнэ.",
    },
    {
      id: "a1-24-5", ruleId: 24, kind: "fill",
      question: "This is the ___ day of the year.",
      options: ["long","longer","longest","length"], answer: "longest",
      explanation: "Бүх өдрөөс нэгийг онцолсон тул the longest хэрэглэнэ.",
    },
    {
      id: "a1-24-6", ruleId: 24, kind: "fill",
      question: "My hair is ___ than yours.",
      options: ["long","longer","longest","length"], answer: "longer",
      explanation: "Than нь үсний уртыг харьцуулж байгааг заана. Long → longer.",
    },
    {
      id: "a1-24-7", ruleId: 24, kind: "fill",
      question: "The film is very ___.",
      options: ["long","longer","longest","length"], answer: "long",
      explanation: "Very-ийн дараа long гэсэн үндсэн хэлбэр орно.",
    },
    {
      id: "a1-24-8", ruleId: 24, kind: "fill",
      question: "Today is ___ than yesterday.",
      options: ["hotter","hot","hottest","more hotter"], answer: "hotter",
      explanation: "Hot-ийн сүүлийн t-г давхарлан -er нэмнэ. Hotter than гэвэл илүү халуун гэсэн үг.",
    },
    {
      id: "a1-24-9", ruleId: 24, kind: "fill",
      question: "The soup is very ___.",
      options: ["hot","hotter","hottest","heat"], answer: "hot",
      explanation: "Very нь халуун гэсэн шинжийг тодотгох тул hot орно.",
    },
    {
      id: "a1-24-10", ruleId: 24, kind: "fill",
      question: "July is the ___ month of the year here.",
      options: ["hottest","hot","hotter","heat"], answer: "hottest",
      explanation: "Жилийн бүх сараас хамгийн халууныг the hottest гэнэ.",
    },
  ],
};
