import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react'
import { useInView, useMotionValue, useSpring } from 'motion/react'
import { cn } from '@/lib/utils'

interface NumberTickerProps extends ComponentPropsWithoutRef<'span'> {
  value: number
  startValue?: number
  direction?: 'up' | 'down'
  delay?: number
  decimalPlaces?: number
  suffix?: string
}

function formatNumber(value: number, decimalPlaces: number) {
  return Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Number(value.toFixed(decimalPlaces)))
}

/**
 * Sourced from Magic UI "Number Ticker" via @magicuidesign MCP.
 */
export function NumberTicker({
  value,
  startValue = 0,
  direction = 'up',
  delay = 0,
  className,
  decimalPlaces = 0,
  suffix = '',
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const initialValue = direction === 'down' ? value : startValue
  const motionValue = useMotionValue(initialValue)
  const springValue = useSpring(motionValue, {
    damping: 60,
    stiffness: 110,
  })
  const isInView = useInView(ref, { once: true, margin: '0px' })

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    if (isInView) {
      timer = setTimeout(() => {
        motionValue.set(direction === 'down' ? startValue : value)
      }, delay * 1000)
    }
    return () => {
      if (timer !== null) clearTimeout(timer)
    }
  }, [motionValue, isInView, delay, value, direction, startValue])

  useEffect(
    () =>
      springValue.on('change', (latest) => {
        if (ref.current) {
          ref.current.textContent = `${formatNumber(latest, decimalPlaces)}${suffix}`
        }
      }),
    [springValue, decimalPlaces, suffix]
  )

  return (
    <span
      ref={ref}
      className={cn('inline-block tracking-tight tabular-nums', className)}
      {...props}
    >
      {formatNumber(initialValue, decimalPlaces)}
      {suffix}
    </span>
  )
}
