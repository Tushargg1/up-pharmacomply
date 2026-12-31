import type { CSSProperties, HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface RetroGridProps extends HTMLAttributes<HTMLDivElement> {
  className?: string
  angle?: number
  cellSize?: number
  opacity?: number
  lineColor?: string
}

/**
 * Adapted from Magic UI "Retro Grid" (https://magicui.design/docs/components/retro-grid)
 * sourced via the @magicuidesign MCP server.
 */
export function RetroGrid({
  className,
  angle = 65,
  cellSize = 56,
  opacity = 0.28,
  lineColor = 'rgba(94, 234, 212, 0.38)',
  style,
  ...props
}: RetroGridProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden [perspective:220px]',
        className
      )}
      style={{ opacity, ...style } as CSSProperties}
      {...props}
    >
      <div
        className="absolute inset-0"
        style={{ transform: `rotateX(${angle}deg)` }}
      >
        <div
          data-retro-grid-scroll="true"
          className="animate-retro-grid-scroll absolute inset-[0%_0px] ml-[-50%] h-[300vh] w-[200%] origin-[100%_0_0]"
          style={{
            backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 0), linear-gradient(to bottom, ${lineColor} 1px, transparent 0)`,
            backgroundRepeat: 'repeat',
            backgroundSize: `${cellSize}px ${cellSize}px`,
          }}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#041f24] via-transparent to-[#041f24]/80" />
    </div>
  )
}
