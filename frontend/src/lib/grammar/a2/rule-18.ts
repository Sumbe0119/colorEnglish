import type { GrammarRule } from '../types';

const answerNote18 = "Монгол хэлэнд «гэрт» гэдэг нь байрлал ч байж болно, очих газар ч байж болно. Дотор байгаа бол in, гаднаас дотогш бол into, дотроос гадагш бол out of гэнэ. Задгай талбайг хөндлөн туулахад across, хонгил дундуур явахад through хэрэглэнэ.";

export const a2Rule18: GrammarRule = {
  id: 18,
  title: "Across, through, into, out of",
  titleMn: "Зам зааж, хөдөлгөөний чиглэл хэлэх",
  hook: "Зам зааж, хөдөлгөөний чиглэлийг хэлнэ.",
  summary: answerNote18,
  selfCheck: {
    prompt: "Тэр банкнаас гарч ирэв.",
    answer: "She came out of the bank."
  },
  structure: "Across, through, into, out of",
  structureParts: [
    {
      text: "Across, through, into, out of",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "Walk across the street.",
      mn: "Гудамж хөндлөн гараарай."
    },
    {
      en: "Drive through the tunnel.",
      mn: "Хонгилоор машинаа жолоодож гараарай."
    },
    {
      en: "He ran into the shop.",
      mn: "Тэр дэлгүүр лүү гүйж оров."
    },
    {
      en: "She came out of the bank.",
      mn: "Тэр банкнаас гарч ирэв."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "She went to into the room.",
      correct: "She went into the room.",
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
      id: "a2-18-1", ruleId: 18, kind: "translate",
      question: "Гудамж хөндлөн гараарай.",
      options: ["Walk across the street.","Drive through the tunnel.","He ran into the shop.","She came out of the bank."], answer: "Walk across the street.",
      explanation: "Замын нэг талаас нөгөө тал руу гарахыг walk across гэнэ.",
    },
    {
      id: "a2-18-2", ruleId: 18, kind: "translate",
      question: "Хонгилоор машинаараа нэвт гараарай.",
      options: ["Walk across the street.","Drive through the tunnel.","He ran into the shop.","She came out of the bank."], answer: "Drive through the tunnel.",
      explanation: "Хонгил дундуур явахад through хэрэглэнэ.",
    },
    {
      id: "a2-18-3", ruleId: 18, kind: "translate",
      question: "Тэр дэлгүүрт гүйж орлоо.",
      options: ["Walk across the street.","Drive through the tunnel.","He ran into the shop.","She came out of the bank."], answer: "He ran into the shop.",
      explanation: "Гаднаас дотогш гүйж орсон тул ran into гэж хэлнэ.",
    },
    {
      id: "a2-18-4", ruleId: 18, kind: "translate",
      question: "Тэр банкнаас гарч ирэв.",
      options: ["Walk across the street.","Drive through the tunnel.","He ran into the shop.","She came out of the bank."], answer: "She came out of the bank.",
      explanation: "Банкны дотроос гарч ирснийг came out of гэж хэлнэ.",
    },
    {
      id: "a2-18-5", ruleId: 18, kind: "fill",
      question: "Walk ___ the road. (хөндлөн)",
      options: ["across","through","into","out of"], answer: "across",
      explanation: "Зам хөндлөн гарахад across хэрэглэнэ.",
    },
    {
      id: "a2-18-6", ruleId: 18, kind: "fill",
      question: "Go ___ the tunnel. (дундуур)",
      options: ["across","through","into","out of"], answer: "through",
      explanation: "Хонгилын дотор талаар нэвт явахад through хэрэглэнэ.",
    },
    {
      id: "a2-18-7", ruleId: 18, kind: "fill",
      question: "Step ___ the lift. (дотогш)",
      options: ["across","through","into","out of"], answer: "into",
      explanation: "Цахилгаан шатанд орох хөдөлгөөнийг into заана.",
    },
    {
      id: "a2-18-8", ruleId: 18, kind: "fill",
      question: "Get ___ the car. (машинаас буу)",
      options: ["across","through","into","out of"], answer: "out of",
      explanation: "Машинаас буухыг get out of the car гэнэ.",
    },
    {
      id: "a2-18-9", ruleId: 18, kind: "fill",
      question: "We swam ___ the river. (нөгөө эрэг хүртэл)",
      options: ["across","through","into","out of"], answer: "across",
      explanation: "Голын нөгөө эрэг хүртэл сэлсэн тул across орно.",
    },
    {
      id: "a2-18-10", ruleId: 18, kind: "fill",
      question: "She looked ___ the window. (цонхоор гадагш)",
      options: ["across","through","into","out of"], answer: "through",
      explanation: "Цонхоор нэвт харахыг look through the window гэнэ.",
    },
  ],
};
