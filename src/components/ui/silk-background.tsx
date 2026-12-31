import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface SilkBackgroundProps {
  /** Base silk tint hex color (inspired by React Bits Silk) */
  color?: string
  /** Wave animation speed multiplier */
  speed?: number
  /** Pattern scale factor */
  scale?: number
  /** Subtle sheen highlight intensity (0-1) */
  sheen?: number
  className?: string
}

/**
 * Animated flowing silk background inspired by React Bits "Silk"
 * (https://www.reactbits.dev/backgrounds/silk).
 * Uses a lightweight Canvas 2D shader-style field so it runs smoothly
 * with zero heavy 3D bundle overhead and respects prefers-reduced-motion.
 */
export function SilkBackground({
  color = '#0d9488',
  speed = 1,
  scale = 1,
  sheen = 0.45,
  className,
}: SilkBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let rafId: number | null = null
    let width = 0
    let height = 0

    const hex = color.replace('#', '')
    const baseR = parseInt(hex.substring(0, 2), 16) || 13
    const baseG = parseInt(hex.substring(2, 4), 16) || 148
    const baseB = parseInt(hex.substring(4, 6), 16) || 136

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (timeMs: number) => {
      const t = (timeMs / 1000) * 0.55 * speed

      // Deep slate-teal base gradient
      const bg = ctx.createLinearGradient(0, 0, width, height)
      bg.addColorStop(0, '#041f24')
      bg.addColorStop(0.5, '#072a30')
      bg.addColorStop(1, '#0b1829')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)

      // Flowing silk ribbons
      const ribbonCount = 7
      for (let i = 0; i < ribbonCount; i++) {
        const phase = i * 0.92 + t * (0.45 + (i % 3) * 0.14)
        const alpha = (0.08 + (i % 2) * 0.05) * (0.65 + sheen)
        const yBase = (height / (ribbonCount + 1)) * (i + 1)

        ctx.beginPath()
        ctx.moveTo(0, height)
        const step = Math.max(24, width / 28)
        for (let x = 0; x <= width + step; x += step) {
          const nx = (x / width) * Math.PI * 2.2 * scale
          const wave =
            Math.sin(nx + phase) * (34 + i * 5) +
            Math.cos(nx * 1.7 - phase * 0.8) * 18 +
            Math.sin(nx * 0.5 + t * 0.6) * 22
          ctx.lineTo(x, yBase + wave)
        }
        ctx.lineTo(width, height)
        ctx.closePath()

        const grad = ctx.createLinearGradient(0, yBase - 60, width, yBase + 90)
        grad.addColorStop(0, `rgba(${baseR}, ${baseG}, ${baseB}, ${alpha * 0.3})`)
        grad.addColorStop(0.5, `rgba(${Math.min(255, baseR + 40)}, ${Math.min(255, baseG + 55)}, ${Math.min(255, baseB + 45)}, ${alpha})`)
        grad.addColorStop(1, `rgba(14, 165, 233, ${alpha * 0.25})`)
        ctx.fillStyle = grad
        ctx.fill()
      }

      // Specular silk sheen highlight
      const cx = width * (0.35 + Math.sin(t * 0.35) * 0.18)
      const cy = height * (0.32 + Math.cos(t * 0.28) * 0.12)
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.55)
      glow.addColorStop(0, `rgba(94, 234, 212, ${0.14 * sheen})`)
      glow.addColorStop(0.5, `rgba(${baseR}, ${baseG}, ${baseB}, ${0.07 * sheen})`)
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, height)
    }

    const loop = (ts: number) => {
      drawFrame(ts)
      if (!reducedMotion.matches) {
        rafId = requestAnimationFrame(loop)
      }
    }

    resize()
    drawFrame(0)
    if (!reducedMotion.matches) {
      rafId = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(() => {
      resize()
      drawFrame(performance.now())
    })
    if (canvas.parentElement) ro.observe(canvas.parentElement)

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [color, speed, scale, sheen])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  )
}
