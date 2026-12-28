/**
 * Shared timeline for the botanical intro animation and its Web Audio score.
 * All values are seconds unless noted otherwise.
 */
export const INTRO_TIMELINE = {
  stemStart: 0.08,
  runnerDuration: 1.12,
  stemDuration: 0.48,
  stemLeadIn: 0.14,
  stemSpread: 0.52,
  stemStrokeStagger: 0.018,
  twigStart: 1.2,
  twigDuration: 0.28,
  twigSpread: 0.52,
  leafStart: 2.0,
  leafDuration: 0.42,
  leafSpread: 0.62,
  quoteAt: 3.05,
  dropAt: 4.25,
  dropDuration: 0.82,
  doneMs: 5120,
} as const
