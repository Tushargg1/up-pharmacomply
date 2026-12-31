import type { ComponentPropsWithoutRef, CSSProperties, FC } from 'react'
import { cn } from '@/lib/utils'

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<'span'> {
  shimmerWidth?: number
}

/**
 * Official Magic UI "Animated Shiny Text" sourced via @magicuidesign MCP.
 */
export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth = 110,
  style,
  ...props
}) => {
  return (
    <span
      style={
        {
          '--shiny-width': `${shimmerWidth}px`,
          ...style,
        } as CSSProperties
      }
      className={cn(
        'animate-shiny-text inline-block bg-[length:var(--shiny-width)_100%] bg-clip-text bg-[position:0_0] bg-no-repeat text-teal-100/90 motion-reduce:animate-none motion-reduce:bg-none',
        'bg-gradient-to-r from-teal-100/80 via-white via-50% to-teal-100/80',
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
