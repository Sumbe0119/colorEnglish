import type { GrammarRule } from '../types';

const answerNote21 = "«Би ням гараг бүр цэцэрлэгт хүрээлэнд хөлбөмбөг тоглодог» гэхэд үйл үг төгсгөлд байна. Англиар эхлээд I play football, дараа нь газар, хугацааг хэлж болно. Хугацааг өгүүлбэрийн эхэнд ч гаргаж болно.";

export const a2Rule21: GrammarRule = {
  id: 21,
  title: "Time, place and frequency",
  titleMn: "Хаана, хэзээ, хэр ойрхон гэдгийг хэлэх",
  hook: "Үйлдэлдээ газар, хугацаа, давтамж нэмнэ.",
  summary: answerNote21,
  selfCheck: {
    prompt: "Тэр ажилдаа ихэвчлэн алхаж очдог.",
    answer: "She often walks to work."
  },
  structure: "Time, place and frequency",
  structureParts: [
    {
      text: "Time, place and frequency",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "We study at home at night.",
      mn: "Бид орой гэртээ хичээллэдэг."
    },
    {
      en: "I run twice a week.",
      mn: "Би долоо хоногт хоёр удаа гүйдэг."
    },
    {
      en: "On Fridays we eat out.",
      mn: "Баасан гараг бүр бид гадуур хооллодог."
    },
    {
      en: "She often walks to work.",
      mn: "Тэр ажилдаа ихэвчлэн алхаж очдог."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I play every day football.",
      correct: "I play football every day.",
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
      id: "a2-21-1", ruleId: 21, kind: "translate",
      question: "Бид шөнө гэртээ хичээллэдэг.",
      options: ["We study at home at night.","I run twice a week.","On Fridays we eat out.","She often walks to work."], answer: "We study at home at night.",
      explanation: "At home нь газар, at night нь хугацаа заана. Энд газрыг эхэлж хэлжээ.",
    },
    {
      id: "a2-21-2", ruleId: 21, kind: "translate",
      question: "Би долоо хоногт хоёр удаа гүйдэг.",
      options: ["We study at home at night.","I run twice a week.","On Fridays we eat out.","She often walks to work."], answer: "I run twice a week.",
      explanation: "Долоо хоногт хоёр удаа гэвэл twice a week гэнэ.",
    },
    {
      id: "a2-21-3", ruleId: 21, kind: "translate",
      question: "Баасан гараг бүр бид гадуур хооллодог.",
      options: ["We study at home at night.","I run twice a week.","On Fridays we eat out.","She often walks to work."], answer: "On Fridays we eat out.",
      explanation: "On Fridays нь баасан гараг бүр гэсэн утгатай. Хугацааг эхэнд тавьжээ.",
    },
    {
      id: "a2-21-4", ruleId: 21, kind: "translate",
      question: "Тэр ажилдаа ихэвчлэн алхаж очдог.",
      options: ["We study at home at night.","I run twice a week.","On Fridays we eat out.","She often walks to work."], answer: "She often walks to work.",
      explanation: "Often-ийг walks-ийн өмнө байрлуулна.",
    },
    {
      id: "a2-21-5", ruleId: 21, kind: "fill",
      question: "I swim ___ a week. (хоёр удаа)",
      options: ["once","twice","every","three times"], answer: "twice",
      explanation: "Twice a week нь долоо хоногт хоёр удаа гэсэн утгатай.",
    },
    {
      id: "a2-21-6", ruleId: 21, kind: "fill",
      question: "We meet ___ Friday. (бүр)",
      options: ["once","twice","every","three times"], answer: "every",
      explanation: "Every Friday нь баасан гараг бүр гэсэн утгатай.",
    },
    {
      id: "a2-21-7", ruleId: 21, kind: "fill",
      question: "He visits ___ a year. (нэг удаа)",
      options: ["once","twice","every","three times"], answer: "once",
      explanation: "Жилд нэг удаа гэвэл once a year гэнэ.",
    },
    {
      id: "a2-21-8", ruleId: 21, kind: "fill",
      question: "She trains ___ a week. (гурван удаа)",
      options: ["once","twice","every","three times"], answer: "three times",
      explanation: "Гурван удаа гэвэл three times гэнэ. Араас нь a week орно.",
    },
    {
      id: "a2-21-9", ruleId: 21, kind: "fill",
      question: "We eat together ___ evening. (бүр)",
      options: ["once","twice","every","three times"], answer: "every",
      explanation: "Орой бүр гэдгийг every evening гэнэ.",
    },
    {
      id: "a2-21-10", ruleId: 21, kind: "fill",
      question: "I call ___ a day. (хоёр удаа)",
      options: ["once","twice","every","three times"], answer: "twice",
      explanation: "Өдөрт хоёр удаа гэвэл twice a day гэнэ.",
    },
  ],
};
