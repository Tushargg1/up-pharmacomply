import { useRef, useState, type DragEvent } from 'react'
import * as XLSX from 'xlsx'
import { BookOpen, Check, Download, FileSpreadsheet, UploadCloud, X } from 'lucide-react'
import type { MedicineItem } from '@/data/upLawData'

interface CsvExcelImporterProps {
  onImport: (items: Partial<MedicineItem>[], mode: 'replace' | 'merge', source?: string) => Promise<void>
  onClose: () => void
}

type FieldKey =
  | 'brandName'
  | 'genericName'
  | 'manufacturer'
  | 'batchNo'
  | 'packSize'
  | 'qty'
  | 'ptr'
  | 'ptc'
  | 'mrp'
  | 'expiry'
  | 'category'
  | 'scheduleTag'

const FIELD_LABELS: Record<FieldKey, string> = {
  brandName: 'Brand Name *',
  genericName: 'Generic / Salt *',
  manufacturer: 'Manufacturer',
  batchNo: 'Batch No.',
  packSize: 'Pack Size',
  qty: 'Quantity / Stock',
  ptr: 'PTR (Purchase)',
  ptc: 'PTC (Patient Price)',
  mrp: 'MRP',
  expiry: 'Expiry Date',
  category: 'Category',
  scheduleTag: 'Schedule / Tag (Rx/OTC/H1)',
}

const SYNONYMS: Record<FieldKey, string[]> = {
  brandName: ['brand', 'item', 'product', 'medicine', 'drug', 'name', 'particulars', 'description'],
  genericName: ['generic', 'salt', 'composition', 'molecule', 'formula', 'content'],
  manufacturer: ['manufacturer', 'company', 'mfg', 'maker', 'brand company'],
  batchNo: ['batch', 'lot', 'batchno', 'batch no'],
  packSize: ['pack', 'packing', 'unit', 'size'],
  qty: ['qty', 'quantity', 'stock', 'closing', 'balance', 'cl qty', 'avail'],
  ptr: ['ptr', 'purchase', 'rate', 'cost', 'buy', 'net rate', 'p rate'],
  ptc: ['ptc', 'sale', 'selling', 'patient', 's rate', 'bill rate'],
  mrp: ['mrp', 'max retail'],
  expiry: ['exp', 'expiry', 'valid', 'exp date'],
  category: ['category', 'group', 'type', 'class'],
  scheduleTag: ['schedule', 'sch', 'drug type', 'rx', 'otc', 'tag', 'h1'],
}

const EXPORT_GUIDES = {
  marg: {
    name: 'Marg ERP',
    titleHi: 'Marg से Excel कैसे निकालें',
    path: 'Stocks → Filtered Stock → F6 / Excel Icon',
    stepsEn: [
      'Open Marg ERP and go to Stocks → Filtered Stock.',
      'Enable columns: Item Name, Salt, Company, Batch, Closing Qty, P.Rate, S.Rate, MRP, Expiry.',
      'Press Alt + P → View → click the Excel (.xlsx) export icon at the bottom.',
      'Save the file and drag it into the box below.',
    ],
    stepsHi: [
      'Marg ERP खोलें और Stocks → Filtered Stock पर जाएं।',
      'कॉलम चुनें: Item Name, Salt, Company, Batch, Closing Qty, P.Rate, S.Rate, MRP, Expiry।',
      'Alt + P दबाएं → View → नीचे Excel (.xlsx) एक्सपोर्ट आइकन पर क्लिक करें।',
      'फ़ाइल सेव करें और नीचे दिए गए बॉक्स में अपलोड करें।',
    ],
  },
  busy: {
    name: 'Busy',
    titleHi: 'Busy से Excel कैसे निकालें',
    path: 'Display → Stock Status → Closing Stock (Alphabetical)',
    stepsEn: [
      'Open Busy and navigate to Display → Stock Status → Closing Stock.',
      'Include Item Name, Batch No, Qty, Purchase Price, Sale Price, MRP & Expiry.',
      'Click Export (Alt + E) → choose Microsoft Excel / CSV format.',
      'Drop the exported file below — columns map automatically.',
    ],
    stepsHi: [
      'Busy खोलें और Display → Stock Status → Closing Stock चुनें।',
      'Item Name, Batch No, Qty, Purchase Price, Sale Price, MRP व Expiry शामिल करें।',
      'Export (Alt + E) दबाएं → Microsoft Excel या CSV प्रारूप चुनें।',
      'एक्सपोर्ट की गई फ़ाइल नीचे अपलोड करें।',
    ],
  },
  vyapar: {
    name: 'Vyapar',
    titleHi: 'Vyapar से Excel कैसे निकालें',
    path: 'Reports → Item Reports → Stock Summary Report',
    stepsEn: [
      'Open Vyapar App → Reports → Item Reports → Stock Summary.',
      'Tap the Excel (XLS) icon in the top-right corner.',
      'Save/share the .xlsx file to your computer or phone.',
      'Upload below to refresh your weekly compliance timestamp.',
    ],
    stepsHi: [
      'Vyapar ऐप खोलें → Reports → Item Reports → Stock Summary पर जाएं।',
      'ऊपर दाईं ओर Excel (XLS) आइकन पर क्लिक करें।',
      'फ़ाइल को कंप्यूटर या मोबाइल में सेव करें।',
      'नीचे अपलोड करें और साप्ताहिक अपडेट पूरा करें।',
    ],
  },
} as const

