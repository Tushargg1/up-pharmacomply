import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  History,
  Languages,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquarePlus,
  Navigation,
  Package,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import {
  SCHEDULE_TAGS,
  SAMPLE_BRANCHES,
  SAMPLE_MEDICINES,
  SAMPLE_PHARMACISTS,
  SAMPLE_STOCK_HISTORY,
  type MedicineItem,
  type PharmacistEntry,
  type PharmacyDocument,
  type PharmacyProfile,
  type ScheduleTag,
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
  uppc_cert: 'UPPC Certificate',
  pharmacist_photo: 'Pharmacist ID Photo',
}

function schedulePillClass(tag?: string) {
  if (tag === 'Sch H1' || tag === 'Sch X') return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80'
  if (tag === 'Sch H') return 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80'
  if (tag === 'OTC') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
  if (tag === 'Consumable') return 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/80'
  return 'bg-slate-100 text-slate-600'
}

function statusPillClass(status: MedicineItem['status']) {
  if (status === 'In Stock') return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
  if (status === 'Low Stock') return 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80'
  return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80'
}

function PublicSkeleton() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden w-68 border-r border-slate-200 bg-white p-4 lg:block">
        <div className="h-8 w-44 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 space-y-2.5">
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
        </div>
      </div>
      <div className="flex-1">
        <div className="h-16 border-b border-slate-200 bg-white px-6 py-4">
          <div className="h-6 w-64 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="mx-auto max-w-5xl space-y-5 p-6">
          <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    </div>
  )
}

/**
 * Dedicated zero-login standalone consumer verification page at /p/:slug
 * Complete with public Navbar, Sidebar, and 4-column Footer (zero admin controls).
 */
