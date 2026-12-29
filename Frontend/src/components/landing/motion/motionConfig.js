/**
 * Shared motion tokens and timing constants for the public Landing page only.
 * Mirrors the restrained ease-out curve inspired by Linear, Stripe, and Attio.
 */

export const MOTION_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

export const HERO_DELAYS = {
  eyebrow: 0,
  headline: 70,
  description: 140,
  actions: 200,
  preview: 260,
}

export const REVEAL_DEFAULTS = {
  threshold: 0.12,
  rootMargin: '0px 0px -40px 0px',
  durationMs: 520,
}
