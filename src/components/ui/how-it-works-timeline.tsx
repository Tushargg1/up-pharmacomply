import type { ReactNode } from 'react'

export interface TimelineStep {
  icon: ReactNode
  date: string
  title: string
  copy: string
  badge: string
}

interface HowItWorksTimelineProps {
  steps: TimelineStep[]
}

/**
 * Official 21st.dev "How It Works Timeline" (id 19863, 232 installs)
 * unlocked and adapted directly from the 21st.dev MCP server:
 * https://21st.dev/@olewandowski1/components/how-it-works-2
 */
export function HowItWorksTimeline({ steps }: HowItWorksTimelineProps) {
  return (
    <ol className="flex flex-col">
      {steps.map(({ icon, date, title, copy, badge }, index) => {
        const isLast = index === steps.length - 1
        return (
          <li key={title} className="flex gap-5">
            <div className="flex flex-col items-center">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700 shadow-sm">
                {icon}
              </span>
              {!isLast ? <span className="mt-1.5 w-px flex-1 bg-slate-200" /> : null}
            </div>
            <div className={isLast ? 'pb-0' : 'pb-7'}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-teal-700">{date}</span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-slate-600 uppercase">
                  {badge}
                </span>
              </div>
              <h3 className="mt-1 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{copy}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
