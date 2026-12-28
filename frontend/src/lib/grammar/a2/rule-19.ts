import type { GrammarRule } from '../types';

const answerNote19 = "Turn on нь асаах, turn off нь унтраах. It гэх төлөөний үгийг энэ хоёр үгийн дунд тавина. Харин look for нь хайх гэсэн утгатай бөгөөд look for it гэж хамтад нь хэрэглэнэ.";

export const a2Rule19: GrammarRule = {
  id: 19,
  title: "Turn on, take off, look for",
  titleMn: "Өдөр тутмын нийлмэл үйл үг хэрэглэх",
  hook: "Асаах, унтраах, хайх үйлдлийг хэлнэ.",
  summary: answerNote19,
  selfCheck: {
    prompt: "Пальтогоо өмс.",
    answer: "Put on your coat."
  },
  structure: "Turn on, take off, look for",
  structureParts: [
    {
      text: "Turn on, take off, look for",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "Turn off the light.",
      mn: "Гэрлээ унтраа."
    },
    {
      en: "Take off your shoes.",
      mn: "Гутлаа тайл."
    },
    {
      en: "I’m looking for my keys.",
      mn: "Би түлхүүрээ хайж байна."
    },
    {
      en: "Put on your coat.",
      mn: "Пальтогоо өмс."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "Turn on it.",
      correct: "Turn it on.",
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
      id: "a2-19-1", ruleId: 19, kind: "translate",
      question: "Гэрлээ унтраа.",
      options: ["Turn off the light.","Take off your shoes.","I’m looking for my keys.","Put on your coat."], answer: "Turn off the light.",
      explanation: "Гэрэл унтраахыг turn off the light гэнэ.",
    },
    {
      id: "a2-19-2", ruleId: 19, kind: "translate",
      question: "Гутлаа тайл.",
      options: ["Turn off the light.","Take off your shoes.","I’m looking for my keys.","Put on your coat."], answer: "Take off your shoes.",
      explanation: "Хувцас, гутлаа тайлахыг take off гэнэ.",
    },
    {
      id: "a2-19-3", ruleId: 19, kind: "translate",
      question: "Би түлхүүрээ хайж байна.",
      options: ["Turn off the light.","Take off your shoes.","I’m looking for my keys.","Put on your coat."], answer: "I’m looking for my keys.",
      explanation: "Түлхүүрээ хайж байна гэвэл looking for my keys гэнэ.",
    },
    {
      id: "a2-19-4", ruleId: 19, kind: "translate",
      question: "Пальтогоо өмс.",
      options: ["Turn off the light.","Take off your shoes.","I’m looking for my keys.","Put on your coat."], answer: "Put on your coat.",
      explanation: "Гадуур хувцсаа өмсөхийг put on гэдэг.",
    },
    {
      id: "a2-19-5", ruleId: 19, kind: "fill",
      question: "Turn the TV ___. (асаа)",
      options: ["on","off","for","at"], answer: "on",
      explanation: "Зурагт асаахад turn … on хэрэглэнэ.",
    },
    {
      id: "a2-19-6", ruleId: 19, kind: "fill",
      question: "Take ___ your hat. (тайл)",
      options: ["on","off","for","at"], answer: "off",
      explanation: "Малгай тайлахыг take off your hat гэдэг.",
    },
    {
      id: "a2-19-7", ruleId: 19, kind: "fill",
      question: "I’m looking ___ my dog. (хайж байна)",
      options: ["on","off","for","at"], answer: "for",
      explanation: "Хайх гэсэн утгад look for хэрэглэнэ.",
    },
    {
      id: "a2-19-8", ruleId: 19, kind: "fill",
      question: "Put ___ your gloves. (өмс)",
      options: ["on","off","for","at"], answer: "on",
      explanation: "Бээлий өмсөхөд put on хэрэглэнэ.",
    },
    {
      id: "a2-19-9", ruleId: 19, kind: "fill",
      question: "Turn it ___. (унтраа)",
      options: ["on","off","for","at"], answer: "off",
      explanation: "Унтраах гэвэл turn off гэнэ. It нь хоёр үгийн дунд орно.",
    },
    {
      id: "a2-19-10", ruleId: 19, kind: "fill",
      question: "Look ___ the picture. (хар)",
      options: ["on","off","for","at"], answer: "at",
      explanation: "Зургийг харахдаа look at the picture гэнэ.",
    },
  ],
};
