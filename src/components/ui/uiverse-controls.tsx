import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface UiverseGlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
}

/**
 * Adapted from Uiverse.io by BurgiSimon (wonderful-seahorse-35)
 * sourced via the uiverse MCP server.
 */
export function UiverseGlowButton({
  children,
  className,
  ...props
}: UiverseGlowButtonProps) {
  return (
    <button
      className={cn(
        'uiverse-glow-btn inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-teal-950',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

interface UiverseToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  id?: string
}

/**
 * Adapted from Uiverse.io by elijahgummer (silly-starfish-49)
 * sourced via the uiverse MCP server.
 */
export function UiverseToggle({ checked, onChange, label, id }: UiverseToggleProps) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
      <input
        id={id}
        type="checkbox"
        className="uiverse-toggle-input"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="uiverse-toggle-track" aria-hidden="true" />
      {label ? (
        <span className="text-sm font-medium text-slate-700">{label}</span>
      ) : null}
    </label>
  )
}

interface UiverseGlassListCardProps {
  title: string
  subtitle?: string
  items: { primary: string; secondary: string; badge?: string }[]
  className?: string
}

/**
 * Adapted from Uiverse.io by bociKond (perfect-bear-45)
 * sourced via the uiverse MCP server.
 */
export function UiverseGlassListCard({
  title,
  subtitle,
  items,
  className,
}: UiverseGlassListCardProps) {
  return (
    <div className={cn('relative isolate', className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-4 -left-4 -z-10 h-20 w-20 rounded-full bg-teal-400/25 blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 bottom-6 -z-10 h-16 w-16 rounded-full bg-sky-400/25 blur-xl"
      />
      <div className="overflow-hidden rounded-2xl border border-teal-200/70 bg-white/80 shadow-xl shadow-teal-950/5 backdrop-blur-xl">
        <div className="border-b border-teal-100/90 bg-gradient-to-r from-teal-950 to-slate-900 px-5 py-4 text-white">
          <p className="text-sm font-bold tracking-tight">{title}</p>
          {subtitle ? <p className="mt-0.5 text-xs text-teal-200/90">{subtitle}</p> : null}
        </div>
        <ul className="divide-y divide-slate-100">
          {items.map((item, idx) => (
            <li
              key={idx}
              className="group relative flex items-start justify-between gap-3 px-5 py-3.5 pl-9 transition-colors hover:bg-teal-50/70"
            >
              <span
                aria-hidden="true"
                className="absolute top-1/2 left-4 h-2 w-2 -translate-y-1/2 rounded-full bg-teal-500 transition-transform group-hover:scale-125"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{item.primary}</p>
                <p className="mt-0.5 text-xs text-slate-600">{item.secondary}</p>
              </div>
              {item.badge ? (
                <span className="shrink-0 rounded-full bg-teal-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-900">
                  {item.badge}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
