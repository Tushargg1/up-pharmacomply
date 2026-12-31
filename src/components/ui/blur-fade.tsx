import { useRef, type ReactNode } from 'react'
import { motion, useInView } from 'motion/react'

interface BlurFadeProps {
  children: ReactNode
  className?: string
  duration?: number
  delay?: number
  offset?: number
  blur?: string
}

/**
 * Official Magic UI "Blur Fade" sourced via @magicuidesign MCP.
 */
export function BlurFade({
  children,
  className,
  duration = 0.45,
  delay = 0,
  offset = 10,
  blur = '6px',
}: BlurFadeProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-40px' })

  return (
    <motion.div
      ref={ref}
      initial={{ y: offset, opacity: 0, filter: `blur(${blur})` }}
      animate={isInView ? { y: 0, opacity: 1, filter: 'blur(0px)' } : undefined}
      transition={{ delay: 0.04 + delay, duration, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
