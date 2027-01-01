import { motion } from 'motion/react'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/**
 * Adapted React Bits Blur Text component (JS + Tailwind + motion/react).
 * Runs once on initial mount, stays crisp and fast, and bypasses blur/motion
 * entirely when prefers-reduced-motion is enabled.
 */
function BlurText({
  text,
  delay = 0,
  className = '',
}) {
  const reducedMotion = usePrefersReducedMotion()

  if (reducedMotion) {
    return <span className={className}>{text}</span>
  }

  return (
    <motion.span
      initial={{ opacity: 0.01, y: 10, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{
        duration: 0.38,
        delay: delay / 1000,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`inline-block ${className}`}
    >
      {text}
    </motion.span>
  )
}

export { BlurText }
