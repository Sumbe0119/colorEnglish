import type { GrammarRule } from '../types';

const answerNote18 = "Put off буюу хойшлуулах, give up буюу болих гэсэн үйл үгсийн дунд it орж болно. Харин look after буюу асрах, run out of буюу дуусах гэсэн холбоог салгахгүй.";

export const b1Rule18: GrammarRule = {
  id: 18,
  title: "Give up, put off, look after",
  titleMn: "Нийлмэл үйл үгийн утга ба үгийн дараалал",
  hook: "Хойшлуулах, болих, асрах үйлдлийг нийлмэл үйл үгээр хэлнэ.",
  summary: answerNote18,
  selfCheck: {
    prompt: "Бидний түлш дууссан.",
    answer: "We ran out of fuel."
  },
  structure: "Give up, put off, look after",
  structureParts: [
    {
      text: "Give up, put off, look after",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I gave up smoking.",
      mn: "Би тамхи татахаа больсон."
    },
    {
      en: "We put off the meeting.",
      mn: "Бид хурлыг хойшлуулсан."
    },
    {
      en: "I look after my sister’s daughter.",
      mn: "Би эгчийнхээ охиныг асардаг."
    },
    {
      en: "We ran out of fuel.",
      mn: "Бидний түлш дууссан."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "We put off it.",
      correct: "We put it off.",
      explanation: answerNote18
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote18,
  quiz: [
    {
      id: "b1-18-1", ruleId: 18, kind: "translate",
      question: "Би тамхи татахаа больсон.",
      options: ["I gave up smoking.","We put off the meeting.","I look after my sister’s daughter.","We ran out of fuel."], answer: "I gave up smoking.",
      explanation: "Зуршлаасаа гарсан бол gave up гээд араас нь smoking гэж хэлнэ.",
    },
    {
      id: "b1-18-2", ruleId: 18, kind: "translate",
      question: "Бид хурлыг хойшлуулсан.",
      options: ["I gave up smoking.","We put off the meeting.","I look after my sister’s daughter.","We ran out of fuel."], answer: "We put off the meeting.",
      explanation: "Хурлыг хойшлуулах гэвэл put off the meeting гэнэ.",
    },
    {
      id: "b1-18-3", ruleId: 18, kind: "translate",
      question: "Би эгчийнхээ охиныг асардаг.",
      options: ["I gave up smoking.","We put off the meeting.","I look after my sister’s daughter.","We ran out of fuel."], answer: "I look after my sister’s daughter.",
      explanation: "Асрах гэвэл look after гэнэ. After-ийн дараа хэнийг асардгаа хэлнэ.",
    },
    {
      id: "b1-18-4", ruleId: 18, kind: "translate",
      question: "Бидний түлш дууссан.",
      options: ["I gave up smoking.","We put off the meeting.","I look after my sister’s daughter.","We ran out of fuel."], answer: "We ran out of fuel.",
      explanation: "Түлш дууссан гэдгийг ran out of fuel гэнэ.",
    },
    {
      id: "b1-18-5", ruleId: 18, kind: "fill",
      question: "Don’t give ___. (бүү бууж өг)",
      options: ["up","off","after","out of"], answer: "up",
      explanation: "Give up нь бууж өгөх гэсэн утгатай. Don’t give up гэвэл бүү бууж өг гэсэн санаа.",
    },
    {
      id: "b1-18-6", ruleId: 18, kind: "fill",
      question: "We put it ___ until May. (хойшлуулсан)",
      options: ["up","off","after","out of"], answer: "off",
      explanation: "Хойшлуулах гэвэл put off гэнэ. It-ийг хоёр үгийн дунд тавина.",
    },
    {
      id: "b1-18-7", ruleId: 18, kind: "fill",
      question: "Who looks ___ your cat? (асардаг)",
      options: ["up","off","after","out of"], answer: "after",
      explanation: "Муурыг хэн асардгийг асууж байгаа тул looks after орно.",
    },
    {
      id: "b1-18-8", ruleId: 18, kind: "fill",
      question: "We ran ___ milk. (дууссан)",
      options: ["up","off","after","out of"], answer: "out of",
      explanation: "Сүү дууссан гэвэл ran out of milk гэнэ.",
    },
    {
      id: "b1-18-9", ruleId: 18, kind: "fill",
      question: "He gave ___ coffee. (болисон)",
      options: ["up","off","after","out of"], answer: "up",
      explanation: "Кофе уухаа больсныг gave up coffee гэж хэлнэ.",
    },
    {
      id: "b1-18-10", ruleId: 18, kind: "fill",
      question: "They put ___ the trip. (хойшлуулсан)",
      options: ["up","off","after","out of"], answer: "off",
      explanation: "Аяллыг хойшлуулсан гэвэл put off the trip гэнэ.",
    },
  ],
};
