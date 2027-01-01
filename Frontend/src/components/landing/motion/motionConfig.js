/**
 * Shared motion tokens and timing constants for the public Landing page only.
 * Kept brisk (250-450ms) so content appears promptly during fast scrolling.
 */

export const MOTION_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

export const HERO_DELAYS = {
  eyebrow: 0,
  headline: 40,
  description: 90,
  actions: 140,
  preview: 190,
}

export const REVEAL_DEFAULTS = {
  threshold: 0.05,
  rootMargin: '0px 0px -10px 0px',
  durationMs: 320,
}
