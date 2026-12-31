import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Download,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import {
  getDaysToExpiry,
  type InspectionLog,
  type MedicineItem,
} from '@/data/upLawData'

interface ExpiryAndInspectionSectionProps {
  medicines: MedicineItem[]
  inspectionLogs: InspectionLog[]
  onAddLog: (log: Omit<InspectionLog, 'id'>) => void
  onDeleteLog: (id: string) => void
  onDownloadPdf: () => void
  pdfLabel: string
}

type ExpiryWindow = 'expired' | '30' | '60' | '90'

export function ExpiryAndInspectionSection({
  medicines,
  inspectionLogs,
  onAddLog,
  onDeleteLog,
  onDownloadPdf,
  pdfLabel,
}: ExpiryAndInspectionSectionProps) {
  const [windowFilter, setWindowFilter] = useState<ExpiryWindow>('90')
  const [showLogForm, setShowLogForm] = useState(false)
  const [draft, setDraft] = useState({
    inspectedOn: new Date().toISOString().slice(0, 10),
    inspectorName: '',
    designation: 'Drug Inspector, UP FSDA',
    status: 'Passed' as InspectionLog['status'],
    remarks: '',
  })

  const stats = useMemo(() => {
    let expired = 0
    let d30 = 0
    let d60 = 0
    let d90 = 0
    medicines.forEach((m) => {
      const d = getDaysToExpiry(m.expiry)
      if (d === null) return
      if (d < 0) expired++
      else if (d <= 30) d30++
      else if (d <= 60) d60++
      else if (d <= 90) d90++
    })
    return { expired, d30, d60, d90 }
  }, [medicines])

  const filteredExpiry = useMemo(() => {
    return medicines
      .map((m) => ({ m, days: getDaysToExpiry(m.expiry) }))
      .filter(({ days }) => {
        if (days === null) return false
        if (windowFilter === 'expired') return days < 0
        return days >= 0 && days <= Number(windowFilter)
      })
      .sort((a, b) => (a.days ?? 9999) - (b.days ?? 9999))
  }, [medicines, windowFilter])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.inspectorName.trim()) return
    onAddLog({
      inspectedOn: draft.inspectedOn,
      inspectorName: draft.inspectorName.trim(),
      designation: draft.designation.trim() || 'Drug Inspector',
      status: draft.status,
      remarks: draft.remarks.trim(),
    })
    setDraft({
      inspectedOn: new Date().toISOString().slice(0, 10),
      inspectorName: '',
      designation: 'Drug Inspector, UP FSDA',
      status: 'Passed',
      remarks: '',
    })
    setShowLogForm(false)
  }

  return (
    <section id="expiry-logs" className="scroll-mt-20 py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-900">
            <CalendarClock className="h-3.5 w-3.5" />
            Expiry Alerts & Audit Trail
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Expiry Tracker, Inspection Log & PDF Report
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Flag near-expiry medicines in 30 / 60 / 90-day windows before an inspection, log Drug
            Inspector visits, and download an audit-ready PDF report anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadPdf}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"
        >
          <Download className="h-4 w-4" />
          {pdfLabel}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Expiry Tracker */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Near-Expiry Medicine Alerts
            </h3>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { id: 'expired' as const, label: 'Expired', count: stats.expired, tone: 'bg-rose-50 text-rose-800 ring-rose-200' },
              { id: '30' as const, label: '≤ 30 Days', count: stats.d30, tone: 'bg-orange-50 text-orange-800 ring-orange-200' },
              { id: '60' as const, label: '≤ 60 Days', count: stats.d60, tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
              { id: '90' as const, label: '≤ 90 Days', count: stats.d90, tone: 'bg-sky-50 text-sky-800 ring-sky-200' },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setWindowFilter(b.id)}
                className={`rounded-xl p-3 text-left ring-1 transition-all ${b.tone} ${
                  windowFilter === b.id ? 'ring-2 ring-teal-700' : ''
                }`}
              >
                <p className="font-mono text-2xl font-extrabold tabular-nums">{b.count}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase">{b.label}</p>
              </button>
            ))}
          </div>

          <div className="mt-4 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100">
            {filteredExpiry.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">
                No medicines in this expiry window.
              </p>
            ) : (
              filteredExpiry.map(({ m, days }) => (
                <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900">{m.brandName}</p>
                    <p className="text-slate-500">
                      Batch <span className="font-mono">{m.batchNo}</span> · Qty {m.qty} · Exp{' '}
                      <span className="font-mono">{m.expiry}</span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                      (days ?? 0) < 0
                        ? 'bg-rose-100 text-rose-800'
                        : (days ?? 0) <= 30
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {(days ?? 0) < 0 ? `${Math.abs(days ?? 0)}d past` : `${days}d left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Drug Inspector Visit Log */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ClipboardList className="h-5 w-5 text-teal-600" />
              Drug Inspector Visit Log
            </h3>
            <button
              type="button"
              onClick={() => setShowLogForm((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Visit
            </button>
          </div>

          {showLogForm ? (
            <form onSubmit={handleSubmit} className="mt-4 space-y-2.5 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="date"
                  required
                  value={draft.inspectedOn}
                  onChange={(e) => setDraft({ ...draft, inspectedOn: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-600"
                />
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({ ...draft, status: e.target.value as InspectionLog['status'] })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-600"
                >
                  <option value="Passed">Passed</option>
                  <option value="Observations">Observations</option>
                  <option value="Action Required">Action Required</option>
                </select>
                <input
                  required
                  placeholder="Inspector Name *"
                  value={draft.inspectorName}
                  onChange={(e) => setDraft({ ...draft, inspectorName: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-600"
                />
                <input
                  placeholder="Designation"
                  value={draft.designation}
                  onChange={(e) => setDraft({ ...draft, designation: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-600"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Remarks / follow-up actions..."
                value={draft.remarks}
                onChange={(e) => setDraft({ ...draft, remarks: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-teal-600"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Save Visit Log
                </button>
                <button
                  type="button"
                  onClick={() => setShowLogForm(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto">
            {inspectionLogs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500">
                No inspection visits recorded for this branch yet.
              </p>
            ) : (
              inspectionLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        {log.inspectedOn}
                      </span>
                      <p className="font-bold text-slate-900">
                        {log.inspectorName}{' '}
                        <span className="font-normal text-slate-500">· {log.designation}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.status === 'Passed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.status === 'Observations'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {log.status === 'Action Required' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : null}
                        {log.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        aria-label="Delete inspection log"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {log.remarks ? (
                    <p className="mt-1.5 leading-relaxed text-slate-600">{log.remarks}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
