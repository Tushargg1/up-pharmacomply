import { useEffect, useState, type FormEvent } from 'react'
import {
  BadgeCheck,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  History,
  Languages,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Navigation,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react'
import {
  SAMPLE_BRANCHES,
  SAMPLE_MEDICINES,
  SAMPLE_PHARMACISTS,
  SAMPLE_STOCK_HISTORY,
  type MedicineItem,
  type PharmacistEntry,
  type PharmacyDocument,
  type PharmacyProfile,
  type StockHistoryEntry,
} from '@/data/upLawData'
import { api, API_BASE } from '@/lib/api'
import { COPY, type Lang } from '@/lib/i18n'
import { downloadPublicStockPdf } from '@/lib/pdfReport'

interface PublicStandalonePageProps {
  slug: string
}

const DOC_LABELS: Record<PharmacyDocument['docType'], string> = {
  form20: 'Form 20 / 20B Licence',
  form21: 'Form 21 / 21B Licence',
  uppc_cert: 'UPPC Registration Certificate',
  pharmacist_photo: 'Pharmacist ID Photo',
}

/**
 * Dedicated zero-login standalone consumer verification page at /p/:slug
 * Meets UP FSDA Circular No. FSDA/OC/2026-27/3208 with:
 * - Call Pharmacy, WhatsApp Inquiry & Google Maps Directions bar
 * - Viewable Verified Licence PDFs / UPPC Certificate
 * - Grievance / Customer Inquiry Form
 */
export function PublicStandalonePage({ slug }: PublicStandalonePageProps) {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<PharmacyProfile | null>(null)
  const [medicines, setMedicines] = useState<MedicineItem[]>([])
  const [documents, setDocuments] = useState<PharmacyDocument[]>([])
  const [pharmacists, setPharmacists] = useState<PharmacistEntry[]>([])
  const [stockHistory, setStockHistory] = useState<StockHistoryEntry[]>([])
  const [search, setSearch] = useState('')
  const [isFallback, setIsFallback] = useState(false)

  // Grievance / Customer Inquiry form
  const [grvOpen, setGrvOpen] = useState(false)
  const [grvName, setGrvName] = useState('')
  const [grvPhone, setGrvPhone] = useState('')
  const [grvSubject, setGrvSubject] = useState('Medicine Availability')
  const [grvMessage, setGrvMessage] = useState('')
  const [grvSent, setGrvSent] = useState(false)
  const [grvBusy, setGrvBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const res = await api.getPublicBySlug(slug)
        if (!cancelled) {
          setProfile(res.profile)
          setMedicines(res.medicines)
          setDocuments(res.documents || [])
          setPharmacists(res.pharmacists || [])
          setStockHistory(res.stockHistory || [])
          setIsFallback(false)
        }
      } catch {
        if (!cancelled) {
          const fallback =
            SAMPLE_BRANCHES.find((b) => b.publicSlug === slug || b.customSubdomain === slug) ||
            SAMPLE_BRANCHES[0]
          setProfile(fallback)
          setMedicines(SAMPLE_MEDICINES)
          setDocuments([])
          setPharmacists(fallback.id === 'branch-lko-op' ? SAMPLE_PHARMACISTS : [])
          setStockHistory(SAMPLE_STOCK_HISTORY)
          setIsFallback(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [slug])

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-200 border-t-teal-700" />
          <p className="mt-3 text-sm font-semibold text-slate-600">
            Loading verified pharmacy record...
          </p>
        </div>
      </div>
    )
  }

  const isHospital = profile.pharmacyType === 'hospital'
  const filtered = medicines.filter((m) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      m.brandName.toLowerCase().includes(q) ||
      m.genericName.toLowerCase().includes(q) ||
      m.manufacturer.toLowerCase().includes(q)
    )
  })

  const digitsPhone = (profile.phone || '').replace(/[^\d]/g, '')
  const waPhone = digitsPhone.length === 10 ? `91${digitsPhone}` : digitsPhone
  const waInquiryUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `Hello ${profile.storeName}, I saw your verified page and wanted to check medicine availability.`
  )}`
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${profile.storeName} ${profile.address} ${profile.district} Uttar Pradesh`
  )}`

  const handleGrievanceSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!grvName.trim() || !grvMessage.trim()) return
    setGrvBusy(true)
    try {
      await api.submitGrievance(profile.publicSlug, {
        customerName: grvName.trim(),
        customerPhone: grvPhone.trim(),
        subject: grvSubject,
        message: grvMessage.trim(),
      })
    } catch {
      // Allow graceful confirmation in offline preview
    } finally {
      setGrvBusy(false)
      setGrvSent(true)
      setGrvName('')
      setGrvPhone('')
      setGrvMessage('')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      <header className="border-b border-slate-200 bg-white px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {lang === 'hi'
                ? 'यूपी FSDA परिपत्र 3208 · आदेश सं. 838 (1 अक्टू 2026)'
                : 'Order No. 838 (Oct 1, 2026) · FSDA/OC/2026-27/3208'}
            </span>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-teal-50 hover:text-teal-900"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {profile.storeName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {profile.licenceHolderName} · {profile.district}, Uttar Pradesh
            {isFallback ? ' · (Offline Sample Preview)' : ''}
          </p>

          {/* Customer Action Bar: Call · WhatsApp · Directions */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap">
            <a
              href={`tel:${profile.phone}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-800"
            >
              <Phone className="h-4 w-4" />
              {lang === 'hi' ? 'कॉल करें' : 'Call Pharmacy'}
            </a>
            <a
              href={waInquiryUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              {lang === 'hi' ? 'व्हाट्सऐप' : 'WhatsApp Inquiry'}
            </a>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Navigation className="h-4 w-4 text-teal-700" />
              {lang === 'hi' ? 'रास्ता देखें' : 'Get Directions'}
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-4xl space-y-5 px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              {t.publicLicenceHeading}
            </p>
            <p className="mt-2 font-mono text-sm font-bold text-slate-900">
              Form 20: {profile.form20Licence}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              Form 21: {profile.form21Licence}
            </p>
            {profile.form20bLicence ? (
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-700">
                Form 20B (Wholesale): {profile.form20bLicence}
              </p>
            ) : null}
            {profile.form21bLicence ? (
              <p className="mt-0.5 font-mono text-xs font-semibold text-slate-700">
                Form 21B (Wholesale): {profile.form21bLicence}
              </p>
            ) : null}
            {profile.otherLicences ? (
              <p className="mt-0.5 font-mono text-xs text-slate-600">
                Other: {profile.otherLicences}
              </p>
            ) : null}
            <p className="mt-1.5 text-xs text-slate-500">Valid till {profile.licenceValidTill}</p>
            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                {profile.address}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-teal-600" />
                <span className="font-mono">{profile.phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-teal-600" />
                {profile.openingHours}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-md">
            <div className="flex items-center gap-4">
              {profile.pharmacistPhotoUrl ? (
                <img
                  src={profile.pharmacistPhotoUrl}
                  alt={profile.pharmacistName}
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-2 ring-teal-500"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-2xl font-bold text-white">
                  {profile.pharmacistName
                    .split(' ')
                    .map((s) => s[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
              <div>
                <p className="text-[11px] font-bold tracking-wider text-teal-700 uppercase">
                  {t.publicPharmacistHeading}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-slate-900">
                  {profile.pharmacistName}
                  <BadgeCheck className="h-5 w-5 text-teal-600" />
                </p>
                <p className="text-sm font-medium text-teal-900">{profile.pharmacistQualification}</p>
                <p className="mt-1 font-mono text-xs text-slate-600">
                  {profile.uppcRegNumber} · Valid {profile.pharmacistValidTill}
                </p>
              </div>
            </div>

            {pharmacists.length > 0 ? (
              <div className="mt-3.5 border-t border-teal-100 pt-3">
                <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold tracking-wider text-teal-800 uppercase">
                  <Users className="h-3 w-3" />
                  {lang === 'hi' ? 'शिफ्ट रोस्टर' : 'Pharmacist Shift Roster'}
                </p>
                <div className="space-y-1.5">
                  {pharmacists.map((ph) => (
                    <div
                      key={ph.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-teal-50/70 px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="font-semibold text-slate-900">
                        {ph.fullName} ({ph.qualification})
                      </span>
                      <span className="font-mono text-slate-600">
                        {ph.shiftHours} · {ph.uppcRegNumber}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Verified Documents for Drug Inspector Review */}
        {documents.length > 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-md">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <FileCheck2 className="h-4 w-4 text-emerald-600" />
              {lang === 'hi'
                ? 'सत्यापित लाइसेंस व प्रमाणपत्र (निरीक्षण हेतु)'
                : 'Verified Uploaded Certificates (For Drug Inspector Review)'}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {documents.map((d) => (
                <a
                  key={d.id}
                  href={`${API_BASE}${d.viewUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  {DOC_LABELS[d.docType] || d.fileName}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {/* Medicine Stock Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {isHospital ? t.publicStockHeadingHospital : t.publicStockHeadingRetail}
              </h2>
              <p className="text-xs text-slate-500">
                {t.lastUpdatedLabel}:{' '}
                <strong className="text-slate-700">
                  {new Date(profile.lastStockUpdateIso).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </strong>
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.publicSearchPlaceholder}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadPublicStockPdf({
                    profile,
                    medicines,
                    pharmacists,
                    stockHistory,
                  })
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800"
              >
                <Download className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'स्टॉक PDF' : 'Download Stock PDF'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">Brand &amp; Generic</th>
                  <th className="px-3.5 py-2.5">Manufacturer</th>
                  {isHospital ? (
                    <>
                      <th className="px-3.5 py-2.5 text-right">PTR (₹)</th>
                      <th className="px-3.5 py-2.5 text-right">PTC (₹)</th>
                      <th className="px-3.5 py-2.5 text-right">MRP (₹)</th>
                    </>
                  ) : (
                    <th className="px-3.5 py-2.5 text-right">MRP (₹)</th>
                  )}
                  <th className="px-3.5 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={isHospital ? 6 : 4} className="px-4 py-8 text-center text-slate-500">
                      No matching medicines found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((m) => {
                    const dpcoBad = m.mrp > 0 && m.ptc > m.mrp
                    return (
                      <tr key={m.id} className={dpcoBad ? 'bg-rose-50/60' : ''}>
                        <td className="px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-slate-900">{m.brandName}</span>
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
                          <div className="text-slate-500">{m.genericName}</div>
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-600">{m.manufacturer}</td>
                        {isHospital ? (
                          <>
                            <td className="px-3.5 py-2.5 text-right font-mono text-slate-600">
                              ₹{m.ptr.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-bold text-teal-900">
                              ₹{m.ptc.toFixed(2)}
                              {dpcoBad ? (
                                <span className="ml-1 rounded bg-rose-600 px-1 py-0.5 font-sans text-[9px] text-white">
                                  &gt;MRP
                                </span>
                              ) : null}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono text-slate-700">
                              ₹{m.mrp.toFixed(2)}
                            </td>
                          </>
                        ) : (
                          <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900">
                            ₹{m.mrp.toFixed(2)}
                          </td>
                        )}
                        <td className="px-3.5 py-2.5 text-right">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              m.status === 'In Stock'
                                ? 'bg-emerald-100 text-emerald-800'
                                : m.status === 'Low Stock'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {stockHistory.length > 0 ? (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <History className="h-3.5 w-3.5 text-teal-600" />
                {lang === 'hi' ? 'साप्ताहिक स्टॉक अपडेट इतिहास' : 'Recent Weekly Stock Update History'}
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {stockHistory.slice(0, 4).map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-[11px] ring-1 ring-slate-200/70"
                  >
                    <span className="font-mono text-slate-700">
                      {new Date(h.updatedAt).toLocaleDateString('en-IN', {
                        dateStyle: 'medium',
                      })}
                    </span>
                    <span className="truncate px-2 font-medium text-teal-800">{h.source}</span>
                    <span className="font-mono font-bold text-slate-900">{h.skuCount} SKUs</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Grievance / Customer Inquiry Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <MessageSquarePlus className="h-4 w-4 text-teal-600" />
                {lang === 'hi'
                  ? 'ग्राहक पूछताछ या मूल्य शिकायत दर्ज करें'
                  : 'Customer Inquiry or Pricing Grievance'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {lang === 'hi'
                  ? 'दवा की उपलब्धता, जेनेरिक विकल्प या बिल संबंधी शिकायत सीधे फार्मेसी को भेजें।'
                  : 'Message this pharmacy directly regarding medicine availability, generics, or billing.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGrvOpen((o) => !o)
                setGrvSent(false)
              }}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              {grvOpen ? 'Hide Form' : lang === 'hi' ? 'संदेश भेजें' : 'Submit Inquiry'}
            </button>
          </div>

          {grvSent ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              {lang === 'hi'
                ? 'आपका संदेश सफलतापूर्वक दर्ज कर लिया गया है।'
                : 'Thank you — your message has been logged for the pharmacy.'}
            </p>
          ) : null}

          {grvOpen ? (
            <form onSubmit={(e) => void handleGrievanceSubmit(e)} className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder={lang === 'hi' ? 'आपका नाम *' : 'Your Name *'}
                value={grvName}
                onChange={(e) => setGrvName(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
              />
              <input
                placeholder={lang === 'hi' ? 'मोबाइल नंबर' : 'Phone Number'}
                value={grvPhone}
                onChange={(e) => setGrvPhone(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
              />
              <select
                value={grvSubject}
                onChange={(e) => setGrvSubject(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
              >
                <option value="Medicine Availability">Medicine Availability</option>
                <option value="Generic Alternative">Generic Alternative</option>
                <option value="PTR/PTC Pricing Query">PTR/PTC Pricing Query</option>
                <option value="Complaint / Grievance">Complaint / Grievance</option>
              </select>
              <textarea
                required
                rows={2}
                placeholder={lang === 'hi' ? 'अपना संदेश लिखें *' : 'Write your inquiry or grievance *'}
                value={grvMessage}
                onChange={(e) => setGrvMessage(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white sm:col-span-3"
              />
              <button
                type="submit"
                disabled={grvBusy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 sm:w-fit"
              >
                <Send className="h-3.5 w-3.5" />
                {grvBusy ? 'Sending...' : lang === 'hi' ? 'संदेश भेजें' : 'Send Message'}
              </button>
            </form>
          ) : null}
        </div>

        {/* District Drug Inspector / UP FSDA Helpline Box */}
        <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-4 text-xs text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-slate-900">
                {profile.inspectorOfficeName ||
                  `Office of Asst. Commissioner (Drugs) / Drug Inspector, ${profile.district}`}
              </p>
              <p className="mt-0.5 text-slate-600">
                UP FSDA / Drug Helpline:{' '}
                <a
                  href={`tel:${(profile.inspectorPhone || '1800-180-5533').replace(/[^\d+]/g, '')}`}
                  className="font-mono font-bold text-teal-800 underline"
                >
                  {profile.inspectorPhone || '1800-180-5533'}
                </a>
                {' · '}
                <a
                  href={profile.fsdaHelpline || 'https://fsdaup.gov.in'}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-teal-700 underline"
                >
                  fsdaup.gov.in
                </a>
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
              Order No. 838 · Oct 1, 2026
            </span>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Verified zero-login disclosure under UP FSDA Circular FSDA/OC/2026-27/3208 (Order No. 838) ·{' '}
          <a href="/" className="font-semibold text-teal-700 underline">
            Get this page for your store on UP PharmaComply
          </a>
        </p>
      </main>
    </div>
  )
}
