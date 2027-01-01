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

/** Shared visual + audio drip schedule. Offsets are seconds from the melt start. */
export const INTRO_DRIPS = [
  { left: '13%', width: 18, height: 18, delay: 0.02, duration: 0.86 },
  { left: '35%', width: 12, height: 14, delay: 0.12, duration: 0.8 },
  { left: '57%', width: 22, height: 20, delay: 0, duration: 0.9 },
  { left: '78%', width: 13, height: 15, delay: 0.08, duration: 0.78 },
  { left: '47%', width: 9, height: 12, delay: 0.18, duration: 0.76 },
  { left: '88%', width: 11, height: 16, delay: 0.14, duration: 0.82 },
] as const
