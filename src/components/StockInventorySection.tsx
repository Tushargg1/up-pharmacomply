import { useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  History,
  PackageCheck,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import {
  getDaysToExpiry,
  SCHEDULE_TAGS,
  type MedicineItem,
  type PharmacyType,
  type ScheduleTag,
  type StockHistoryEntry,
} from '@/data/upLawData'
import { UiverseGlowButton } from './ui/uiverse-controls'
import { CsvExcelImporter } from './CsvExcelImporter'

interface StockInventorySectionProps {
  medicines: MedicineItem[]
  stockHistory?: StockHistoryEntry[]
  pharmacyType: PharmacyType
  lastUpdatedIso: string
  onAddMedicine: (item: MedicineItem) => Promise<void>
  onDeleteMedicine: (id: string) => Promise<void>
  onBulkImport: (items: Partial<MedicineItem>[], mode: 'replace' | 'merge', source?: string) => Promise<void>
  onMarkUpdatedNow: () => void
  onResetSample: () => void
}

const CATEGORIES: MedicineItem['category'][] = [
  'Antibiotic',
  'Analgesic',
  'Cardiac',
  'Diabetes',
  'GI / Acid',
  'Respiratory',
  'Pediatric',
  'General',
]

export function StockInventorySection({
  medicines,
  stockHistory = [],
  pharmacyType,
  lastUpdatedIso,
  onAddMedicine,
  onDeleteMedicine,
  onBulkImport,
  onMarkUpdatedNow,
  onResetSample,
}: StockInventorySectionProps) {
  const [query, setQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'All' | MedicineItem['category']>('All')
  const [scheduleFilter, setScheduleFilter] = useState<'All' | ScheduleTag>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | MedicineItem['status']>('All')
  const [showAddForm, setShowAddForm] = useState(false)
  const [showImporter, setShowImporter] = useState(false)

  const [draft, setDraft] = useState({
    brandName: '',
    genericName: '',
    manufacturer: '',
    batchNo: '',
    category: 'General' as MedicineItem['category'],
    scheduleTag: 'Rx' as ScheduleTag,
    packSize: '10 Tabs',
    qty: '50',
    ptr: '50',
    ptc: '70',
    mrp: '75',
    expiry: '2028-06-30',
  })

  const isHospital = pharmacyType === 'hospital'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return medicines.filter((m) => {
      if (categoryFilter !== 'All' && m.category !== categoryFilter) return false
      if (scheduleFilter !== 'All' && (m.scheduleTag || 'Rx') !== scheduleFilter) return false
      if (statusFilter !== 'All' && m.status !== statusFilter) return false
      if (!q) return true
      return (
        m.brandName.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q) ||
        m.batchNo.toLowerCase().includes(q)
      )
    })
  }, [medicines, query, categoryFilter, scheduleFilter, statusFilter])

  const daysSinceUpdate = Math.max(
    0,
    Math.floor((Date.now() - new Date(lastUpdatedIso).getTime()) / (1000 * 60 * 60 * 24))
  )
  const isFresh = daysSinceUpdate <= 6

  const highMarkupCount = useMemo(
    () => medicines.filter((m) => m.ptr > 0 && ((m.ptc - m.ptr) / m.ptr) * 100 > 60).length,
    [medicines]
  )

  const dpcoViolationCount = useMemo(
    () => medicines.filter((m) => m.mrp > 0 && m.ptc > m.mrp).length,
    [medicines]
  )

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.brandName.trim() || !draft.genericName.trim()) return
    const qtyNum = Math.max(0, Number(draft.qty) || 0)
    const ptrNum = Math.max(0, Number(draft.ptr) || 0)
    const ptcNum = Math.max(0, Number(draft.ptc) || 0)
    const mrpNum = Math.max(0, Number(draft.mrp) || 0)
    const status: MedicineItem['status'] =
      qtyNum === 0 ? 'Out of Stock' : qtyNum <= 20 ? 'Low Stock' : 'In Stock'

    const item: MedicineItem = {
      id: `med-${Date.now()}`,
      brandName: draft.brandName.trim(),
      genericName: draft.genericName.trim(),
      manufacturer: draft.manufacturer.trim() || 'Generic Manufacturer',
      batchNo: draft.batchNo.trim().toUpperCase() || 'NEW26',
      category: draft.category,
      scheduleTag: draft.scheduleTag,
      packSize: draft.packSize.trim() || '10 Tabs',
      qty: qtyNum,
      ptr: ptrNum,
      ptc: ptcNum,
      mrp: mrpNum,
      expiry: draft.expiry,
      status,
    }
    await onAddMedicine(item)
    setDraft({
      brandName: '',
      genericName: '',
      manufacturer: '',
      batchNo: '',
      category: 'General',
      scheduleTag: 'Rx',
      packSize: '10 Tabs',
      qty: '50',
      ptr: '50',
      ptc: '70',
      mrp: '75',
      expiry: '2028-06-30',
    })
    setShowAddForm(false)
  }

  const exportCsv = () => {
    const headers = [
      'Brand Name',
      'Generic Name',
      'Manufacturer',
      'Batch',
      'Category',
      'Schedule / Type',
      'Pack Size',
      'Qty',
      'PTR (INR)',
      'PTC (INR)',
      'MRP (INR)',
      'Expiry',
      'Status',
    ]
    const rows = medicines.map((m) => [
      m.brandName,
      m.genericName,
      m.manufacturer,
      m.batchNo,
      m.category,
      m.scheduleTag || 'Rx',
      m.packSize,
      m.qty,
      m.ptr.toFixed(2),
      m.ptc.toFixed(2),
      m.mrp.toFixed(2),
      m.expiry,
      m.status,
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `up-fsda-stock-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section id="stock" className="scroll-mt-20 py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
            <PackageCheck className="h-3.5 w-3.5" />
            Weekly Stock & Billing Sync
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Medicine Inventory & PTR/PTC Transparency
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            {isHospital
              ? 'Hospital mode: showing Manufacturer, Brand, Generic, PTR, PTC, and markup %. Import Marg, Busy, Vyapar, or Excel files directly.'
              : 'Retail mode: showing weekly updated medicine availability. Switch to Hospital Pharmacy above to include mandatory PTR & PTC pricing.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold whitespace-nowrap ring-1 ${
              isFresh
                ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                : 'bg-amber-50 text-amber-800 ring-amber-200'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {daysSinceUpdate === 0 ? 'Today' : `${daysSinceUpdate}d ago`}
          </span>

          <button
            type="button"
            onClick={() => setShowImporter((s) => !s)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition-colors hover:bg-teal-800"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Import CSV/Excel
          </button>

          <UiverseGlowButton
            type="button"
            onClick={onMarkUpdatedNow}
            className="shrink-0 whitespace-nowrap px-3 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5 text-teal-700" />
            Mark Updated
          </UiverseGlowButton>

          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-teal-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      {showImporter ? (
        <CsvExcelImporter onImport={onBulkImport} onClose={() => setShowImporter(false)} />
      ) : null}

      {dpcoViolationCount > 0 ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <strong>DPCO 2013 Price Warning (PTC &gt; MRP):</strong> {dpcoViolationCount} medicine(s)
            list a Patient Price (PTC) higher than printed MRP. Charging above MRP violates DPCO
            rules and Order No. 838 — please correct highlighted rows immediately.
          </div>
        </div>
      ) : null}

      {isHospital && highMarkupCount > 0 ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Pricing transparency alert:</strong> {highMarkupCount} item(s) have a PTC-over-PTR
            markup above 60%. Hospital pharmacies under UP FSDA Circular 3208 / Order No. 838 must
            keep PTR, PTC &amp; MRP clearly visible.
          </div>
        </div>
      ) : null}

      {showAddForm ? (
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="mb-6 rounded-2xl border border-teal-200 bg-teal-50/40 p-5 shadow-sm"
        >
          <p className="mb-4 text-sm font-bold text-slate-900">Add New Medicine Entry</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              placeholder="Brand Name *"
              value={draft.brandName}
              onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <input
              required
              placeholder="Generic / Molecule *"
              value={draft.genericName}
              onChange={(e) => setDraft({ ...draft, genericName: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <input
              placeholder="Manufacturer"
              value={draft.manufacturer}
              onChange={(e) => setDraft({ ...draft, manufacturer: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <select
              value={draft.category}
              onChange={(e) =>
                setDraft({ ...draft, category: e.target.value as MedicineItem['category'] })
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              placeholder="Batch No."
              value={draft.batchNo}
              onChange={(e) => setDraft({ ...draft, batchNo: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-teal-600"
            />
            <input
              placeholder="Pack Size (e.g. 10 Tabs)"
              value={draft.packSize}
              onChange={(e) => setDraft({ ...draft, packSize: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <input
              type="number"
              min="0"
              placeholder="Quantity"
              value={draft.qty}
              onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-teal-600"
            />
            <input
              type="date"
              value={draft.expiry}
              onChange={(e) => setDraft({ ...draft, expiry: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="PTR (₹)"
              value={draft.ptr}
              onChange={(e) => setDraft({ ...draft, ptr: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-teal-600"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="PTC (₹)"
              value={draft.ptc}
              onChange={(e) => setDraft({ ...draft, ptc: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-teal-600"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="MRP (₹)"
              value={draft.mrp}
              onChange={(e) => setDraft({ ...draft, mrp: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-teal-600"
            />
            <select
              value={draft.scheduleTag}
              onChange={(e) =>
                setDraft({ ...draft, scheduleTag: e.target.value as ScheduleTag })
              }
              aria-label="Drug Schedule Tag"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {SCHEDULE_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Save Item
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Filter Bar with Uiverse search box (vinodjangid07/good-grasshopper-52) */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="uiverse-search-box flex-1">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by brand, generic molecule, manufacturer, or batch..."
            className="h-full flex-1 border-none bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <div className="mx-2 h-5 w-px bg-slate-200" aria-hidden="true" />
          <span className="flex h-full items-center px-3 text-teal-700">
            <Search className="h-4 w-4" />
          </span>
        </div>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | MedicineItem['category'])}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by schedule"
          value={scheduleFilter}
          onChange={(e) => setScheduleFilter(e.target.value as 'All' | ScheduleTag)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
        >
          <option value="All">All Schedules</option>
          {SCHEDULE_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | MedicineItem['status'])}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
        >
          <option value="All">All Statuses</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
        <button
          type="button"
          onClick={onResetSample}
          title="Restore sample inventory"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Responsive Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3.5">Brand / Generic</th>
                <th className="px-4 py-3.5">Manufacturer</th>
                <th className="px-4 py-3.5">Batch / Exp</th>
                <th className="px-4 py-3.5 text-right">Qty</th>
                {isHospital ? (
                  <>
                    <th className="px-4 py-3.5 text-right">PTR (₹)</th>
                    <th className="px-4 py-3.5 text-right">PTC (₹)</th>
                    <th className="px-4 py-3.5 text-right">MRP (₹)</th>
                    <th className="px-4 py-3.5 text-right">Markup</th>
                  </>
                ) : (
                  <th className="px-4 py-3.5 text-right">MRP (₹)</th>
                )}
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isHospital ? 10 : 7} className="px-4 py-10 text-center text-slate-500">
                    No medicines match your current search or filter.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const markup = m.ptr > 0 ? ((m.ptc - m.ptr) / m.ptr) * 100 : 0
                  const highMarkup = markup > 60
                  const dpcoViolation = m.mrp > 0 && m.ptc > m.mrp
                  const expDays = getDaysToExpiry(m.expiry)
                  const expBadge =
                    expDays !== null && expDays < 0
                      ? 'text-rose-700 font-bold'
                      : expDays !== null && expDays <= 60
                      ? 'text-amber-700 font-bold'
                      : 'text-slate-400'
                  const statusStyle =
                    m.status === 'In Stock'
                      ? 'bg-emerald-100 text-emerald-800'
                      : m.status === 'Low Stock'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'

                  return (
                    <tr
                      key={m.id}
                      className={`transition-colors ${
                        dpcoViolation ? 'bg-rose-50/70 hover:bg-rose-50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-slate-900">{m.brandName}</p>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              m.scheduleTag === 'Sch H1' || m.scheduleTag === 'Sch X'
                                ? 'bg-rose-100 text-rose-800'
                                : m.scheduleTag === 'Sch H'
                                ? 'bg-amber-100 text-amber-800'
                                : m.scheduleTag === 'OTC'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {m.scheduleTag || 'Rx'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{m.genericName}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-700">{m.manufacturer}</p>
                        <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {m.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        <div>{m.batchNo}</div>
                        <div className={`text-[11px] ${expBadge}`}>
                          Exp {m.expiry || '—'}
                          {expDays !== null && expDays < 0
                            ? ' (EXPIRED)'
                            : expDays !== null && expDays <= 60
                            ? ` (${expDays}d)`
                            : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {m.qty}
                      </td>
                      {isHospital ? (
                        <>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                            ₹{m.ptr.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-sm font-bold text-teal-900 tabular-nums">
                            ₹{m.ptc.toFixed(2)}
                            {dpcoViolation ? (
                              <span className="ml-1 inline-block rounded bg-rose-600 px-1 py-0.5 font-sans text-[9px] font-bold text-white">
                                &gt;MRP
                              </span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                            ₹{m.mrp.toFixed(2)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                                highMarkup
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {markup.toFixed(0)}%
                            </span>
                          </td>
                        </>
                      ) : (
                        <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          ₹{m.mrp.toFixed(2)}
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle}`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void onDeleteMedicine(m.id)}
                          aria-label={`Delete ${m.brandName}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filtered.length}</strong> of{' '}
            <strong className="text-slate-800">{medicines.length}</strong> SKUs
          </span>
          <span>
            Last Weekly Sync:{' '}
            <strong className="font-mono text-slate-700">
              {new Date(lastUpdatedIso).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </strong>
          </span>
        </div>
      </div>

      {/* Weekly Stock Upload History (Audit Log) */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-teal-700" />
          <h3 className="text-sm font-bold text-slate-900">
            Weekly Stock Upload History (Order No. 838 Audit Trail)
          </h3>
        </div>
        {stockHistory.length === 0 ? (
          <p className="text-xs text-slate-500">
            Upload a CSV/Excel file or click <strong>Mark Updated</strong> to start your weekly audit log.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-slate-200 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="py-2 pr-4">Date &amp; Time</th>
                  <th className="py-2 pr-4">Source</th>
                  <th className="py-2 pr-4 text-right">SKUs</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stockHistory.slice(0, 10).map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 pr-4 font-mono text-slate-700">
                      {new Date(h.updatedAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="py-2 pr-4 font-semibold text-teal-800">{h.source}</td>
                    <td className="py-2 pr-4 text-right font-mono font-semibold text-slate-900">
                      {h.skuCount}
                    </td>
                    <td className="py-2 text-slate-600">{h.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
