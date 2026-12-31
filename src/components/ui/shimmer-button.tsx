import React, { type ComponentPropsWithoutRef, type CSSProperties } from 'react'
import { cn } from '@/lib/utils'

export interface ShimmerButtonProps extends ComponentPropsWithoutRef<'button'> {
  shimmerColor?: string
  shimmerSize?: string
  borderRadius?: string
  shimmerDuration?: string
  background?: string
  className?: string
  children?: React.ReactNode
}

/**
 * Sourced from Magic UI "Shimmer Button" via @magicuidesign MCP.
 */
export const ShimmerButton = React.forwardRef<HTMLButtonElement, ShimmerButtonProps>(
  (
    {
      shimmerColor = '#99f6e4',
      shimmerSize = '0.07em',
      shimmerDuration = '3.2s',
      borderRadius = '12px',
      background = 'rgba(13, 148, 136, 1)',
      className,
      children,
      style,
      ...props
    },
    ref
  ) => {
    return (
      <button
        style={
          {
            '--spread': '90deg',
            '--shimmer-color': shimmerColor,
            '--radius': borderRadius,
            '--speed': shimmerDuration,
            '--cut': shimmerSize,
            '--bg': background,
            ...style,
          } as CSSProperties
        }
        className={cn(
          'group relative z-0 inline-flex cursor-pointer items-center justify-center gap-2 overflow-hidden [border-radius:var(--radius)] border border-white/20 px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white [background:var(--bg)] shadow-lg shadow-teal-950/20',
          'transform-gpu transition-transform duration-200 ease-in-out active:translate-y-px',
          className
        )}
        ref={ref}
        {...props}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-30 overflow-visible blur-[2px] motion-reduce:hidden [container-type:size]"
        >
          <div className="animate-shimmer-slide absolute inset-0 aspect-square h-[100cqh] rounded-none">
            <div className="animate-spin-around absolute -inset-full w-auto rotate-0 [background:conic-gradient(from_calc(270deg-(var(--spread)*0.5)),transparent_0,var(--shimmer-color)_var(--spread),transparent_var(--spread))]" />
          </div>
        </div>
        {children}
        <div
          aria-hidden="true"
          className="absolute inset-0 size-full rounded-[inherit] shadow-[inset_0_-6px_10px_#ffffff1f] transition-all duration-300 group-hover:shadow-[inset_0_-4px_10px_#ffffff3f]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-[var(--cut)] -z-20 [border-radius:var(--radius)] [background:var(--bg)]"
        />
      </button>
    )
  }
)

ShimmerButton.displayName = 'ShimmerButton'
