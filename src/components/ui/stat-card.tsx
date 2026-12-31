import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { NumberTicker } from './number-ticker'
import SpotlightCard from './spotlight-card'

interface StatCardProps {
  label: string
  value: number
  suffix?: string
  decimalPlaces?: number
  delta?: string
  deltaTone?: 'emerald' | 'amber' | 'rose' | 'slate'
  hint?: string
  icon?: ReactNode
  className?: string
}

/**
 * Hero KPI Stat Card powered by the official React Bits "SpotlightCard"
 * (https://reactbits.dev/r/SpotlightCard-TS-TW.json) + Magic UI "NumberTicker".
 */
export function StatCard({
  label,
  value,
  suffix = '',
  decimalPlaces = 0,
  delta,
  deltaTone = 'emerald',
  hint,
  icon,
  className,
}: StatCardProps) {
  const toneClasses = {
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-400/25',
    slate: 'bg-white/10 text-slate-200 border-white/15',
  }

  return (
    <SpotlightCard
      theme="dark"
      spotlightColor="#2dd4bf"
      intensity={0.18}
      spotlightSize={210}
      borderGlow={0.75}
      className={cn(
        'rounded-2xl border border-white/15 bg-slate-950/70 p-5 text-white backdrop-blur-xl',
        className
      )}
    >
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-teal-200/80 uppercase">
            {label}
          </span>
          {icon ? (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-teal-300">
              {icon}
            </div>
          ) : null}
        </div>

        <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
          <NumberTicker value={value} decimalPlaces={decimalPlaces} suffix={suffix} />
        </div>

        {(delta || hint) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {delta ? (
              <span
                className={cn(
                  'inline-flex items-center rounded-full border px-2 py-0.5 font-medium',
                  toneClasses[deltaTone]
                )}
              >
                {delta}
              </span>
            ) : null}
            {hint ? <span className="text-slate-300/80">{hint}</span> : null}
          </div>
        )}
      </div>
    </SpotlightCard>
  )
}
