export const MOOD_STEPS = 5;

/** Which of the five steps a 0-100 score falls in (0 = very nervous). */
export function moodStep(score: number): number {
  return Math.min(MOOD_STEPS - 1, Math.floor((score / 100) * MOOD_STEPS));
}
