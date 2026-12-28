import type { GrammarRule } from '../types';

const answerNote20 = "«Хаашаа явсан бэ?» гэхэд өнгөрсөн цагийг did илэрхийлдэг тул go гэж үндсэн хэлбэрээр хэлнэ. Байрлал, төлөв асуувал was эсвэл were хэрэглэнэ. Хэн үйлдсэнийг асуухад Who called? гэж did-гүй хэлнэ.";

export const a2Rule20: GrammarRule = {
  id: 20,
  title: "Past questions",
  titleMn: "Өнгөрсөн явдлыг лавлаж асуух",
  hook: "Өнгөрсөн явдлыг лавлаж асууна.",
  summary: answerNote20,
  selfCheck: {
    prompt: "Тэр эрэгтэй яагаад хоцорсон бэ?",
    answer: "Why was he late?"
  },
  structure: "Past questions",
  structureParts: [
    {
      text: "Past questions",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "When did you arrive?",
      mn: "Чи хэзээ ирсэн бэ?"
    },
    {
      en: "Where were you?",
      mn: "Чи хаана байсан бэ?"
    },
    {
      en: "Who broke the cup?",
      mn: "Аягыг хэн хагалсан бэ?"
    },
    {
      en: "Why was he late?",
      mn: "Тэр эрэгтэй яагаад хоцорсон бэ?"
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "Where did you went?",
      correct: "Where did you go?",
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
      id: "a2-20-1", ruleId: 20, kind: "translate",
      question: "Чи өчигдөр хэдэн цагт ирсэн бэ?",
      options: ["What time did you arrive yesterday?","Where were you?","Who broke the cup?","Why was he late?"], answer: "What time did you arrive yesterday?",
      explanation: "Цагийг what time гэж асуугаад did you arrive гэсэн дараалал хэрэглэнэ.",
    },
    {
      id: "a2-20-2", ruleId: 20, kind: "translate",
      question: "Чи хаана байсан бэ?",
      options: ["When did you arrive?","Where were you?","Who broke the cup?","Why was he late?"], answer: "Where were you?",
      explanation: "You-тэй өнгөрсөн цагт were орно. Байршлыг where гэж асууна.",
    },
    {
      id: "a2-20-3", ruleId: 20, kind: "translate",
      question: "Аягыг хэн хагалсан бэ?",
      options: ["When did you arrive?","Where were you?","Who broke the cup?","Why was he late?"], answer: "Who broke the cup?",
      explanation: "Who нь аяга хагалсан хүнийг заах тул broke шууд орно.",
    },
    {
      id: "a2-20-4", ruleId: 20, kind: "translate",
      question: "Тэр эрэгтэй яагаад хоцорсон бэ?",
      options: ["When did you arrive?","Where were you?","Who broke the cup?","Why was he late?"], answer: "Why was he late?",
      explanation: "Төлөв заасан late-ийн өмнө he-тэй was хэрэглэнэ.",
    },
    {
      id: "a2-20-5", ruleId: 20, kind: "fill",
      question: "Where ___ she go yesterday?",
      options: ["did","was","were","does"], answer: "did",
      explanation: "Өнгөрсөнд хаашаа явсныг асуухад did she go гэнэ.",
    },
    {
      id: "a2-20-6", ruleId: 20, kind: "fill",
      question: "Why ___ you tired last night?",
      options: ["did","was","were","does"], answer: "were",
      explanation: "You-тэй өнгөрсөн цагт were хэрэглэнэ. Tired нь төлөв заана.",
    },
    {
      id: "a2-20-7", ruleId: 20, kind: "fill",
      question: "When ___ he born?",
      options: ["did","was","were","does"], answer: "was",
      explanation: "Төрсөн хугацааг When was he born? гэж асууна.",
    },
    {
      id: "a2-20-8", ruleId: 20, kind: "fill",
      question: "What did you ___?",
      options: ["buy","bought","buys","buying"], answer: "buy",
      explanation: "Did нь өнгөрсөн цагийг заасан тул buy хувирахгүй.",
    },
    {
      id: "a2-20-9", ruleId: 20, kind: "fill",
      question: "Who ___ this yesterday?",
      options: ["buy","bought","buys","buying"], answer: "bought",
      explanation: "Худалдаж авсан хүн нь асуултын эзэн тул Who bought …? гэнэ.",
    },
    {
      id: "a2-20-10", ruleId: 20, kind: "fill",
      question: "Where did Bat ___ it?",
      options: ["buy","bought","buys","buying"], answer: "buy",
      explanation: "Did-ийн дараа эзэн Bat орж, араас нь buy хувиралгүй орно.",
    },
  ],
};
