import { useState, type ChangeEvent } from 'react'
import { CheckCircle2, ExternalLink, FileCheck2, FileUp, Trash2 } from 'lucide-react'
import type { PharmacyDocument } from '@/data/upLawData'
import { API_BASE } from '@/lib/api'
import type { Lang } from '@/lib/i18n'

interface DocumentVaultSectionProps {
  documents: PharmacyDocument[]
  lang: Lang
  onUpload: (payload: {
    docType: PharmacyDocument['docType']
    fileName: string
    mimeType: string
    dataUrl: string
  }) => Promise<void>
  onDelete: (docId: string) => Promise<void>
}

const DOC_SLOTS: {
  type: PharmacyDocument['docType']
  label: string
  labelHi: string
  hint: string
  accept: string
}[] = [
  {
    type: 'form20',
    label: 'Form 20 / 20B Drug Licence',
    labelHi: 'फॉर्म 20 / 20B ड्रग लाइसेंस',
    hint: 'PDF, JPG or PNG (max 2.5 MB)',
    accept: 'application/pdf,image/*',
  },
  {
    type: 'form21',
    label: 'Form 21 / 21B Drug Licence',
    labelHi: 'फॉर्म 21 / 21B ड्रग लाइसेंस',
    hint: 'PDF, JPG or PNG (max 2.5 MB)',
    accept: 'application/pdf,image/*',
  },
  {
    type: 'uppc_cert',
    label: 'UPPC Registration Certificate',
    labelHi: 'UPPC पंजीकरण प्रमाणपत्र',
    hint: 'PDF, JPG or PNG (max 2.5 MB)',
    accept: 'application/pdf,image/*',
  },
  {
    type: 'pharmacist_photo',
    label: 'Pharmacist Passport Photo',
    labelHi: 'फार्मासिस्ट पासपोर्ट फोटो',
    hint: 'Clear JPG or PNG (max 2.5 MB)',
    accept: 'image/*',
  },
]

export function DocumentVaultSection({
  documents,
  lang,
  onUpload,
  onDelete,
}: DocumentVaultSectionProps) {
  const [busyType, setBusyType] = useState<string | null>(null)
  const [error, setError] = useState('')

  const handleFile = (docType: PharmacyDocument['docType'], e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    if (file.size > 2.5 * 1024 * 1024) {
      setError('File must be smaller than 2.5 MB.')
      return
    }
    setBusyType(docType)
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          await onUpload({
            docType,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            dataUrl: reader.result,
          })
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed')
      } finally {
        setBusyType(null)
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <FileCheck2 className="h-5 w-5 text-teal-600" />
            {lang === 'hi'
              ? 'वेरिफ़ाइड डॉक्यूमेंट वॉल्ट (लाइसेंस PDF एवं UPPC प्रमाणपत्र)'
              : 'Verified Document Vault (Licence PDFs & Framed Copies)'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {lang === 'hi'
              ? 'अपलोड किए गए दस्तावेज़ आपके सार्वजनिक QR पेज पर ड्रग इंस्पेक्टर के सत्यापन हेतु सुरक्षित रूप से उपलब्ध रहते हैं।'
              : 'Uploaded PDFs and photos are stored securely in the cloud and viewable by Drug Inspectors right on your live QR page.'}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-3 py-1 font-mono text-[11px] font-bold text-teal-900 ring-1 ring-teal-200">
          {documents.length} / 4 Uploaded
        </span>
      </div>

      {error ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
          {error}
        </p>
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {DOC_SLOTS.map((slot) => {
          const existing = documents.find((d) => d.docType === slot.type)
          const busy = busyType === slot.type
          return (
            <div
              key={slot.type}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                existing
                  ? 'border-emerald-300 bg-emerald-50/50'
                  : 'border-dashed border-slate-300 bg-slate-50/60 hover:border-teal-400'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'hi' ? slot.labelHi : slot.label}
                  </span>
                  {existing ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : null}
                </div>
                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {existing ? existing.fileName : slot.hint}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-800">
                  <FileUp className="h-3.5 w-3.5" />
                  {busy ? 'Uploading...' : existing ? 'Replace' : 'Upload'}
                  <input
                    type="file"
                    accept={slot.accept}
                    className="hidden"
                    disabled={busy}
                    onChange={(e) => handleFile(slot.type, e)}
                  />
                </label>

                {existing?.viewUrl ? (
                  <a
                    href={`${API_BASE}${existing.viewUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                  >
                    View
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}

                {existing ? (
                  <button
                    type="button"
                    onClick={() => void onDelete(existing.id)}
                    aria-label={`Remove ${slot.label}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
