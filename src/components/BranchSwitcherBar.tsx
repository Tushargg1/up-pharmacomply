import { useState, type FormEvent } from 'react'
import { AlertTriangle, Building2, CheckCircle2, Plus, Store, Trash2, X } from 'lucide-react'
import { UP_DISTRICTS, type PharmacyProfile, type PharmacyType } from '@/data/upLawData'

interface BranchSwitcherBarProps {
  branches: PharmacyProfile[]
  activeBranchId: string
  onSelect: (id: string) => void
  onCreate: (data: {
    storeName: string
    district: string
    pharmacyType: PharmacyType
    form20Licence: string
    pharmacistName: string
    uppcRegNumber: string
  }) => void
  onDelete: (id: string) => void
}

export function BranchSwitcherBar({
  branches,
  activeBranchId,
  onSelect,
  onCreate,
  onDelete,
}: BranchSwitcherBarProps) {
  const [open, setOpen] = useState(false)
  const [storeName, setStoreName] = useState('')
  const [district, setDistrict] = useState('Lucknow')
  const [pharmacyType, setPharmacyType] = useState<PharmacyType>('hospital')
  const [form20Licence, setForm20Licence] = useState('')
  const [pharmacistName, setPharmacistName] = useState('')
  const [uppcRegNumber, setUppcRegNumber] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!storeName.trim()) return
    onCreate({
      storeName: storeName.trim(),
      district,
      pharmacyType,
      form20Licence: form20Licence.trim() || `UP-${district.slice(0, 3).toUpperCase()}-20-2026-NEW`,
      pharmacistName: pharmacistName.trim() || 'Assigned Pharmacist',
      uppcRegNumber: uppcRegNumber.trim() || 'UPPC/2026/00000',
    })
    setStoreName('')
    setForm20Licence('')
    setPharmacistName('')
    setUppcRegNumber('')
    setOpen(false)
  }

  return (
    <div className="no-print border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5 lg:flex-nowrap">
          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
            <span className="shrink-0 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              My Store{branches.length > 1 ? `s (${branches.length})` : ''}:
            </span>
            {branches.map((branch) => {
              const active = branch.id === activeBranchId
              const daysOld = Math.max(
                0,
                Math.floor(
                  (Date.now() - new Date(branch.lastStockUpdateIso).getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              )
              const overdue = daysOld > 6
              return (
                <div
                  key={branch.id}
                  className={`group inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all ${
                    active
                      ? 'border-teal-600 bg-teal-950 font-semibold text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(branch.id)}
                    className="inline-flex items-center gap-1.5"
                  >
                    {branch.pharmacyType === 'hospital' ? (
                      <Building2 className={`h-3.5 w-3.5 ${active ? 'text-teal-300' : 'text-teal-600'}`} />
                    ) : (
                      <Store className={`h-3.5 w-3.5 ${active ? 'text-teal-300' : 'text-slate-500'}`} />
                    )}
                    <span className="max-w-[190px] truncate">{branch.storeName}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white/15 text-teal-100' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {branch.district}
                    </span>
                    {overdue ? (
                      <span
                        title={`Stock overdue: ${daysOld} days old`}
                        className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-400"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {daysOld}d
                      </span>
                    ) : (
                      <CheckCircle2
                        className={`h-3.5 w-3.5 ${active ? 'text-emerald-300' : 'text-emerald-600'}`}
                      />
                    )}
                  </button>
                  {branches.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onDelete(branch.id)}
                      aria-label={`Delete branch ${branch.storeName}`}
                      className={`rounded p-0.5 transition-colors ${
                        active
                          ? 'text-teal-200 hover:bg-white/15 hover:text-rose-300'
                          : 'text-slate-400 hover:text-rose-600'
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100"
          >
            {open ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {open ? 'Cancel' : 'Add Branch / Counter'}
          </button>
        </div>

        {open ? (
          <form
            onSubmit={handleSubmit}
            className="mt-3 grid gap-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              required
              placeholder="Branch / Counter Name (e.g. IP/ICU Pharmacy)"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600 lg:col-span-2"
            />
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
            >
              {UP_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={pharmacyType}
              onChange={(e) => setPharmacyType(e.target.value as PharmacyType)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
            >
              <option value="hospital">Hospital Pharmacy (PTR/PTC)</option>
              <option value="retail">Retail Medical Store</option>
            </select>
            <input
              placeholder="Form 20 Licence No."
              value={form20Licence}
              onChange={(e) => setForm20Licence(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-teal-600"
            />
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Create Branch
            </button>
            <input
              placeholder="Assigned Pharmacist Name"
              value={pharmacistName}
              onChange={(e) => setPharmacistName(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600 lg:col-span-2"
            />
            <input
              placeholder="UPPC Registration No."
              value={uppcRegNumber}
              onChange={(e) => setUppcRegNumber(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-teal-600 lg:col-span-2"
            />
          </form>
        ) : null}
      </div>
    </div>
  )
}
