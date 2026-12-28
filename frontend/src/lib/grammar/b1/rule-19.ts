import type { GrammarRule } from '../types';

const answerNote19 = "«Бороо орсон учраас» гэвэл because it rained, «борооны улмаас» гэвэл because of the rain гэнэ. Үр дагаврыг so эсвэл шинэ өгүүлбэрт As a result гэж эхлүүлнэ. Despite нь хүлээлтээс өөр үр дүнг илэрхийлнэ.";

export const b1Rule19: GrammarRule = {
  id: 19,
  title: "So, because of, despite, as a result",
  titleMn: "Шалтгаан, үр дүн, эсрэгцлийг холбох",
  hook: "Шалтгаан, үр дүн, эсрэг санааг холбоно.",
  summary: answerNote19,
  selfCheck: {
    prompt: "Хүйтэрч хөлдсөнөөс болж хоолойнууд хагарсан.",
    answer: "It froze. As a result, the pipes burst."
  },
  structure: "So, because of, despite, as a result",
  structureParts: [
    {
      text: "So, because of, despite, as a result",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I was ill, so I stayed home.",
      mn: "Би өвдсөн тул гэртээ үлдсэн."
    },
    {
      en: "We stopped because of the fog.",
      mn: "Бид манангаас болж зогссон."
    },
    {
      en: "We finished despite the delay.",
      mn: "Саатсан ч бид дуусгасан."
    },
    {
      en: "It froze. As a result, the pipes burst.",
      mn: "Хүйтэрч хөлдсөнөөс болж хоолойнууд хагарсан."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "We stayed home because of it rained.",
      correct: "We stayed home because it rained.",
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
      id: "b1-19-1", ruleId: 19, kind: "translate",
      question: "Би өвдсөн тул гэртээ үлдсэн.",
      options: ["I was ill, so I stayed home.","We stopped because of the fog.","We finished despite the delay.","It froze. As a result, the pipes burst."], answer: "I was ill, so I stayed home.",
      explanation: "Өвдсөний үр дүнд гэртээ үлдсэн тул хоёр хэсгийг so холбоно.",
    },
    {
      id: "b1-19-2", ruleId: 19, kind: "translate",
      question: "Бид манангаас болж зогссон.",
      options: ["I was ill, so I stayed home.","We stopped because of the fog.","We finished despite the delay.","It froze. As a result, the pipes burst."], answer: "We stopped because of the fog.",
      explanation: "The fog нь нэр үгийн бүлэг тул because of хэрэглэнэ.",
    },
    {
      id: "b1-19-3", ruleId: 19, kind: "translate",
      question: "Саатсан ч бид дуусгасан.",
      options: ["I was ill, so I stayed home.","We stopped because of the fog.","We finished despite the delay.","It froze. As a result, the pipes burst."], answer: "We finished despite the delay.",
      explanation: "Саатсан ч дуусгасныг despite the delay гэж хэлнэ.",
    },
    {
      id: "b1-19-4", ruleId: 19, kind: "translate",
      question: "Хүйтний эрч чангарч, улмаар усны хоолойнууд хөлдөж хагарсан.",
      options: ["I was ill, so I stayed home.","We stopped because of the fog.","We finished despite the delay.","It froze. As a result, the pipes burst."], answer: "It froze. As a result, the pipes burst.",
      explanation: "As a result нь өмнөх явдлаас үүдсэн үр дагаврыг дараагийн өгүүлбэрт танилцуулна.",
    },
    {
      id: "b1-19-5", ruleId: 19, kind: "fill",
      question: "I stayed home ___ I was tired. (шалтгаан)",
      options: ["because","because of","so","despite"], answer: "because",
      explanation: "I was tired нь бүтэн өгүүлбэр. Шалтгааныг because-ээр холбоно.",
    },
    {
      id: "b1-19-6", ruleId: 19, kind: "fill",
      question: "We won ___ the rain. (бороотой ч)",
      options: ["because","because of","so","despite"], answer: "despite",
      explanation: "Бороотой байсан ч хожсон гэвэл despite the rain гэнэ.",
    },
    {
      id: "b1-19-7", ruleId: 19, kind: "fill",
      question: "It snowed, ___ we turned back. (үр дагавар)",
      options: ["because","because of","so","despite"], answer: "so",
      explanation: "Цас орсны улмаас буцсан тул үр дүнгийн өмнө so орно.",
    },
    {
      id: "b1-19-8", ruleId: 19, kind: "fill",
      question: "We were late ___ traffic. (замын түгжрэлээс болж)",
      options: ["because","because of","so","despite"], answer: "because of",
      explanation: "Traffic нь нэр үг учраас because of орно.",
    },
    {
      id: "b1-19-9", ruleId: 19, kind: "fill",
      question: "We left ___ it was dark. (харанхуй болсон учраас)",
      options: ["because","because of","so","despite"], answer: "because",
      explanation: "It was dark нь эзэн, үйл үгтэй тул because хэрэглэнэ.",
    },
    {
      id: "b1-19-10", ruleId: 19, kind: "fill",
      question: "She worked ___ feeling ill. (өвдсөн ч)",
      options: ["because","because of","so","despite"], answer: "despite",
      explanation: "Бие нь өвдөж байсан ч ажилласан гэвэл despite feeling ill гэнэ.",
    },
  ],
};