function autoMapHeaders(headers: string[]): Record<FieldKey, string> {
  const result = {} as Record<FieldKey, string>
  const norm = headers.map((h) => ({ raw: h, clean: h.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim() }))
  ;(Object.keys(SYNONYMS) as FieldKey[]).forEach((field) => {
    const match = norm.find((h) => SYNONYMS[field].some((syn) => h.clean.includes(syn)))
    result[field] = match ? match.raw : ''
  })
  return result
}

const SAMPLE_IMPORT_CSV = `Item Name,Composition,Company,Batch No,Pack,Closing Qty,Purchase Rate,Sale Rate,MRP,Exp Date
Dolo 650,Paracetamol 650mg,Micro Labs Ltd,ML2701,15 Tabs,210,21.50,29.00,33.80,2028-09-30
Pan 40,Pantoprazole 40mg,Alkem Labs,ALK998,15 Tabs,45,102.00,148.00,165.00,2027-02-20
Ecosprin 75,Aspirin 75mg,USV Pvt Ltd,USV302,14 Tabs,180,4.00,5.20,5.80,2028-11-30
Azee 500,Azithromycin 500mg,Cipla Ltd,CIP552,5 Tabs,16,74.00,115.00,126.00,2027-01-28`

export function CsvExcelImporter({ onImport, onClose }: CsvExcelImporterProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [headers, setHeaders] = useState<string[]>([])
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({} as Record<FieldKey, string>)
  const [mode, setMode] = useState<'replace' | 'merge'>('replace')
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [showGuide, setShowGuide] = useState(true)
  const [guideTab, setGuideTab] = useState<'marg' | 'busy' | 'vyapar'>('marg')
  const [guideHindi, setGuideHindi] = useState(false)

  const parseFile = async (file: File) => {
    setError('')
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const sheetName = wb.SheetNames[0]
      if (!sheetName) throw new Error('No sheet found in file')
      const sheet = wb.Sheets[sheetName]
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
      if (json.length === 0) throw new Error('File has no data rows')
      const cols = Object.keys(json[0])
      setFileName(file.name)
      setHeaders(cols)
      setRows(json)
      setMapping(autoMapHeaders(cols))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV/Excel file')
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void parseFile(file)
  }

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_IMPORT_CSV], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'marg-busy-vyapar-sample.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCommit = async () => {
    if (!mapping.brandName) {
      setError('Please map at least the Brand Name column.')
      return
    }
    setImporting(true)
    setError('')
    try {
      const mapped: Partial<MedicineItem>[] = rows
        .map((r) => {
          const brandName = String(r[mapping.brandName] ?? '').trim()
          if (!brandName) return null
          const qty = Math.max(0, Math.round(Number(String(r[mapping.qty] ?? 0).replace(/[^\d.-]/g, '')) || 0))
          const ptr = Math.max(0, Number(String(r[mapping.ptr] ?? 0).replace(/[^\d.-]/g, '')) || 0)
          const ptc = Math.max(0, Number(String(r[mapping.ptc] ?? 0).replace(/[^\d.-]/g, '')) || 0)
          const mrp = Math.max(ptc, Number(String(r[mapping.mrp] ?? 0).replace(/[^\d.-]/g, '')) || 0)
          return {
            brandName,
            genericName: mapping.genericName ? String(r[mapping.genericName] ?? '').trim() || 'Generic' : 'Generic',
            manufacturer: mapping.manufacturer ? String(r[mapping.manufacturer] ?? '').trim() || 'Generic Manufacturer' : 'Generic Manufacturer',
            batchNo: mapping.batchNo ? String(r[mapping.batchNo] ?? '').trim() || 'N/A' : 'N/A',
            packSize: mapping.packSize ? String(r[mapping.packSize] ?? '').trim() || '10 Tabs' : '10 Tabs',
            category: (mapping.category ? String(r[mapping.category] ?? '').trim() : 'General') as MedicineItem['category'],
            scheduleTag: (mapping.scheduleTag ? String(r[mapping.scheduleTag] ?? '').trim() || 'Rx' : 'Rx') as MedicineItem['scheduleTag'],
            qty,
            ptr,
            ptc: ptc || mrp,
            mrp: mrp || ptc,
            expiry: mapping.expiry ? String(r[mapping.expiry] ?? '').trim() : '',
            status: qty === 0 ? 'Out of Stock' : qty <= 20 ? 'Low Stock' : 'In Stock',
          }
        })
        .filter(Boolean) as Partial<MedicineItem>[]

      if (mapped.length === 0) throw new Error('No valid medicine rows found after mapping.')
      await onImport(mapped, mode, fileName ? `Upload (${fileName.slice(0, 32)})` : 'CSV/Excel Upload')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const activeGuide = EXPORT_GUIDES[guideTab]

  return (
    <div className="mb-6 rounded-2xl border border-teal-300 bg-white p-5 shadow-lg">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <FileSpreadsheet className="h-5 w-5 text-teal-600" />
            Smart Billing Software Sync (Marg · Busy · Vyapar · Excel / CSV)
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Drop any <span className="font-mono font-semibold text-slate-800">.xlsx</span>,{' '}
            <span className="font-mono font-semibold text-slate-800">.xls</span>, or{' '}
            <span className="font-mono font-semibold text-slate-800">.csv</span> stock export.
            Columns auto-map automatically and your weekly update timestamp refreshes immediately.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((s) => !s)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-teal-900 hover:bg-teal-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {showGuide ? 'Hide Guide' : 'Export Guide'}
          </button>
          <button
            type="button"
            onClick={downloadSample}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Sample CSV
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close importer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Built-in Marg / Busy / Vyapar Step-by-Step Guide (English / हिंदी) */}
      {showGuide ? (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['marg', 'busy', 'vyapar'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGuideTab(tab)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                    guideTab === tab
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-teal-50'
                  }`}
                >
                  {EXPORT_GUIDES[tab].name}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGuideHindi((h) => !h)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-teal-50"
            >
              {guideHindi ? 'Read in English' : 'हिंदी में पढ़ें'}
            </button>
          </div>
          <div className="mt-3">
            <p className="text-xs font-bold text-slate-900">
              {guideHindi ? activeGuide.titleHi : `How to export from ${activeGuide.name}`}
              <span className="ml-2 font-mono text-[11px] font-medium text-teal-700">
                {activeGuide.path}
              </span>
            </p>
            <ol className="mt-2 grid gap-1.5 text-xs text-slate-700 sm:grid-cols-2">
              {(guideHindi ? activeGuide.stepsHi : activeGuide.stepsEn).map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ) : null}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging
            ? 'border-teal-600 bg-teal-50'
            : 'border-slate-300 bg-slate-50 hover:border-teal-500 hover:bg-teal-50/40'
        }`}
      >
        <UploadCloud className="h-8 w-8 text-teal-600" />
        <p className="mt-2 text-sm font-bold text-slate-800">
          {fileName ? `Loaded: ${fileName} (${rows.length} rows)` : 'Drag & drop CSV or Excel file here'}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Supports Marg ERP, Busy, Vyapar & standard Excel sheets (.xlsx, .xls, .csv)
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void parseFile(f)
          }}
        />
      </div>

      {error ? (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      ) : null}

      {headers.length > 0 ? (
        <div className="mt-5 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {(Object.keys(FIELD_LABELS) as FieldKey[]).map((field) => (
              <div key={field}>
                <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                  {FIELD_LABELS[field]}
                </label>
                <select
                  value={mapping[field] || ''}
                  onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-600"
                >
                  <option value="">— Skip —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="accent-teal-700"
                />
                Replace Weekly Stock ({rows.length} rows)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="accent-teal-700"
                />
                Merge / Append
              </label>
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleCommit()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {importing ? 'Updating stock...' : `Upload ${rows.length} Rows & Update Timestamp`}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
