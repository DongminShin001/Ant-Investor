"use client";

// Last quiz answers, saved on this device so the result is still there next visit.
// null = not taken yet. Only answers are stored; results are worked out by play.ts.
import { createLocalStore } from "./local-store";
import { ANT_CHECKS, isInvestorType, TYPE_QUESTIONS, type Answer, type AntCheckId, type InvestorType } from "./play";

const antStore = createLocalStore<AntCheckId[] | null>("ant-play-ant", null, (raw) =>
  Array.isArray(raw) ? ANT_CHECKS.map((c) => c.id).filter((id) => raw.includes(id)) : null,
);

const typeStore = createLocalStore<Answer[] | null>("ant-play-type", null, (raw) =>
  Array.isArray(raw) && raw.length === TYPE_QUESTIONS.length && raw.every((a) => a === "a" || a === "b") ? raw : null,
);

export const useAntAnswers = antStore.use;
export const saveAntAnswers = antStore.set;
export const useTypeAnswers = typeStore.use;
export const saveTypeAnswers = typeStore.set;

/** The friend whose match link was opened, kept while the visitor takes the type quiz. */
export interface Friend {
  code: InvestorType;
  /** Ant percentage, when the friend took that quiz too. */
  ant: number | null;
}

const friendStore = createLocalStore<Friend | null>("ant-play-friend", null, (raw) => {
  const f = raw as Partial<Friend> | null;
  return f && isInvestorType(f.code) ? { code: f.code, ant: parseAnt(f.ant) } : null;
});

export const useFriend = friendStore.use;
export const saveFriend = friendStore.set;

/** A whole percentage from storage or from someone's link, or null. */
export function parseAnt(raw: unknown): number | null {
  const n = typeof raw === "string" && raw !== "" ? Number(raw) : raw;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100 ? n : null;
}

/** "Today's why?" tries, by question number. The id guards against a changed question list. */
export type WhyPicks = Record<string, { id: string; picks: number[] }>;

const whyStore = createLocalStore<WhyPicks>("ant-play-why", {}, (raw) =>
  raw && typeof raw === "object" && !Array.isArray(raw)
    ? Object.fromEntries(
        Object.entries(raw as WhyPicks).filter(([, v]) => typeof v?.id === "string" && Array.isArray(v.picks) && v.picks.every(Number.isInteger)),
      )
    : null,
);

export const useWhyPicks = whyStore.use;
export const saveWhyPicks = (n: number, id: string, picks: number[]) => whyStore.set({ ...whyStore.get(), [n]: { id, picks } });
