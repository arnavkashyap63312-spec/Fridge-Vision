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
  /** The branch snaps and falls first (lands 60% of the way through). */
  dropAt: 4.4,
  branchFall: 1.2,
  /** Then the tree follows (lands at 55%, settles at 77%). */
  treeAt: 5.3,
  treeDuration: 1.4,
  doneMs: 6750,
} as const
