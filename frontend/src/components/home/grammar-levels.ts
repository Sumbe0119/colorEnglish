// Нүүр хуудсанд харуулах CEFR түвшний зам — дүрмийн тоо, сэдвийг бодит агуулгаас тооцно (server-д л ажиллана).
import { A1_RULES } from "@/lib/grammar/a1";
import { A2_RULES } from "@/lib/grammar/a2";
import { B1_RULES } from "@/lib/grammar/b1";
import { B2_RULES } from "@/lib/grammar/b2";
import { C1_RULES } from "@/lib/grammar/c1";
import { LEVEL_LABELS } from "@/lib/onboarding-labels";
import type { GrammarRule } from "@/lib/grammar/types";

export type HomeLevel = {
  code: "A1" | "A2" | "B1" | "B2" | "C1";
  name: string;
  canDo: string;
  href: string;
  ruleCount: number;
  topics: string[];
};

function level(code: HomeLevel["code"], href: string, rules: GrammarRule[], fallback: { name: string; canDo: string }): HomeLevel {
  const label = LEVEL_LABELS[code];
  return {
    code,
    // "B1 — Дунд шат" → "Дунд шат"
    name: label ? label.label.split("—")[1]?.trim() ?? fallback.name : fallback.name,
    canDo: label?.desc ?? fallback.canDo,
    href,
    ruleCount: rules.length,
    topics: rules.slice(0, 2).map((r) => r.title),
  };
}

export const HOME_LEVELS: HomeLevel[] = [
  level("A1", "/rule", A1_RULES, { name: "Анхан шат", canDo: "" }),
  level("A2", "/rule/a2", A2_RULES, { name: "Дунд анхан", canDo: "" }),
  level("B1", "/rule/b1", B1_RULES, { name: "Дунд шат", canDo: "" }),
  level("B2", "/rule/b2", B2_RULES, { name: "Ахисан дунд", canDo: "" }),
  level("C1", "/rule/c1", C1_RULES, { name: "Ахисан шат", canDo: "Нарийн бүтэц, уран илэрхийллийг ойлгож, өөрөө хэрэглэж чаддаг" }),
];

export const TOTAL_GRAMMAR_RULES = HOME_LEVELS.reduce((sum, l) => sum + l.ruleCount, 0);

/** /type-rush, /draw-guess, /sentence-builder, /tug-of-war, /listening */
export const GAME_COUNT = 5;
