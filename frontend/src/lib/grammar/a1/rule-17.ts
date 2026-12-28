import type { GrammarRule } from '../types';

const answerNote17 = "«Батын» гэдэг -ын нөхцөлийн оронд Bat’s гэж бичнэ. Нэг хүүхдийнх бол child’s, олон хүүхдийнх бол children’s. Олон тооны -s аль хэдийн байвал зөвхөн апостроф нэмж students’ гэж бичнэ.";

export const rule17: GrammarRule = {
  id: 17,
  title: "Possessive ’s",
  titleMn: "Юу хэнийх болохыг хэлэх",
  hook: "Нэрийн ард ’s эсвэл ’ нэмж эзэмшлийг заана.",
  summary: answerNote17,
  selfCheck: {
    prompt: "Батын утас хаана байна вэ?",
    answer: "Where is Bat’s phone?"
  },
  structure: "Possessive ’s",
  structureParts: [
    {
      text: "Possessive ’s",
      part: "plain"
    }
  ],
  examples: [
    {
      en: "This is Sara’s hat.",
      mn: "Энэ Сараагийн малгай."
    },
    {
      en: "That is my father’s car.",
      mn: "Тэр аавын минь машин."
    },
    {
      en: "These are the children’s toys.",
      mn: "Эд бол хүүхдүүдийн тоглоом."
    },
    {
      en: "Where is Bat’s phone?",
      mn: "Батын утас хаана байна вэ?"
    }
  ],
  useCases: [],
  forms: [],
  notes: [],
  commonMistakes: [
    {
      wrong: "This is Bat bag.",
      correct: "This is Bat’s bag.",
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
      id: "a1-17-1", ruleId: 17, kind: "translate",
      question: "Энэ Сараагийн малгай.",
      options: ["This is Sara’s hat.","That is my father’s car.","These are the children’s toys.","Where is Bat’s phone?"], answer: "This is Sara’s hat.",
      explanation: "Сараагийн гэдгийг Sara’s гэж бичнэ.",
    },
    {
      id: "a1-17-2", ruleId: 17, kind: "translate",
      question: "Тэр аавын минь машин.",
      options: ["This is Sara’s hat.","That is my father’s car.","These are the children’s toys.","Where is Bat’s phone?"], answer: "That is my father’s car.",
      explanation: "Нэг хүний эзэмшлийг father’s гэж тэмдэглэнэ.",
    },
    {
      id: "a1-17-3", ruleId: 17, kind: "translate",
      question: "Эд бол хүүхдүүдийн тоглоом.",
      options: ["This is Sara’s hat.","That is my father’s car.","These are the children’s toys.","Where is Bat’s phone?"], answer: "These are the children’s toys.",
      explanation: "Children нь -s-ээр төгсөөгүй олон тоо тул children’s гэж бичнэ.",
    },
    {
      id: "a1-17-4", ruleId: 17, kind: "translate",
      question: "Батын утас хаана байна вэ?",
      options: ["This is Sara’s hat.","That is my father’s car.","These are the children’s toys.","Where is Bat’s phone?"], answer: "Where is Bat’s phone?",
      explanation: "Батын утас гэвэл Bat’s phone гэнэ.",
    },
    {
      id: "a1-17-5", ruleId: 17, kind: "fill",
      question: "This is the ___ coat. (нэг хүүгийн)",
      options: ["boy’s","boys’","boys","boy"], answer: "boy’s",
      explanation: "Нэг хүүгийнх тул boy дээр ’s нэмнэ.",
    },
    {
      id: "a1-17-6", ruleId: 17, kind: "fill",
      question: "These are the ___ bikes. (олон хүүгийн)",
      options: ["boy’s","boys’","boys","boy"], answer: "boys’",
      explanation: "Boys нь олон тооны -s-тэй тул ард нь зөвхөн ’ нэмнэ.",
    },
    {
      id: "a1-17-7", ruleId: 17, kind: "fill",
      question: "The two ___ are here. (хөвгүүд)",
      options: ["boy’s","boys’","boys","boy"], answer: "boys",
      explanation: "Two гэдгийн дараа boys гэж олон тоогоор бичнэ. Эзэмшил заагаагүй.",
    },
    {
      id: "a1-17-8", ruleId: 17, kind: "fill",
      question: "The ___ room is big. (хүүхдүүдийн)",
      options: ["children’s","child’s","childs’","children"], answer: "children’s",
      explanation: "Children олон тоотой боловч -s-ээр төгсөөгүй тул ’s залгана.",
    },
    {
      id: "a1-17-9", ruleId: 17, kind: "fill",
      question: "The ___ name is Tom. (нэг хүүхдийн)",
      options: ["children’s","child’s","childs’","children"], answer: "child’s",
      explanation: "Нэг хүүхдийн нэрийг the child’s name гэж хэлнэ.",
    },
    {
      id: "a1-17-10", ruleId: 17, kind: "fill",
      question: "Two ___ live here.",
      options: ["children’s","child’s","childs’","children"], answer: "children",
      explanation: "Хоёр хүүхэд гэвэл two children. Эзэмшлийн тэмдэг орохгүй.",
    },
  ],
};
