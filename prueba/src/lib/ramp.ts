/**
 * The single diverging ramp used for every over/under reading on the site
 * (xG deltas, z-scores, percentiles around the median).
 * `step` is how much counts as one notch of "over" or "under".
 */
export function rampVar(delta: number, step: number): string {
  const notches = Math.abs(delta) / step
  if (notches < 0.5) return 'var(--even)'
  const level = notches < 1.5 ? 1 : notches < 3 ? 2 : 3
  return `var(--${delta > 0 ? 'over' : 'under'}-${level})`
}
