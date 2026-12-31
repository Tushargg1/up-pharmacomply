import { CheckCircle2, Circle, ClipboardCheck, Download, RotateCcw } from 'lucide-react'
import { COMPLIANCE_CHECKLIST, type PharmacyType } from '@/data/upLawData'
import { COPY, type Lang } from '@/lib/i18n'
import { AnimatedCircularProgressBar } from './ui/animated-circular-progress-bar'

interface ChecklistSectionProps {
  pharmacyType: PharmacyType
  checkedIds: string[]
  lang: Lang
  onToggle: (id: string) => void
  onMarkAll: (ids: string[]) => void
  onReset: () => void
  onDownloadPdf: () => void
}

const CATEGORY_COLORS: Record<string, string> = {
  'Public Website': 'bg-teal-500',
  Pharmacist: 'bg-sky-500',
  'Stock & Pricing': 'bg-indigo-500',
  'Counter Display': 'bg-emerald-500',
  'UPPC Records': 'bg-amber-500',
}

export function ChecklistSection({
  pharmacyType,
  checkedIds,
  lang,
  onToggle,
  onMarkAll,
  onReset,
  onDownloadPdf,
}: ChecklistSectionProps) {
  const t = COPY[lang]
  const applicable = COMPLIANCE_CHECKLIST.filter(
    (item) => item.appliesTo === 'both' || pharmacyType === 'hospital'
  )
  const completedCount = applicable.filter((item) => checkedIds.includes(item.id)).length
  const pct = applicable.length ? Math.round((completedCount / applicable.length) * 100) : 0
  const categories = Array.from(new Set(applicable.map((item) => item.category)))

  return (
    <section id="checklist" className="scroll-mt-20 py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
            <ClipboardCheck className="h-3.5 w-3.5" />
            {t.checklistBadge}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.checklistHeading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            <strong>{applicable.length} mandatory checks</strong> ·{' '}
            <strong>
              {pharmacyType === 'hospital' ? 'Hospital-Attached Pharmacy' : 'Retail Medical Store'}
            </strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => onMarkAll(applicable.map((i) => i.id))}
            className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            {t.markAllDone}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.resetBtn}
          </button>
        </div>
      </div>

      {/* Clean Light Readiness Summary Card */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <AnimatedCircularProgressBar
              value={pct}
              gaugePrimaryColor={pct === 100 ? '#059669' : pct >= 60 ? '#0d9488' : '#d97706'}
              gaugeSecondaryColor="#e2e8f0"
              className="size-24 shrink-0 text-slate-900"
            />
            <div>
              <p className="text-xs font-bold tracking-wider text-teal-700 uppercase">
                Overall Readiness Score
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {completedCount} of {applicable.length} checks completed
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Tick each item below to track your inspection readiness.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              pct === 100
                ? 'bg-emerald-100 text-emerald-800'
                : pct >= 60
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-800'
            }`}
          >
            {pct === 100 ? 'Inspection Ready' : pct >= 60 ? 'Nearly Ready' : 'Action Needed'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {categories.map((cat) => {
            const catItems = applicable.filter((i) => i.category === cat)
            const catDone = catItems.filter((i) => checkedIds.includes(i.id)).length
            const catPct = Math.round((catDone / catItems.length) * 100)
            return (
              <div key={cat} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-700">
                  <span className="truncate font-semibold">{cat}</span>
                  <span className="font-mono font-bold text-slate-900">{catPct}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${CATEGORY_COLORS[cat] || 'bg-teal-600'}`}
                    style={{ width: `${catPct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-slate-500">
                  {catDone}/{catItems.length} done
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Checklist items */}
      <div className="grid gap-3 md:grid-cols-2">
        {applicable.map((item) => {
          const checked = checkedIds.includes(item.id)
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggle(item.id)}
              className={`group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                checked
                  ? 'border-emerald-300 bg-emerald-50/70 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50/20'
              }`}
            >
              {checked ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-300 group-hover:text-teal-500" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-slate-600 uppercase">
                    {item.category}
                  </span>
                  {item.appliesTo === 'hospital' ? (
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800 uppercase">
                      Hospital Only
                    </span>
                  ) : null}
                </div>
                <p
                  className={`mt-1.5 text-sm font-bold ${
                    checked ? 'text-emerald-950 line-through decoration-emerald-500/50' : 'text-slate-900'
                  }`}
                >
                  {lang === 'hi' ? item.titleHi : item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {lang === 'hi' && item.detailHi ? item.detailHi : item.detail}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
