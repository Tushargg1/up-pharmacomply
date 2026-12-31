import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface BentoItem {
  title: string
  description: string
  icon: ReactNode
  status?: string
  tags?: string[]
  meta?: string
  cta?: string
  href?: string
  colSpan?: number
  hasPersistentHover?: boolean
}

interface BentoGridProps {
  items: BentoItem[]
  className?: string
}

/**
 * Official 21st.dev "Bento Grid" by Kokonut UI (id 622, 1,339 installs)
 * unlocked and adapted directly from the 21st.dev MCP server:
 * https://21st.dev/@kokonutd/components/bento-grid
 */
export function BentoGrid({ items, className }: BentoGridProps) {
  return (
    <div className={cn('grid grid-cols-1 gap-3.5 md:grid-cols-3', className)}>
      {items.map((item, index) => {
        const Wrapper = item.href ? 'a' : 'div'
        return (
          <Wrapper
            key={index}
            href={item.href}
            className={cn(
              'group relative overflow-hidden rounded-2xl p-5 transition-all duration-300',
              'border border-slate-200/90 bg-white',
              'hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_12px_28px_-14px_rgba(13,148,136,0.22)]',
              item.colSpan === 2 && 'md:col-span-2',
              item.hasPersistentHover &&
                'border-teal-200/90 shadow-[0_8px_24px_-14px_rgba(13,148,136,0.18)]'
            )}
          >
            <div
              className={cn(
                'pointer-events-none absolute inset-0 transition-opacity duration-300',
                item.hasPersistentHover ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              )}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,148,136,0.06)_1px,transparent_1px)] [background-size:12px_12px]" />
            </div>

            <div className="relative flex h-full flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                    {item.icon}
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 transition-colors group-hover:bg-teal-50 group-hover:text-teal-900">
                    {item.status || 'Active'}
                  </span>
                </div>

                <div>
                  <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
                    {item.title}
                    {item.meta ? (
                      <span className="ml-2 font-mono text-[11px] font-medium text-teal-700">
                        {item.meta}
                      </span>
                    ) : null}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  {item.tags?.map((tag, i) => (
                    <span
                      key={i}
                      className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-600 transition-colors group-hover:bg-teal-50/80 group-hover:text-teal-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                {item.cta ? (
                  <span className="shrink-0 text-xs font-semibold text-teal-700 opacity-75 transition-all group-hover:translate-x-0.5 group-hover:opacity-100">
                    {item.cta}
                  </span>
                ) : null}
              </div>
            </div>
          </Wrapper>
        )
      })}
    </div>
  )
}
