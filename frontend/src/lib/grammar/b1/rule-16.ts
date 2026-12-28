import type { GrammarRule } from '../types';

const answerNote16 = "«Хэлэх ёстой байсан» гэвэл тухайн үед хэлээгүйдээ одоо харамсаж байж болно. Should have-ийн дараа үйл үгийн гурав дахь хэлбэр орно. Харин хийсэн зүйлээ буруу байжээ гэвэл shouldn’t have хэрэглэнэ.";

export const b1Rule16: GrammarRule = {
  id: 16,
  title: "Should have, shouldn’t have",
  titleMn: "Өнгөрсөн үйлдлээ дүгнэх",
  hook: "Өмнө нь юу хийх ёстой байснаа дүгнэнэ.",
  summary: answerNote16,
  selfCheck: {
    prompt: "Тэр худал хэлэх хэрэггүй байж.",
    answer: "He shouldn’t have lied."
  },
  structure: "Should have, shouldn’t have",
  structureParts: [
    {
      text: "Should have, shouldn’t have",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "I should have called you.",
      mn: "Би чам руу залгах ёстой байж."
    },
    {
      en: "We shouldn’t have rushed.",
      mn: "Бид яарах хэрэггүй байж."
    },
    {
      en: "You should have asked.",
      mn: "Чи асуух ёстой байж."
    },
    {
      en: "He shouldn’t have lied.",
      mn: "Тэр худал хэлэх хэрэггүй байж."
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "I should have went.",
      correct: "I should have gone.",
      explanation: answerNote16
    }
  ],
  mongolianContrast: {
    title: "",
    points: []
  },
  dialogue: [],
  tip: answerNote16,
  quiz: [
    {
      id: "b1-16-1", ruleId: 16, kind: "translate",
      question: "Би чам руу залгах ёстой байж.",
      options: ["I should have called you.","We shouldn’t have rushed.","You should have asked.","He shouldn’t have lied."], answer: "I should have called you.",
      explanation: "Тухайн үед залгаагүйдээ харамсахдаа should have called гэнэ.",
    },
    {
      id: "b1-16-2", ruleId: 16, kind: "translate",
      question: "Бид яарах хэрэггүй байж.",
      options: ["I should have called you.","We shouldn’t have rushed.","You should have asked.","He shouldn’t have lied."], answer: "We shouldn’t have rushed.",
      explanation: "Яарснаа буруу гэж үзвэл shouldn’t have rushed гэнэ.",
    },
    {
      id: "b1-16-3", ruleId: 16, kind: "translate",
      question: "Чи асуух ёстой байж.",
      options: ["I should have called you.","We shouldn’t have rushed.","You should have asked.","He shouldn’t have lied."], answer: "You should have asked.",
      explanation: "Тэр үед асуух нь зөв байсныг should have asked гэж хэлнэ.",
    },
    {
      id: "b1-16-4", ruleId: 16, kind: "translate",
      question: "Тэр худал хэлэх хэрэггүй байж.",
      options: ["I should have called you.","We shouldn’t have rushed.","You should have asked.","He shouldn’t have lied."], answer: "He shouldn’t have lied.",
      explanation: "Худал хэлсэн нь буруу байсныг shouldn’t have lied гэж хэлнэ.",
    },
    {
      id: "b1-16-5", ruleId: 16, kind: "fill",
      question: "We should have ___ earlier.",
      options: ["gone","went","go","going"], answer: "gone",
      explanation: "Should have-ийн дараа go-ийн гурав дахь хэлбэр gone орно.",
    },
    {
      id: "b1-16-6", ruleId: 16, kind: "fill",
      question: "Should I have ___ alone?",
      options: ["gone","went","go","going"], answer: "gone",
      explanation: "Асуултад ч have-ийн ард gone орно.",
    },
    {
      id: "b1-16-7", ruleId: 16, kind: "fill",
      question: "You shouldn’t have ___ there.",
      options: ["gone","went","go","going"], answer: "gone",
      explanation: "Shouldn’t have-ийн дараа gone хэрэглэнэ.",
    },
    {
      id: "b1-16-8", ruleId: 16, kind: "fill",
      question: "I ___ saved more money. (илүү их мөнгө хуримтлуулах ёстой байж)",
      options: ["should have","shouldn’t have","should","shouldn’t"], answer: "should have",
      explanation: "Илүү мөнгө хадгалах ёстой байсан ч хадгалаагүй тул should have saved гэнэ.",
    },
    {
      id: "b1-16-9", ruleId: 16, kind: "fill",
      question: "We ___ spent so much. (ингэж үрэх хэрэггүй байж)",
      options: ["should have","shouldn’t have","should","shouldn’t"], answer: "shouldn’t have",
      explanation: "Зарцуулах хэрэггүй байсныг shouldn’t have spent гэнэ.",
    },
    {
      id: "b1-16-10", ruleId: 16, kind: "fill",
      question: "You ___ rest now. (одоо амарвал дээр)",
      options: ["should have","shouldn’t have","should","shouldn’t"], answer: "should",
      explanation: "Яг одоо амрахыг зөвлөж байгаа тул should rest гэнэ.",
    },
  ],
};
