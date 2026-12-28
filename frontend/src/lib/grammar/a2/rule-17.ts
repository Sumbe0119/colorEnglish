import type { GrammarRule } from '../types';

const answerNote17 = "«Унших дуртай», «уншихыг хүсдэг» гэхэд монголоор ижил язгууртай үг орно. Англиар enjoy-ийн дараа reading, want болон would like-ийн дараа to read орно. Like-ийн дараа хоёр хэлбэр хоёулаа боломжтой.";

export const a2Rule17: GrammarRule = {
  id: 17,
  title: "Enjoy doing, want to do",
  titleMn: "Сонирхол, хүсэл зорилгоо хэлэх",
  hook: "Юу хийх дуртай, юу хийхийг хүсэж байгаагаа хэлнэ.",
  summary: answerNote17,
  selfCheck: {
    prompt: "Би алхах дуртай.",
    answer: "I like walking."
  },
  structure: "Enjoy doing, want to do",
  structureParts: [
    {
      text: "Enjoy doing, want to do",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I enjoy fishing.",
      mn: "Би загас барих дуртай."
    },
    {
      en: "She wants to learn Korean.",
      mn: "Тэр солонгос хэл сурмаар байна."
    },
    {
      en: "We’d like to order.",
      mn: "Бид захиалгаа өгье."
    },
    {
      en: "I like walking.",
      mn: "Би алхах дуртай."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I enjoy to swim.",
      correct: "I enjoy swimming.",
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
      id: "a2-17-1", ruleId: 17, kind: "translate",
      question: "Би загас барих дуртай.",
      options: ["I enjoy fishing.","She wants to learn Korean.","We’d like to order.","I like walking."], answer: "I enjoy fishing.",
      explanation: "Enjoy-ийн дараа fishing гэж -ing хэлбэр хэрэглэнэ.",
    },
    {
      id: "a2-17-2", ruleId: 17, kind: "translate",
      question: "Тэр солонгос хэл сурмаар байна.",
      options: ["I enjoy fishing.","She wants to learn Korean.","We’d like to order.","I like walking."], answer: "She wants to learn Korean.",
      explanation: "She wants to learn гэвэл тэр сурахыг хүсэж байна гэсэн үг.",
    },
    {
      id: "a2-17-3", ruleId: 17, kind: "translate",
      question: "Бид захиалгаа өгье.",
      options: ["I enjoy fishing.","She wants to learn Korean.","We’d like to order.","I like walking."], answer: "We’d like to order.",
      explanation: "Захиалга өгөхдөө We would like to order гэдгийг товчилж We’d like to order гэнэ.",
    },
    {
      id: "a2-17-4", ruleId: 17, kind: "translate",
      question: "Би алхах дуртай.",
      options: ["I enjoy fishing.","She wants to learn Korean.","We’d like to order.","I like walking."], answer: "I like walking.",
      explanation: "Like-ийн дараа walking хэрэглэж дуртай зүйлээ хэлж болно.",
    },
    {
      id: "a2-17-5", ruleId: 17, kind: "fill",
      question: "I enjoy ___.",
      options: ["cook","cooking","to cook","cooks"], answer: "cooking",
      explanation: "Enjoy-ийн дараа cooking орно.",
    },
    {
      id: "a2-17-6", ruleId: 17, kind: "fill",
      question: "He wants ___ for his family.",
      options: ["cook","cooking","to cook","cooks"], answer: "to cook",
      explanation: "Wants-ийн дараа to cook гэнэ.",
    },
    {
      id: "a2-17-7", ruleId: 17, kind: "fill",
      question: "Would you like ___?",
      options: ["cook","cooking","to cook","cooks"], answer: "to cook",
      explanation: "Хоол хийх санал тавихдаа Would you like to cook? гэнэ.",
    },
    {
      id: "a2-17-8", ruleId: 17, kind: "fill",
      question: "We enjoy ___ together.",
      options: ["travel","travelling","to travel","travels"], answer: "travelling",
      explanation: "Enjoy нь travelling гэсэн -ing хэлбэртэй холбогдоно.",
    },
    {
      id: "a2-17-9", ruleId: 17, kind: "fill",
      question: "They want ___ abroad.",
      options: ["travel","travelling","to travel","travels"], answer: "to travel",
      explanation: "Гадаадад аялах хүсэлтэй гэвэл want to travel abroad гэнэ.",
    },
    {
      id: "a2-17-10", ruleId: 17, kind: "fill",
      question: "I’d like ___ by train.",
      options: ["travel","travelling","to travel","travels"], answer: "to travel",
      explanation: "I’d like-ийн дараа хийх үйлдлээ to travel гэж хэлнэ.",
    },
  ],
};
