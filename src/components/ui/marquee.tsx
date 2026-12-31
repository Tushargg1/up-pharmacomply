import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface MarqueeProps extends ComponentPropsWithoutRef<'div'> {
  className?: string
  reverse?: boolean
  pauseOnHover?: boolean
  children: ReactNode
  repeat?: number
}

/**
 * Official Magic UI "Marquee" sourced via @magicuidesign MCP.
 */
export function Marquee({
  className,
  reverse = false,
  pauseOnHover = true,
  children,
  repeat = 3,
  ...props
}: MarqueeProps) {
  const repeatCount = Math.max(0, Math.floor(repeat))
  return (
    <div
      {...props}
      className={cn(
        'group flex gap-[var(--gap)] overflow-hidden p-2 [--duration:36s] [--gap:1rem]',
        className
      )}
    >
      {Array.from({ length: repeatCount }, (_, i) => (
        <div
          key={i}
          aria-hidden={i > 0 || undefined}
          className={cn(
            'animate-marquee flex shrink-0 justify-around gap-[var(--gap)] motion-reduce:animate-none',
            pauseOnHover && 'group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]',
            reverse && '[animation-direction:reverse]'
          )}
        >
          {children}
        </div>
      ))}
    </div>
  )
}
