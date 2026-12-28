// Rules for the two "Play" quizzes. Pure functions: no AI, no network, just for fun.
// The words live in the dictionaries (dict.play); only ids and scores live here.

/** "How ant am I?" checklist. Weights add up to 100, so the sum is the ant percentage. */
export const ANT_CHECKS = [
  { id: "checkPrices", weight: 8 },
  { id: "hotTip", weight: 10 },
  { id: "noIdea", weight: 12 },
  { id: "chase", weight: 10 },
  { id: "panicSell", weight: 8 },
  { id: "averageDown", weight: 8 },
  { id: "forcedLongTerm", weight: 8 },
  { id: "allIn", weight: 8 },
  { id: "noPe", weight: 10 },
  { id: "hideLoss", weight: 6 },
  { id: "blameWhales", weight: 6 },
  { id: "sellWinners", weight: 6 },
] as const;

export type AntCheckId = (typeof ANT_CHECKS)[number]["id"];

/** Highest percentage that still counts as each level, from least to most ant. */
const ANT_LEVELS = [
  { id: "whale", max: 15 },
  { id: "queen", max: 35 },
  { id: "worker", max: 60 },
  { id: "baby", max: 85 },
  { id: "pure", max: 100 },
] as const;

export type AntLevel = (typeof ANT_LEVELS)[number]["id"];

export function antPercent(checked: readonly AntCheckId[]): number {
  return ANT_CHECKS.reduce((sum, c) => sum + (checked.includes(c.id) ? c.weight : 0), 0);
}

export function antLevel(percent: number): AntLevel {
  return (ANT_LEVELS.find((l) => percent <= l.max) ?? ANT_LEVELS[ANT_LEVELS.length - 1]).id;
}

/** The checked habits that say the most, heaviest first. */
export function topHabits(checked: readonly AntCheckId[], n = 3): AntCheckId[] {
  return ANT_CHECKS.filter((c) => checked.includes(c.id))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, n)
    .map((c) => c.id);
}

/** Investor type test: four either/or traits. A type code is one letter from each, in this order. */
export const TYPE_AXES = [
  ["F", "S"], // Facts / Story
  ["L", "Q"], // Long / Quick
  ["B", "C"], // Bold / Careful
  ["I", "T"], // Independent / Together
] as const;

export type TraitLetter = (typeof TYPE_AXES)[number][number];
export type InvestorType = `${"F" | "S"}${"L" | "Q"}${"B" | "C"}${"I" | "T"}`;

/**
 * Three questions per trait (odd, so there is never a tie). `a` and `b` are the letters
 * each answer votes for; sides are mixed so always tapping the first answer isn't a type.
 */
export const TYPE_QUESTIONS = [
  { id: "lookUp", a: "F", b: "S" },
  { id: "holding", a: "Q", b: "L" },
  { id: "ride", a: "B", b: "C" },
  { id: "decide", a: "I", b: "T" },
  { id: "sentence", a: "S", b: "F" },
  { id: "jump", a: "L", b: "Q" },
  { id: "drop", a: "C", b: "B" },
  { id: "groupChat", a: "T", b: "I" },
  { id: "firstPick", a: "F", b: "S" },
  { id: "howOften", a: "Q", b: "L" },
  { id: "regret", a: "B", b: "C" },
  { id: "mistake", a: "I", b: "T" },
] as const satisfies readonly { id: string; a: TraitLetter; b: TraitLetter }[];

export type TypeQuestionId = (typeof TYPE_QUESTIONS)[number]["id"];
export type Answer = "a" | "b";

export interface TypeResult {
  code: InvestorType;
  /** For each trait: the winning letter and how many of its 3 questions it won (2 or 3). */
  traits: { letter: TraitLetter; votes: number }[];
}

/** `answers` holds one answer per question, in TYPE_QUESTIONS order. */
export function investorType(answers: readonly Answer[]): TypeResult {
  const picked = TYPE_QUESTIONS.map((q, i) => q[answers[i]]);
  const traits = TYPE_AXES.map(([left, right]) => {
    const l = picked.filter((p) => p === left).length;
    const r = picked.filter((p) => p === right).length;
    return l > r ? { letter: left, votes: l } : { letter: right, votes: r };
  });
  return { code: traits.map((t) => t.letter).join("") as InvestorType, traits };
}

/** The type that differs on all four traits. */
export function oppositeType(code: InvestorType): InvestorType {
  return TYPE_AXES.map(([left, right], i) => (code[i] === left ? right : left)).join("") as InvestorType;
}

export const INVESTOR_TYPES: InvestorType[] = TYPE_AXES.reduce<string[]>(
  (codes, axis) => codes.flatMap((c) => axis.map((letter) => c + letter)),
  [""],
) as InvestorType[];

export const isInvestorType = (raw: unknown): raw is InvestorType => (INVESTOR_TYPES as unknown[]).includes(raw);

/** The link that lets a friend compare their type with this one. */
export function matchPath(locale: string, code: InvestorType, ant: number | null): string {
  return `/${locale}/play/match/${code}${ant === null ? "" : `?ant=${ant}`}`;
}
