// frontend/src/lib/esh/types.ts
// ЭЕШ (Элсэлтийн ерөнхий шалгалт)-ын хувилбаруудыг тайлбартай сургалтын материал болгон харуулах өгөгдлийн бүтэц.

export type EshOption = { key: string; text: string };

/** Доогуур зурсан хэсгийг олох даалгаварт — `mark` нь A–E үсэг */
export type EshSegment = string | { text: string; mark: string };

export type EshQuestion = {
  /** Хуудсан дээрх давтагдахгүй id (anchor, хариулт хадгалахад) */
  id: string;
  /** Харагдах дугаар: «1», «45», «a» */
  label: string;
  /** Асуулт — `___` нь хоосон зай, мөр бүр шинэ мөр (харилцан яриа) */
  prompt?: string;
  /** Доогуур зурсан хэсэгтэй өгүүлбэр (алдаа олох даалгавар) */
  segments?: EshSegment[];
  /**
   * Хослолын даалгавар — нэг хоосон зайг хэд хэдэн үгтэй шугамаар холбож зурна.
   * `blank: 'left'` — «A ___ ⟨ of medicine / of flu…»; `blank: 'right'` — «to take a / to get the… ⟩ ___»
   */
  collocation?: { blank: 'left' | 'right'; lead?: string; items: string[] };
  options: EshOption[];
  answer: string;
  /** Ямар мэдлэг шалгаж байгаа вэ — «Much / many» */
  topic?: string;
  /** Өгүүлбэрийн монгол орчуулга */
  translation?: string;
  /** Яагаад энэ хариулт зөв вэ */
  why: string;
  /** Бусад хувилбар яагаад буруу вэ */
  others?: string;
  /** Санаж авах дүрэм, загвар */
  tip?: string;
  /** Анхааруулга — хэвлэлийн алдаа, маргаантай хувилбар */
  caution?: string;
};

/** Уншлагын эх — бүтэн эхийг хуулахгүй, монгол хураангуй + хариултад хэрэгтэй богино ишлэл */
export type EshPassage = {
  title?: string;
  /** Эх хаана байгааг заах тэмдэглэл (шалгалтын хуудасны нүүр) */
  sourceNote?: string;
  /** Догол мөр бүрийн монгол хураангуй */
  summaryMn: string[];
};

export type EshVocab = { en: string; mn: string };

export type EshTask = {
  id: string;
  /** Шалгалтын хуудсан дээрх даалгаврын нэр (англиар) */
  title: string;
  /** Даалгаврын монгол тайлбар */
  titleMn: string;
  /** «6×1 = 6 оноо» */
  points: string;
  passage?: EshPassage;
  /** Нөхөх үгсийн сан (A–E) */
  wordBank?: EshOption[];
  /** Түлхүүр үгс */
  vocab?: EshVocab[];
  /** Нэмэлт тэмдэглэл — илүү үлдэх сонголт гэх мэт */
  note?: string;
  questions: EshQuestion[];
};

export type EshSection = {
  id: string;
  part: 1 | 2;
  /** «Section 1 · Grammar» */
  label: string;
  /** «Дүрэм» */
  labelMn: string;
  tasks: EshTask[];
};

export type EshExam = {
  slug: string;
  sourceUrl?: string;
  year: number;
  variant: string;
  subject: string;
  title: string;
  summary: string;
  /** Нэгдүгээр / хоёрдугаар хэсгийн бүтэц */
  parts: { part: 1 | 2; title: string; note: string }[];
  sections: EshSection[];
};
