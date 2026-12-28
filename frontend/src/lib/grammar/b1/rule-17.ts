import type { GrammarRule } from '../types';

const answerNote17 = "«Магадгүй» гэдгийг may эсвэл might дээр үйл үгийн үндсэн хэлбэр нэмж хэлнэ. Нэлээд магадлалтай гэж үзвэл will probably гэж хэлж болно. Үгүйсгэхэд probably won’t гэсэн дараалал түгээмэл.";

export const b1Rule17: GrammarRule = {
  id: 17,
  title: "May, might, probably",
  titleMn: "Таамаглалаа хэр итгэлтэй хэлэхээ сонгох",
  hook: "Таамаглахдаа хэр итгэлтэй байгаагаа илэрхийлнэ.",
  summary: answerNote17,
  selfCheck: {
    prompt: "Тэр ирэхгүй байх магадлалтай.",
    answer: "He probably won’t come."
  },
  structure: "May, might, probably",
  structureParts: [
    {
      text: "May, might, probably",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "She may be late.",
      mn: "Тэр хоцорч магадгүй."
    },
    {
      en: "It might snow.",
      mn: "Цас орж магадгүй."
    },
    {
      en: "We’ll probably win.",
      mn: "Бид ялах магадлал өндөр."
    },
    {
      en: "He probably won’t come.",
      mn: "Тэр ирэхгүй байх магадлалтай."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "It might rains.",
      correct: "It might rain.",
      explanation: answerNote17
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote17,
  quiz: [
    {
      id: "b1-17-1", ruleId: 17, kind: "translate",
      question: "Тэр хоцорч магадгүй.",
      options: ["She may be late.","It might snow.","We’ll probably win.","He probably won’t come."], answer: "She may be late.",
      explanation: "Хоцрох боломжтойг may be late гэнэ. Late нь тэмдэг нэр учраас be орно.",
    },
    {
      id: "b1-17-2", ruleId: 17, kind: "translate",
      question: "Цас орж магадгүй.",
      options: ["She may be late.","It might snow.","We’ll probably win.","He probably won’t come."], answer: "It might snow.",
      explanation: "Цас орж магадгүй гэвэл might snow гэнэ.",
    },
    {
      id: "b1-17-3", ruleId: 17, kind: "translate",
      question: "Бид ялах магадлал өндөр.",
      options: ["She may be late.","It might snow.","We’ll probably win.","He probably won’t come."], answer: "We’ll probably win.",
      explanation: "Ялах магадлал өндөр гэдгийг will probably win гэнэ.",
    },
    {
      id: "b1-17-4", ruleId: 17, kind: "translate",
      question: "Тэр ирэхгүй байх магадлалтай.",
      options: ["She may be late.","It might snow.","We’ll probably win.","He probably won’t come."], answer: "He probably won’t come.",
      explanation: "Ирэхгүй байх магадлалтай гэвэл probably won’t come гэнэ.",
    },
    {
      id: "b1-17-5", ruleId: 17, kind: "fill",
      question: "She may ___ early.",
      options: ["arrive","arrives","arriving","to arrive"], answer: "arrive",
      explanation: "May-ийн дараа arrive хувирахгүй.",
    },
    {
      id: "b1-17-6", ruleId: 17, kind: "fill",
      question: "He might not ___ today.",
      options: ["arrive","arrives","arriving","to arrive"], answer: "arrive",
      explanation: "Might not-ийн дараа arrive үндсэн хэлбэрээрээ орно.",
    },
    {
      id: "b1-17-7", ruleId: 17, kind: "fill",
      question: "They will probably ___ late.",
      options: ["arrive","arrives","arriving","to arrive"], answer: "arrive",
      explanation: "Will болон arrive хоёрын дунд probably орсон ч arrive хувирахгүй.",
    },
    {
      id: "b1-17-8", ruleId: 17, kind: "fill",
      question: "I’ll ___ stay.",
      options: ["probably","probable","probability","probabilities"], answer: "probably",
      explanation: "Stay үйлдлийн магадлалыг дайвар үг probably тодотгоно.",
    },
    {
      id: "b1-17-9", ruleId: 17, kind: "fill",
      question: "It’s quite ___ that he’ll win. (магадлалтай)",
      options: ["probably","probable","probability","probabilities"], answer: "probable",
      explanation: "It’s quite probable that … гэдэгт probable нь тэмдэг нэр. Араас нь юу болох магадлалтайг хэлнэ.",
    },
    {
      id: "b1-17-10", ruleId: 17, kind: "fill",
      question: "We ___ won’t finish today.",
      options: ["probably","probable","probability","probabilities"], answer: "probably",
      explanation: "Probably нь энд won’t-ийн өмнө орно.",
    },
  ],
};