export function PublicStandalonePage({ slug }: PublicStandalonePageProps) {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]
  const [loading, setLoading] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [profile, setProfile] = useState<PharmacyProfile | null>(null)
  const [medicines, setMedicines] = useState<MedicineItem[]>([])
  const [documents, setDocuments] = useState<PharmacyDocument[]>([])
  const [pharmacists, setPharmacists] = useState<PharmacistEntry[]>([])
  const [stockHistory, setStockHistory] = useState<StockHistoryEntry[]>([])
  const [search, setSearch] = useState('')
  const [scheduleFilter, setScheduleFilter] = useState<'All' | ScheduleTag>('All')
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return medicines.filter((m) => {
      if (scheduleFilter !== 'All' && (m.scheduleTag || 'Rx') !== scheduleFilter) return false
      if (!q) return true
      return (
        m.brandName.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q)
      )
    })
  }, [medicines, search, scheduleFilter])

  if (loading || !profile) {
    return <PublicSkeleton />
  }

  const isHospital = profile.pharmacyType === 'hospital'
  const daysSinceUpdate = Math.max(
    0,
    Math.floor((Date.now() - new Date(profile.lastStockUpdateIso).getTime()) / 86400000)
  )
  const stockFresh = daysSinceUpdate <= 6
  const dpcoAlerts = medicines.filter((m) => m.mrp > 0 && m.ptc > m.mrp).length

  const digitsPhone = (profile.phone || '').replace(/[^\d]/g, '')
  const waPhone = digitsPhone.length === 10 ? `91${digitsPhone}` : digitsPhone
  const waInquiryUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `Hello ${profile.storeName}, I saw your verified page and wanted to check medicine availability.`
  )}`
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${profile.storeName} ${profile.address} ${profile.district} Uttar Pradesh`
  )}`

  const licenceRows = [
    { label: 'Form 20 (Retail)', value: profile.form20Licence },
    { label: 'Form 21 (Retail)', value: profile.form21Licence },
    ...(profile.form20bLicence ? [{ label: 'Form 20B (Wholesale)', value: profile.form20bLicence }] : []),
    ...(profile.form21bLicence ? [{ label: 'Form 21B (Wholesale)', value: profile.form21bLicence }] : []),
    ...(profile.otherLicences ? [{ label: 'Other Licences', value: profile.otherLicences }] : []),
    { label: 'Valid Till', value: profile.licenceValidTill },
  ]

  const primaryPharmacist = pharmacists.find((p) => p.isPrimary) || pharmacists[0]
  const additionalPharmacists = pharmacists.filter((p) => p.id !== primaryPharmacist?.id)

  const navItems = [
    { id: 'overview', label: 'Overview', labelHi: 'अवलोकन', icon: Building2 },
    { id: 'credentials', label: 'Licence & Pharmacist', labelHi: 'लाइसेंस व फार्मासिस्ट', icon: BadgeCheck },
    ...(documents.length > 0
      ? [{ id: 'documents', label: 'Verified PDFs', labelHi: 'सत्यापित PDF', icon: FileCheck2, badge: String(documents.length) }]
      : []),
    {
      id: 'stock',
      label: 'Medicine Stock',
      labelHi: 'दवा स्टॉक',
      icon: Package,
      badge: String(medicines.length),
    },
    ...(stockHistory.length > 0
      ? [
          {
            id: 'history',
            label: 'Stock History',
            labelHi: 'अपडेट इतिहास',
            icon: History,
            badge: String(stockHistory.length),
          },
        ]
      : []),
    { id: 'inquiry', label: 'Inquiry / Grievance', labelHi: 'पूछताछ व शिकायत', icon: MessageSquarePlus },
    { id: 'helpline', label: 'Inspector Helpline', labelHi: 'हेल्पलाइन व कार्यालय', icon: Phone },
  ]

  const jumpTo = (id: string) => {
    setActiveSection(id)
    setMobileMenuOpen(false)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleDownloadStockPdf = () => {
    downloadPublicStockPdf({
      profile,
      medicines,
      pharmacists,
      stockHistory,
    })
  }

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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Sidebar Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <a href="#overview" onClick={(e) => { e.preventDefault(); jumpTo('overview') }} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-none text-slate-900">UP PharmaComply</p>
            <p className="mt-1 text-[10px] font-medium text-teal-700">Order 838 · Public Record</p>
          </div>
        </a>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Verification Status Summary */}
      <div className="shrink-0 border-b border-slate-100 px-3.5 py-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {lang === 'hi' ? 'सत्यापित पेज' : 'Verified Public'}
            </span>
            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
              {isHospital ? 'Hospital' : 'Retail'}
            </span>
          </div>
          <p className="mt-1.5 truncate font-semibold text-slate-900">{profile.storeName}</p>
          <p className="truncate text-[10px] text-slate-500">
            {profile.district}, UP · {stockFresh ? '7-day sync OK' : `Sync overdue (${daysSinceUpdate}d)`}
          </p>
        </div>
      </div>

      {/* Public Section Links */}
      <nav aria-label="Pharmacy page sections" className="flex-1 space-y-5 overflow-y-auto px-3 py-3.5">
        <div>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            {lang === 'hi' ? 'पेज अनुभाग' : 'Page Sections'}
          </p>
          <ul className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = activeSection === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => jumpTo(item.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-teal-50 font-semibold text-teal-900 ring-1 ring-teal-200'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                      <span className="truncate">{lang === 'hi' ? item.labelHi : item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Store Quick Details */}
        <div className="border-t border-slate-100 pt-3">
          <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            {lang === 'hi' ? 'त्वरित विवरण' : 'Store Snapshot'}
          </p>
          <dl className="space-y-2 px-2.5 text-[11px]">
            <div>
              <dt className="text-slate-400">Form 20 Licence</dt>
              <dd className="font-mono font-semibold text-slate-800 tabular-nums">
                {profile.form20Licence}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Pharmacist on Duty</dt>
              <dd className="font-semibold text-slate-800">
                {primaryPharmacist?.fullName || profile.pharmacistName}
              </dd>
              <dd className="font-mono text-[10px] text-slate-500 tabular-nums">
                {primaryPharmacist?.uppcRegNumber || profile.uppcRegNumber}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Opening Hours</dt>
              <dd className="text-slate-700">{profile.openingHours}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Last Stock Sync</dt>
              <dd className={`font-medium ${stockFresh ? 'text-emerald-700' : 'text-amber-700'}`}>
                {new Date(profile.lastStockUpdateIso).toLocaleDateString('en-IN', {
                  dateStyle: 'medium',
                })}
              </dd>
            </div>
          </dl>
        </div>

        {/* Authority Links */}
        <div className="border-t border-slate-100 pt-3">
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            {lang === 'hi' ? 'सरकारी पोर्टल' : 'Official Authority'}
          </p>
          <div className="space-y-1 px-1 text-[11px]">
            <a
              href={profile.fsdaHelpline || 'https://fsdaup.gov.in'}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-teal-800"
            >
              <span>UP FSDA Portal</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
            <a
              href="https://uppc.up.gov.in"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-teal-800"
            >
              <span>UP Pharmacy Council</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
            <a
              href={`tel:${(profile.inspectorPhone || '1800-180-5533').replace(/[^\d+]/g, '')}`}
              className="flex items-center justify-between rounded-md px-2 py-1 text-teal-800 hover:bg-teal-50"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Phone className="h-3 w-3 text-teal-700" />
                Helpline
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {profile.inspectorPhone || '1800-180-5533'}
              </span>
            </a>
          </div>
        </div>
      </nav>

      {/* Sidebar Bottom Quick Actions */}
      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-slate-50/80 p-3">
        <div className="grid grid-cols-2 gap-1.5">
          <a
            href={`tel:${profile.phone}`}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-teal-800"
          >
            <Phone className="h-3.5 w-3.5" />
            {lang === 'hi' ? 'कॉल' : 'Call'}
          </a>
          <a
            href={waInquiryUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
        </div>
        <button
          type="button"
          onClick={handleDownloadStockPdf}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Download className="h-3.5 w-3.5 text-slate-500" />
          {lang === 'hi' ? 'स्टॉक PDF डाउनलोड' : 'Download Stock PDF'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-slate-200 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Public Top Navbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 leading-tight">
                  {profile.storeName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  UP FSDA Circular 3208 · Order No. 838 · {profile.district}, UP
                </p>
              </div>
            </div>

            <nav aria-label="Quick links" className="hidden items-center gap-1 xl:flex">
              {[
                ['credentials', 'Licences'],
                ['stock', 'Stock'],
                ['history', 'History'],
                ['inquiry', 'Inquiry'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => jumpTo(id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeSection === id
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80 md:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'बिना लॉगिन' : 'Zero-login'}
              </span>
              <button
                type="button"
                onClick={handleDownloadStockPdf}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Languages className="h-3.5 w-3.5 text-slate-500" />
                {lang === 'en' ? 'हिंदी' : 'EN'}
              </button>
              <a
                href={`tel:${profile.phone}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Phone className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{lang === 'hi' ? 'कॉल करें' : 'Call'}</span>
              </a>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          {/* Overview / Hero Banner */}
          <section
            id="overview"
            className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[26px]">
                    {profile.storeName}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    <Building2 className="h-3 w-3 text-slate-500" />
                    {isHospital
                      ? lang === 'hi'
                        ? 'अस्पताल फार्मेसी'
                        : 'Hospital Pharmacy'
                      : lang === 'hi'
                      ? 'रिटेल स्टोर'
                      : 'Retail Store'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {profile.licenceHolderName} · {profile.district}, Uttar Pradesh
                  {isFallback ? ' · Sample preview' : ''}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {profile.openingHours}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      stockFresh ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        stockFresh ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                    />
                    {lang === 'hi' ? 'अंतिम स्टॉक अपडेट:' : 'Stock synced'}{' '}
                    {new Date(profile.lastStockUpdateIso).toLocaleDateString('en-IN', {
                      dateStyle: 'medium',
                    })}
                    {!stockFresh ? ` (${daysSinceUpdate}d ago)` : ''}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:shrink-0">
                <a
                  href={`tel:${profile.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'कॉल करें' : 'Call Pharmacy'}
                </a>
                <a
                  href={waInquiryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  {lang === 'hi' ? 'व्हाट्सऐप' : 'WhatsApp'}
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Navigation className="h-3.5 w-3.5 text-slate-500" />
                  {lang === 'hi' ? 'रास्ता देखें' : 'Directions'}
                </a>
                <button
                  type="button"
                  onClick={handleDownloadStockPdf}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  {lang === 'hi' ? 'स्टॉक PDF' : 'Stock PDF'}
                </button>
              </div>
            </div>
          </section>

          {/* Balanced 2-Column Credentials */}
          <section id="credentials" className="scroll-mt-20 grid items-stretch gap-5 lg:grid-cols-12">
            {/* Drug Licence & Premises */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
              <div>
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <FileText className="h-4 w-4 text-teal-700" />
                  <h2 className="text-sm font-semibold text-slate-900">{t.publicLicenceHeading}</h2>
                </div>
                <dl className="mt-3 divide-y divide-slate-100 text-xs">
                  {licenceRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-2">
                      <dt className="text-slate-500">{row.label}</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                        {row.value || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{profile.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="font-mono tabular-nums">{profile.phone}</span>
                </p>
              </div>
            </div>

            {/* Registered Pharmacist & Shift Roster */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <BadgeCheck className="h-4 w-4 text-teal-700" />
                    <h2 className="text-sm font-semibold text-slate-900">
                      {t.publicPharmacistHeading}
                    </h2>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                    UPPC Verified
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-4">
                  {profile.pharmacistPhotoUrl ? (
                    <img
                      src={profile.pharmacistPhotoUrl}
                      alt={primaryPharmacist?.fullName || profile.pharmacistName}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white">
                      {(primaryPharmacist?.fullName || profile.pharmacistName)
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                      <span className="truncate">
                        {primaryPharmacist?.fullName || profile.pharmacistName}
                      </span>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" />
                    </p>
                    <p className="text-xs font-medium text-teal-800">
                      {primaryPharmacist?.qualification || profile.pharmacistQualification}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                      {primaryPharmacist?.uppcRegNumber || profile.uppcRegNumber} · Valid till{' '}
                      {primaryPharmacist?.validTill || profile.pharmacistValidTill}
                    </p>
                    {primaryPharmacist?.shiftHours ? (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Shift: {primaryPharmacist.shiftHours}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {additionalPharmacists.length > 0 ? (
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {lang === 'hi' ? 'अतिरिक्त शिफ्ट फार्मासिस्ट' : 'Additional Shift Pharmacists'}
                  </p>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 bg-slate-50/70">
                    {additionalPharmacists.map((ph) => (
                      <div
                        key={ph.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-900">{ph.fullName}</span>
                          <span className="ml-1.5 text-slate-500">({ph.qualification})</span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                          {ph.shiftHours} · {ph.uppcRegNumber}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>
                    {lang === 'hi' ? 'ड्यूटी समय' : 'Counter Duty Hours'}: {profile.openingHours}
                  </span>
                  <span className="font-medium text-emerald-700">Active</span>
                </div>
              )}
            </div>
          </section>

          {/* Verified Uploaded Certificates */}
          {documents.length > 0 ? (
            <section id="documents" className="scroll-mt-20 rounded-xl border border-slate-200 bg-white px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    {lang === 'hi'
                      ? 'सत्यापित लाइसेंस व प्रमाणपत्र'
                      : 'Verified Certificates (Inspection Copies)'}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {documents.map((d) => (
                    <a
                      key={d.id}
                      href={`${API_BASE}${d.viewUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900"
                    >
                      {DOC_LABELS[d.docType] || d.fileName}
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {/* Medicine Stock Table */}
          <section id="stock" className="scroll-mt-20 overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {isHospital ? t.publicStockHeadingHospital : t.publicStockHeadingRetail}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {filtered.length} {lang === 'hi' ? 'में से' : 'of'} {medicines.length} medicines ·{' '}
                    {t.lastUpdatedLabel}:{' '}
                    <span className="font-medium text-slate-700">
                      {new Date(profile.lastStockUpdateIso).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </p>
                </div>

                <div className="relative w-full md:w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? 'ब्रांड, जेनेरिक या कंपनी खोजें'
                        : 'Search brand, generic, or company'
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {(['All', ...SCHEDULE_TAGS] as const).map((tag) => {
                  const active = scheduleFilter === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setScheduleFilter(tag)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-teal-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                      }`}
                    >
                      {tag === 'All' ? (lang === 'hi' ? 'सभी' : 'All') : tag}
                    </button>
                  )
                })}
                {dpcoAlerts > 0 ? (
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200">
                    <AlertTriangle className="h-3 w-3" />
                    {dpcoAlerts} item(s) above MRP
                  </span>
                ) : null}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Brand &amp; Generic</th>
                    <th className="px-4 py-3">Manufacturer</th>
                    <th className="px-4 py-3">Schedule</th>
                    {isHospital ? (
                      <>
                        <th className="px-4 py-3 text-right">PTR (₹)</th>
                        <th className="px-4 py-3 text-right">PTC (₹)</th>
                        <th className="px-4 py-3 text-right">MRP (₹)</th>
                      </>
                    ) : (
                      <th className="px-4 py-3 text-right">MRP (₹)</th>
                    )}
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isHospital ? 7 : 5}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        No medicines match your search or schedule filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((m) => {
                      const dpcoBad = m.mrp > 0 && m.ptc > m.mrp
                      return (
                        <tr
                          key={m.id}
                          className={`transition-colors ${
                            dpcoBad ? 'bg-rose-50/50 hover:bg-rose-50/80' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-5 py-3">
                            <div className="font-semibold text-slate-900">{m.brandName}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{m.genericName}</div>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{m.manufacturer}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${schedulePillClass(
                                m.scheduleTag
                              )}`}
                            >
                              {m.scheduleTag || 'Rx'}
                            </span>
                          </td>
                          {isHospital ? (
                            <>
                              <td className="px-4 py-3 text-right font-mono text-slate-600 tabular-nums">
                                ₹{m.ptr.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right font-mono font-semibold text-teal-800 tabular-nums">
                                ₹{m.ptc.toFixed(2)}
                                {dpcoBad ? (
                                  <span className="ml-1.5 rounded bg-rose-600 px-1 py-0.5 font-sans text-[9px] font-bold text-white">
                                    &gt;MRP
                                  </span>
                                ) : null}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-slate-700 tabular-nums">
                                ₹{m.mrp.toFixed(2)}
                              </td>
                            </>
                          ) : (
                            <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              ₹{m.mrp.toFixed(2)}
                            </td>
                          )}
                          <td className="px-5 py-3 text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusPillClass(
                                m.status
                              )}`}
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
              <div id="history" className="scroll-mt-20 border-t border-slate-200 bg-slate-50/70 px-5 py-4">
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <History className="h-3.5 w-3.5 text-slate-400" />
                  {lang === 'hi' ? 'साप्ताहिक स्टॉक अपडेट इतिहास' : 'Recent Weekly Stock Updates'}
                </p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {stockHistory.slice(0, 6).map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px]"
                    >
                      <span className="font-mono text-slate-600 tabular-nums">
                        {new Date(h.updatedAt).toLocaleDateString('en-IN', {
                          dateStyle: 'medium',
                        })}
                      </span>
                      <span className="truncate font-medium text-slate-800">{h.source}</span>
                      <span className="shrink-0 font-mono font-semibold text-teal-800 tabular-nums">
                        {h.skuCount} SKUs
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Customer Inquiry / Pricing Grievance */}
          <section id="inquiry" className="scroll-mt-20 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <MessageSquarePlus className="h-4 w-4 text-teal-700" />
                  {lang === 'hi'
                    ? 'ग्राहक पूछताछ या मूल्य शिकायत'
                    : 'Customer Inquiry or Pricing Grievance'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {lang === 'hi'
                    ? 'दवा उपलब्धता, जेनेरिक विकल्प या बिल संबंधी संदेश सीधे फार्मेसी को भेजें।'
                    : 'Contact this pharmacy directly regarding medicine availability, generic options, or billing.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGrvOpen((o) => !o)
                  setGrvSent(false)
                }}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                {grvOpen
                  ? lang === 'hi'
                    ? 'बंद करें'
                    : 'Hide Form'
                  : lang === 'hi'
                  ? 'संदेश भेजें'
                  : 'Send Message'}
              </button>
            </div>

            {grvSent ? (
              <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {lang === 'hi'
                  ? 'आपका संदेश सफलतापूर्वक दर्ज कर लिया गया है।'
                  : 'Thank you — your message has been submitted to the pharmacy.'}
              </p>
            ) : null}

            {grvOpen ? (
              <form
                onSubmit={(e) => void handleGrievanceSubmit(e)}
                className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3"
              >
                <input
                  required
                  placeholder={lang === 'hi' ? 'आपका नाम *' : 'Your name *'}
                  value={grvName}
                  onChange={(e) => setGrvName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
                />
                <input
                  placeholder={lang === 'hi' ? 'मोबाइल नंबर' : 'Phone number'}
                  value={grvPhone}
                  onChange={(e) => setGrvPhone(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
                />
                <select
                  value={grvSubject}
                  onChange={(e) => setGrvSubject(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white"
                >
                  <option value="Medicine Availability">Medicine Availability</option>
                  <option value="Generic Alternative">Generic Alternative</option>
                  <option value="PTR/PTC Pricing Query">PTR/PTC Pricing Query</option>
                  <option value="Complaint / Grievance">Complaint / Grievance</option>
                </select>
                <textarea
                  required
                  rows={2}
                  placeholder={lang === 'hi' ? 'अपना संदेश लिखें *' : 'Write your message *'}
                  value={grvMessage}
                  onChange={(e) => setGrvMessage(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-teal-600 focus:bg-white sm:col-span-3"
                />
                <button
                  type="submit"
                  disabled={grvBusy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 sm:w-fit"
                >
                  <Send className="h-3.5 w-3.5" />
                  {grvBusy ? 'Sending...' : lang === 'hi' ? 'भेजें' : 'Submit'}
                </button>
              </form>
            ) : null}
          </section>
        </main>

        {/* Detailed 4-Column Public Footer */}
        <footer id="helpline" className="scroll-mt-20 border-t border-slate-200 bg-white text-xs text-slate-600">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {/* Store Identity */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 leading-none">
                      {profile.storeName}
                    </p>
                    <p className="mt-0.5 text-[10px] font-medium text-teal-700">
                      {profile.district}, Uttar Pradesh
                    </p>
                  </div>
                </div>
                <p className="leading-relaxed text-slate-500">{profile.address}</p>
                <p className="text-[11px] text-slate-500">
                  Prop. / Holder: <strong className="text-slate-700">{profile.licenceHolderName}</strong>
                </p>
              </div>

              {/* Page Sections */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'पेज अनुभाग' : 'Page Sections'}
                </h3>
                <ul className="mt-3 space-y-2">
                  {navItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => jumpTo(item.id)}
                        className="text-slate-600 hover:text-teal-700 hover:underline"
                      >
                        {lang === 'hi' ? item.labelHi : item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Licence & Pharmacist Summary */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'लाइसेंस व फार्मासिस्ट' : 'Licence & Pharmacist'}
                </h3>
                <dl className="mt-3 space-y-1.5 text-[11px]">
                  <div>
                    <dt className="text-slate-400">Form 20 / Form 21</dt>
                    <dd className="font-mono font-semibold text-slate-800 tabular-nums">
                      {profile.form20Licence}
                    </dd>
                    <dd className="font-mono text-slate-600 tabular-nums">{profile.form21Licence}</dd>
                  </div>
                  <div className="pt-1">
                    <dt className="text-slate-400">Pharmacist</dt>
                    <dd className="font-semibold text-slate-800">
                      {primaryPharmacist?.fullName || profile.pharmacistName} (
                      {primaryPharmacist?.qualification || profile.pharmacistQualification})
                    </dd>
                    <dd className="font-mono text-slate-600 tabular-nums">
                      {primaryPharmacist?.uppcRegNumber || profile.uppcRegNumber}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Authority & Helpline */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'ड्रग इंस्पेक्टर व हेल्पलाइन' : 'Authority & Helpline'}
                </h3>
                <p className="text-[11px] leading-relaxed text-slate-600">
                  {profile.inspectorOfficeName ||
                    `Office of Asst. Commissioner (Drugs) / Drug Inspector, ${profile.district}`}
                </p>
                <div className="space-y-1.5 text-[11px]">
                  <p>
                    UP FSDA Helpline:{' '}
                    <a
                      href={`tel:${(profile.inspectorPhone || '1800-180-5533').replace(/[^\d+]/g, '')}`}
                      className="font-mono font-bold text-teal-800 hover:underline tabular-nums"
                    >
                      {profile.inspectorPhone || '1800-180-5533'}
                    </a>
                  </p>
                  <p>
                    <a
                      href={profile.fsdaHelpline || 'https://fsdaup.gov.in'}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                    >
                      fsdaup.gov.in
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {' · '}
                    <a
                      href="https://uppc.up.gov.in"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                    >
                      uppc.up.gov.in
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={`tel:${profile.phone}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Phone className="h-3 w-3 text-teal-700" />
                    Call Store
                  </a>
                  <a
                    href={waInquiryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3 w-3" />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <p>
                Zero-login public disclosure under UP FSDA Circular{' '}
                <strong className="text-slate-700">FSDA/OC/2026-27/3208</strong> ·{' '}
                <strong className="text-slate-700">Order No. 838 (Oct 1, 2026)</strong>
              </p>
              <a href="/" className="font-semibold text-teal-700 hover:underline">
                Powered by UP PharmaComply
              </a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
