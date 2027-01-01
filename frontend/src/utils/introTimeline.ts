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
  quoteAt: 2.6,
  /** The scene melts and drips downward to reveal the app underneath. */
  fadeOutAt: 4.0,
  fadeOutDuration: 1.05,
  doneMs: 5150,
} as const
