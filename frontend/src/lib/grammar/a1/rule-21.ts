import type { GrammarRule } from '../types';

const answerNote21 = "«Хаалгаа хаа» гэдэг шиг хэнд хандаж байгааг хэлэхгүйгээр үйл үгийн үндсэн хэлбэрээр эхэлнэ. Хориглохдоо Don’t, эелдгээр хүсэхдээ Please нэмнэ.";

export const rule21: GrammarRule = {
  id: 21,
  title: "Imperatives",
  titleMn: "Заавар өгөх, хориглох",
  hook: "Заавар өгч, хориглоно.",
  summary: answerNote21,
  selfCheck: {
    prompt: "Энд зүүн эргэ.",
    answer: "Turn left here."
  },
  structure: "Imperatives",
  structureParts: [
    {
      text: "Imperatives",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "Open your book.",
      mn: "Номоо нээ."
    },
    {
      en: "Please sit down.",
      mn: "Та сууна уу."
    },
    {
      en: "Don’t touch it.",
      mn: "Үүнд бүү хүр."
    },
    {
      en: "Turn left here.",
      mn: "Энд зүүн эргэ."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "Don’t to run.",
      correct: "Don’t run.",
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
      id: "a1-21-1", ruleId: 21, kind: "translate",
      question: "Номоо нээ.",
      options: ["Open your book.","Please sit down.","Don’t touch it.","Turn left here."], answer: "Open your book.",
      explanation: "Номоо нээ гэсэн зааврыг Open гэж үйл үгээр эхлүүлнэ.",
    },
    {
      id: "a1-21-2", ruleId: 21, kind: "translate",
      question: "Та сууна уу.",
      options: ["Open your book.","Please sit down.","Don’t touch it.","Turn left here."], answer: "Please sit down.",
      explanation: "Please нэмэхэд sit down гэсэн заавар эелдэг хүсэлт болно.",
    },
    {
      id: "a1-21-3", ruleId: 21, kind: "translate",
      question: "Үүнд бүү хүр.",
      options: ["Open your book.","Please sit down.","Don’t touch it.","Turn left here."], answer: "Don’t touch it.",
      explanation: "Хүрэхийг хориглохдоо Don’t touch гэж хэлнэ.",
    },
    {
      id: "a1-21-4", ruleId: 21, kind: "translate",
      question: "Энд зүүн эргэ.",
      options: ["Open your book.","Please sit down.","Don’t touch it.","Turn left here."], answer: "Turn left here.",
      explanation: "Зүүн эргэхийг turn left гэнэ. Here нь хаана эргэхийг заана.",
    },
    {
      id: "a1-21-5", ruleId: 21, kind: "fill",
      question: "Please ___ the door.",
      options: ["open","opens","opening","to open"], answer: "open",
      explanation: "Please-ийн дараа үйл үгийн үндсэн хэлбэр open орно.",
    },
    {
      id: "a1-21-6", ruleId: 21, kind: "fill",
      question: "Don’t ___ the box.",
      options: ["open","opens","opening","to open"], answer: "open",
      explanation: "Don’t-ийн дараа open гэж хэлнэ. To хэрэггүй.",
    },
    {
      id: "a1-21-7", ruleId: 21, kind: "fill",
      question: "Please ___ your eyes.",
      options: ["open","opens","opening","to open"], answer: "open",
      explanation: "Захирах өгүүлбэрт open гэсэн үндсэн хэлбэр орно.",
    },
    {
      id: "a1-21-8", ruleId: 21, kind: "fill",
      question: "___ run here.",
      options: ["Don’t","Doesn’t","Not","Isn’t"], answer: "Don’t",
      explanation: "Гүйхийг хориглохдоо Don’t run гэнэ.",
    },
    {
      id: "a1-21-9", ruleId: 21, kind: "fill",
      question: "___ be late.",
      options: ["Don’t","Doesn’t","Not","Isn’t"], answer: "Don’t",
      explanation: "«Бүү хоцор» гэвэл Don’t be late гэнэ. Late нь тэмдэг нэр тул be хэрэгтэй.",
    },
    {
      id: "a1-21-10", ruleId: 21, kind: "fill",
      question: "___ forget your passport.",
      options: ["Don’t","Doesn’t","Not","Isn’t"], answer: "Don’t",
      explanation: "Мартахгүй байхыг сануулахдаа Don’t forget гэнэ.",
    },
  ],
};
