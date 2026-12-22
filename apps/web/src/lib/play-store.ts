"use client";

// Last quiz answers, saved on this device so the result is still there next visit.
// null = not taken yet. Only answers are stored; results are worked out by play.ts.
import { createLocalStore } from "./local-store";
import { ANT_CHECKS, TYPE_QUESTIONS, type Answer, type AntCheckId } from "./play";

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
