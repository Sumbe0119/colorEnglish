import type { GrammarRule } from '../types';

const answerNote20 = "«Хэтэрхий» гэвэл too, «хангалттай» гэвэл enough хэрэглэнэ. So cold гэхэд шинжийг, such a cold day гэхэд нэр үгтэй хэсгийг тодотгоно. Үр дүнг that-аар холбож болно.";

export const b1Rule20: GrammarRule = {
  id: 20,
  title: "Too, enough, so, such",
  titleMn: "Хэмжээ, үр нөлөөг тодотгох",
  hook: "Шинж чанар хэр хүчтэй илэрснийг үр дагавартай нь хэлнэ.",
  summary: answerNote20,
  selfCheck: {
    prompt: "Ямар сайхан кино байсан гээч!",
    answer: "It was such a good film!"
  },
  structure: "Too, enough, so, such",
  structureParts: [
    {
      text: "Too, enough, so, such",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "It’s too far to walk.",
      mn: "Алхаж очиход хэтэрхий хол байна."
    },
    {
      en: "She’s old enough to vote.",
      mn: "Тэр санал өгөх насанд хүрсэн."
    },
    {
      en: "I was so tired that I fell asleep.",
      mn: "Би маш их ядарсан тул унтчихсан."
    },
    {
      en: "It was such a good film!",
      mn: "Ямар сайхан кино байсан гээч!"
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "It was so a cold day.",
      correct: "It was such a cold day.",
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
      id: "b1-20-1", ruleId: 20, kind: "translate",
      question: "Алхаж очиход хэтэрхий хол байна.",
      options: ["It’s too far to walk.","She’s old enough to vote.","I was so tired that I fell asleep.","It was such a good film!"], answer: "It’s too far to walk.",
      explanation: "Алхахад дэндүү хол гэсэн санааг too far to walk илэрхийлнэ.",
    },
    {
      id: "b1-20-2", ruleId: 20, kind: "translate",
      question: "Тэр санал өгөх насанд хүрсэн.",
      options: ["It’s too far to walk.","She’s old enough to vote.","I was so tired that I fell asleep.","It was such a good film!"], answer: "She’s old enough to vote.",
      explanation: "Enough нь old-ийн дараа орно. Old enough to vote гэдэг нь санал өгөх насанд хүрсэн гэсэн үг.",
    },
    {
      id: "b1-20-3", ruleId: 20, kind: "translate",
      question: "Би маш их ядарсан тул унтчихсан.",
      options: ["It’s too far to walk.","She’s old enough to vote.","I was so tired that I fell asleep.","It was such a good film!"], answer: "I was so tired that I fell asleep.",
      explanation: "Ядарсны үр дүнг so tired that … гэж холбоно.",
    },
    {
      id: "b1-20-4", ruleId: 20, kind: "translate",
      question: "Ямар сайхан кино байсан гээч!",
      options: ["It’s too far to walk.","She’s old enough to vote.","I was so tired that I fell asleep.","It was such a good film!"], answer: "It was such a good film!",
      explanation: "A good film нь нэр үгийн бүлэг тул such a good film гэнэ.",
    },
    {
      id: "b1-20-5", ruleId: 20, kind: "fill",
      question: "It was ___ a long trip that we stopped twice.",
      options: ["too","enough","so","such"], answer: "such",
      explanation: "A long trip-ийн өмнө such хэрэглэнэ. That-аар үр дүнг холбоно.",
    },
    {
      id: "b1-20-6", ruleId: 20, kind: "fill",
      question: "She was ___ busy that she forgot lunch.",
      options: ["too","enough","so","such"], answer: "so",
      explanation: "Busy нь тэмдэг нэр тул so busy that … гэнэ.",
    },
    {
      id: "b1-20-7", ruleId: 20, kind: "fill",
      question: "It is warm ___ to swim.",
      options: ["too","enough","so","such"], answer: "enough",
      explanation: "Warm нь тэмдэг нэр учраас enough түүний дараа орно.",
    },
    {
      id: "b1-20-8", ruleId: 20, kind: "fill",
      question: "This box is ___ heavy for me to lift. (хэт)",
      options: ["too","enough","so","such"], answer: "too",
      explanation: "Өргөж дийлэхгүй хүнд гэдгийг too heavy for me to lift гэнэ.",
    },
    {
      id: "b1-20-9", ruleId: 20, kind: "fill",
      question: "We have ___ chairs for everyone.",
      options: ["too","enough","so","such"], answer: "enough",
      explanation: "Chairs нь нэр үг тул enough өмнө нь орно.",
    },
    {
      id: "b1-20-10", ruleId: 20, kind: "fill",
      question: "It was ___ bad weather that we stayed in.",
      options: ["too","enough","so","such"], answer: "such",
      explanation: "Weather нь тоолдоггүй нэр үг. Such bad weather гэдэгт a хэрэглэхгүй.",
    },
  ],
};
