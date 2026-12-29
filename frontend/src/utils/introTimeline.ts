/**
 * Shared timeline for the botanical intro animation and its Web Audio score.
 * All values are seconds unless noted otherwise.
 */
export const INTRO_TIMELINE = {
  trunkStart: 0.05,
  trunkDuration: 0.9,
  branchStart: 0.75,
  branchDuration: 1.35,
  letterDuration: 0.45,
  strokeStagger: 0.09,
  quoteAt: 2.8,
  dropAt: 4.6,
  dropDuration: 1.05,
  doneMs: 5750,
} as const
