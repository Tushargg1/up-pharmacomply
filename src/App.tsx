import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  Building2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Languages,
  Lock,
  LogOut,
  MapPinned,
  Package,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import {
  COMPLIANCE_CHECKLIST,
  SAMPLE_BRANCHES,
  SAMPLE_LOGS,
  SAMPLE_MEDICINES,
  type ComplianceAlert,
  type InspectionLog,
  type MedicineItem,
  type PharmacyProfile,
  type PharmacyType,
} from './data/upLawData'
import { api, getStoredToken, setStoredToken, type AuthUser } from './lib/api'
import { COPY, type Lang } from './lib/i18n'
import { downloadReadinessPdf } from './lib/pdfReport'
import Silk from './components/ui/silk-background'
import { RetroGrid } from './components/ui/retro-grid'
import { ShimmerButton } from './components/ui/shimmer-button'
import { AnimatedShinyText } from './components/ui/animated-shiny-text'
import { Marquee } from './components/ui/marquee'
import { BlurFade } from './components/ui/blur-fade'
import { StatCard } from './components/ui/stat-card'
import { BranchSwitcherBar } from './components/BranchSwitcherBar'
import { LawGuideAndUppcSection } from './components/LawGuideAndUppcSection'
import { PortalBuilderSection } from './components/PortalBuilderSection'
import { StockInventorySection } from './components/StockInventorySection'
import { ExpiryAndInspectionSection } from './components/ExpiryAndInspectionSection'
import { ChecklistSection } from './components/ChecklistSection'
import { QrPosterSection } from './components/QrPosterSection'
import { PricingSection } from './components/PricingSection'
import { AuthModal } from './components/AuthModal'
import { DocumentVaultSection } from './components/DocumentVaultSection'
import { SuperAdminPage } from './components/SuperAdminPage'
import { PublicStandalonePage } from './components/PublicStandalonePage'
import { PublicConsumerView } from './components/PublicConsumerView'
import type { GrievanceItem, PharmacyDocument } from './data/upLawData'

function getPublicSlugFromLocation(): string | null {
  if (typeof window === 'undefined') return null
  const pathMatch = window.location.pathname.match(/^\/p\/([^/?#]+)/)
  if (pathMatch) return decodeURIComponent(pathMatch[1])
  const hashMatch = window.location.hash.match(/^#pharmacy\/([^/?#]+)/)
  if (hashMatch) return decodeURIComponent(hashMatch[1])
  return null
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  )
  // Check standalone zero-login public route /p/:slug FIRST
  const [standaloneSlug, setStandaloneSlug] = useState<string | null>(() =>
    getPublicSlugFromLocation()
  )

  useEffect(() => {
    const onNav = () => {
      setPathname(window.location.pathname)
      setStandaloneSlug(getPublicSlugFromLocation())
    }
    window.addEventListener('popstate', onNav)
    window.addEventListener('hashchange', onNav)
    return () => {
      window.removeEventListener('popstate', onNav)
      window.removeEventListener('hashchange', onNav)
    }
  }, [])

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return <SuperAdminPage />
  }

  if (standaloneSlug) {
    return <PublicStandalonePage slug={standaloneSlug} />
  }

  return <AdminDashboardApp />
}

function AdminDashboardApp() {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]

  const [dbOnline, setDbOnline] = useState(false)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [alerts, setAlerts] = useState<ComplianceAlert[]>([])
  const [showAlerts, setShowAlerts] = useState(false)

  const [branches, setBranches] = useState<PharmacyProfile[]>(SAMPLE_BRANCHES)
  const [activeBranchId, setActiveBranchId] = useState<string>(SAMPLE_BRANCHES[0].id)
  const [medicines, setMedicines] = useState<MedicineItem[]>(SAMPLE_MEDICINES)
  const [inspectionLogs, setInspectionLogs] = useState<InspectionLog[]>(SAMPLE_LOGS)
  const [documents, setDocuments] = useState<PharmacyDocument[]>([])
  const [grievances, setGrievances] = useState<GrievanceItem[]>([])
  const [checkedIds, setCheckedIds] = useState<string[]>(
    SAMPLE_BRANCHES[0].checkedIds || ['c1', 'c2', 'c3', 'c4', 'c5', 'c7', 'c10']
  )
  const [publicModalOpen, setPublicModalOpen] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const profile = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || branches[0],
    [branches, activeBranchId]
  )

  const loadBranchBundle = useCallback(async (branchId: string) => {
    const bundle = await api.getPharmacy(branchId)
    setBranches((prev) => prev.map((b) => (b.id === bundle.profile.id ? bundle.profile : b)))
    setMedicines(bundle.medicines)
    setInspectionLogs(bundle.inspectionLogs)
    setDocuments(bundle.documents || [])
    setGrievances(bundle.grievances || [])
    setCheckedIds(bundle.profile.checkedIds || [])
  }, [])

  const hydrateAuthenticated = useCallback(
    async (user: AuthUser) => {
      setAuthUser(user)
      setDbOnline(true)
      const [list, alertList] = await Promise.all([
        api.listPharmacies(),
        api.getAlerts().catch(() => [] as ComplianceAlert[]),
      ])
      setAlerts(alertList)
      if (list.length > 0) {
        setBranches(list)
        setActiveBranchId(list[0].id)
        await loadBranchBundle(list[0].id)
      }
    },
    [loadBranchBundle]
  )

  // Boot: check API health + restore stored owner session if present
  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        await api.health()
        if (cancelled) return
        setDbOnline(true)
        if (getStoredToken()) {
          try {
            const { user } = await api.me()
            if (!cancelled) await hydrateAuthenticated(user)
          } catch {
            setStoredToken(null)
          }
        }
      } catch {
        if (!cancelled) setDbOnline(false)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [hydrateAuthenticated])

  const handleSignOut = () => {
    setStoredToken(null)
    setAuthUser(null)
    setAlerts([])
  }

  const persistProfileUpdate = (next: PharmacyProfile) => {
    setBranches((prev) => prev.map((b) => (b.id === next.id ? next : b)))
    if (!dbOnline || !authUser) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      void api.updatePharmacy(next.id, next).catch(() => {})
    }, 450)
  }

  const handleSelectBranch = async (id: string) => {
    setActiveBranchId(id)
    if (dbOnline && authUser) {
      await loadBranchBundle(id).catch(() => {})
    } else {
      const b = branches.find((x) => x.id === id)
      setCheckedIds(b?.checkedIds || [])
    }
  }

  const handleCreateBranch = async (data: {
    storeName: string
    district: string
    pharmacyType: PharmacyType
    form20Licence: string
    pharmacistName: string
    uppcRegNumber: string
  }) => {
    const newBranch: Partial<PharmacyProfile> = {
      ...data,
      licenceHolderName: profile.licenceHolderName,
      address: `${data.district}, Uttar Pradesh`,
      phone: profile.phone,
      email: profile.email,
      form21Licence: data.form20Licence.replace('-20-', '-21-'),
      licenceValidTill: '2029-12-31',
      pharmacistQualification: 'B.Pharm',
      pharmacistValidTill: '2028-12-31',
      pharmacistPhotoUrl: '',
      openingHours: '08:00 AM - 10:00 PM',
      checkedIds: ['c1', 'c2'],
      plan: profile.plan || 'hospital',
    }
    if (dbOnline && authUser) {
      const created = await api.createPharmacy(newBranch)
      setBranches((prev) => [...prev, created])
      setActiveBranchId(created.id)
      setMedicines([])
      setInspectionLogs([])
      setCheckedIds(created.checkedIds || [])
    } else {
      const localCreated: PharmacyProfile = {
        ...(newBranch as PharmacyProfile),
        id: `branch-${Date.now()}`,
        publicSlug: `${data.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${data.district.toLowerCase()}`,
        lastStockUpdateIso: new Date().toISOString(),
      }
      setBranches((prev) => [...prev, localCreated])
      setActiveBranchId(localCreated.id)
      setCheckedIds(['c1', 'c2'])
    }
  }

  const handleDeleteBranch = async (id: string) => {
    if (branches.length <= 1) return
    if (dbOnline && authUser) {
      await api.deletePharmacy(id).catch(() => {})
    }
    const remaining = branches.filter((b) => b.id !== id)
    setBranches(remaining)
    if (activeBranchId === id && remaining[0]) {
      setActiveBranchId(remaining[0].id)
      if (dbOnline && authUser) void loadBranchBundle(remaining[0].id)
    }
  }

  const handleAddMedicine = async (item: MedicineItem) => {
    if (dbOnline && authUser) {
      const saved = await api.addMedicine(profile.id, item)
      setMedicines((prev) => [saved, ...prev])
      setBranches((prev) =>
        prev.map((b) =>
          b.id === profile.id ? { ...b, lastStockUpdateIso: new Date().toISOString() } : b
        )
      )
    } else {
      setMedicines((prev) => [item, ...prev])
      persistProfileUpdate({ ...profile, lastStockUpdateIso: new Date().toISOString() })
    }
  }

  const handleDeleteMedicine = async (medId: string) => {
    if (dbOnline && authUser) {
      await api.deleteMedicine(profile.id, medId).catch(() => {})
    }
    setMedicines((prev) => prev.filter((m) => m.id !== medId))
  }

  const handleBulkImport = async (items: Partial<MedicineItem>[], mode: 'replace' | 'merge') => {
    const nowIso = new Date().toISOString()
    if (dbOnline && authUser) {
      const res = await api.bulkImportMedicines(profile.id, items, mode)
      setMedicines(res.medicines)
      setBranches((prev) =>
        prev.map((b) =>
          b.id === profile.id ? { ...b, lastStockUpdateIso: res.lastStockUpdateIso } : b
        )
      )
    } else {
      const normalized = items.map((m, idx) => ({
        id: `med-${Date.now()}-${idx}`,
        brandName: m.brandName || 'Unnamed',
        genericName: m.genericName || 'Generic',
        manufacturer: m.manufacturer || 'Generic Manufacturer',
        batchNo: m.batchNo || 'N/A',
        category: (m.category || 'General') as MedicineItem['category'],
        packSize: m.packSize || '10 Tabs',
        qty: m.qty ?? 0,
        ptr: m.ptr ?? 0,
        ptc: m.ptc ?? 0,
        mrp: m.mrp ?? 0,
        expiry: m.expiry || '',
        status: m.status || 'In Stock',
      }))
      setMedicines((prev) => (mode === 'replace' ? normalized : [...normalized, ...prev]))
      persistProfileUpdate({ ...profile, lastStockUpdateIso: nowIso })
    }
  }

  const handleAddInspectionLog = async (log: Omit<InspectionLog, 'id'>) => {
    if (dbOnline && authUser) {
      const saved = await api.addInspectionLog(profile.id, log)
      setInspectionLogs((prev) => [saved, ...prev])
    } else {
      setInspectionLogs((prev) => [{ ...log, id: `insp-${Date.now()}` }, ...prev])
    }
  }

  const handleDeleteInspectionLog = async (logId: string) => {
    if (dbOnline && authUser) {
      await api.deleteInspectionLog(profile.id, logId).catch(() => {})
    }
    setInspectionLogs((prev) => prev.filter((l) => l.id !== logId))
  }

  const handleToggleChecklist = (id: string) => {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((item) => item !== id)
      : [...checkedIds, id]
    setCheckedIds(next)
    persistProfileUpdate({ ...profile, checkedIds: next })
  }

  const handleSelectPlan = (plan: 'retail' | 'hospital' | 'chain', customSubdomain: string) => {
    persistProfileUpdate({ ...profile, plan, customSubdomain })
  }

  const handleUploadDocument = async (payload: {
    docType: PharmacyDocument['docType']
    fileName: string
    mimeType: string
    dataUrl: string
  }) => {
    if (dbOnline && authUser) {
      const saved = await api.uploadDocument(profile.id, payload)
      setDocuments((prev) => [saved, ...prev.filter((d) => d.docType !== saved.docType)])
      if (payload.docType === 'pharmacist_photo') {
        setBranches((prev) =>
          prev.map((b) =>
            b.id === profile.id ? { ...b, pharmacistPhotoUrl: payload.dataUrl } : b
          )
        )
      }
    } else {
      const localDoc: PharmacyDocument = {
        id: `local-${payload.docType}-${Date.now()}`,
        docType: payload.docType,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        verified: true,
        uploadedAt: new Date().toISOString(),
      }
      setDocuments((prev) => [localDoc, ...prev.filter((d) => d.docType !== payload.docType)])
      if (payload.docType === 'pharmacist_photo') {
        persistProfileUpdate({ ...profile, pharmacistPhotoUrl: payload.dataUrl })
      }
    }
  }

  const handleDeleteDocument = async (docId: string) => {
    if (dbOnline && authUser) {
      await api.deleteDocument(profile.id, docId).catch(() => {})
    }
    setDocuments((prev) => prev.filter((d) => d.id !== docId))
  }

  const handleResolveGrievance = async (gid: string) => {
    if (dbOnline && authUser) {
      await api.updateGrievance(profile.id, gid, 'resolved').catch(() => {})
    }
    setGrievances((prev) => prev.map((g) => (g.id === gid ? { ...g, status: 'resolved' } : g)))
  }

  const applicableChecklist = useMemo(
    () =>
      COMPLIANCE_CHECKLIST.filter(
        (i) => i.appliesTo === 'both' || profile.pharmacyType === 'hospital'
      ),
    [profile.pharmacyType]
  )

  const readinessPct = useMemo(() => {
    if (!applicableChecklist.length) return 0
    const done = applicableChecklist.filter((i) => checkedIds.includes(i.id)).length
    return Math.round((done / applicableChecklist.length) * 100)
  }, [applicableChecklist, checkedIds])

  const daysSinceUpdate = Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(profile.lastStockUpdateIso).getTime()) / (1000 * 60 * 60 * 24)
    )
  )
  const stockOverdue = daysSinceUpdate > 6

  // True standalone /p/:slug URL for QR codes & sharing
  const publicUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://up-pharmacist-portal.vercel.app'
    return `${base}/p/${profile.publicSlug || 'up-pharmacy'}`
  }, [profile.publicSlug])

  const handleDownloadPdf = () => {
    downloadReadinessPdf({
      profile,
      medicines,
      checkedIds,
      inspectionLogs,
      publicUrl,
    })
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-slate-950 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-950 leading-none">
                UP PharmaComply
              </p>
              <p className="mt-0.5 text-[10px] font-semibold tracking-wider text-teal-700 uppercase">
                {t.brandSub}
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-0.5 xl:flex">
            {[
              { href: '#law-guide', label: t.navLaw },
              { href: '#builder', label: t.navBuilder },
              { href: '#stock', label: t.navStock },
              { href: '#expiry-logs', label: t.navExpiry },
              { href: '#checklist', label: t.navChecklist },
              { href: '#qr', label: t.navQr },
              { href: '#plans', label: t.navPlans },
              { href: '#uppc', label: t.navUppc },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold md:inline-flex ${
                dbOnline && authUser
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              <Database className="h-3 w-3" />
              {dbOnline && authUser ? t.dbConnected : t.dbLocal}
            </span>

            {authUser && alerts.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowAlerts((s) => !s)}
                aria-label="Automated compliance alerts"
                className="relative inline-flex items-center justify-center rounded-xl border border-amber-300 bg-amber-50 p-2 text-amber-800 hover:bg-amber-100"
              >
                <Bell className="h-3.5 w-3.5" />
                <span className="ml-1 font-mono text-[10px] font-bold">{alerts.length}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-teal-50 hover:text-teal-900"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>

            {authUser?.role === 'superadmin' ? (
              <a
                href="/admin"
                className="hidden items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-100 sm:inline-flex"
              >
                Admin
              </a>
            ) : null}

            {authUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Signed in as ${authUser.email}`}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-300 bg-teal-50 px-2.5 py-2 text-xs font-bold text-teal-900 hover:bg-teal-100"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.signIn}</span>
              </button>
            )}

            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              {t.publicView}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Automated Cron Alerts Drawer */}
      {showAlerts && alerts.length > 0 ? (
        <div className="no-print border-b border-amber-200 bg-amber-50/90">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-2 pb-2">
              <p className="text-xs font-extrabold text-amber-950 uppercase">
                {t.alertsTitle} ({alerts.length})
              </p>
              <button
                type="button"
                onClick={() => setShowAlerts(false)}
                className="text-xs font-semibold text-amber-900 underline"
              >
                Hide
              </button>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {alerts.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    a.severity === 'critical'
                      ? 'border-rose-300 bg-rose-50 text-rose-900'
                      : 'border-amber-300 bg-white text-amber-900'
                  }`}
                >
                  <span className="mr-2 rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                    {a.alertType}
                  </span>
                  {a.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Multi-Store Switcher */}
      <BranchSwitcherBar
        branches={branches}
        activeBranchId={profile.id}
        onSelect={(id) => void handleSelectBranch(id)}
        onCreate={(d) => void handleCreateBranch(d)}
        onDelete={(id) => void handleDeleteBranch(id)}
      />

      {/* Weekly >6d Overdue Alert Banner */}
      {stockOverdue ? (
        <div className="no-print border-b border-amber-300 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-amber-950 sm:px-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>{t.overdueBannerTitle}:</strong> {t.overdueBannerDesc(daysSinceUpdate)}
              </span>
            </div>
            <a
              href="#stock"
              className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
            >
              {t.updateNowBtn}
            </a>
          </div>
        </div>
      ) : null}

      {/* Hero — Official React Bits Silk WebGL + Official Magic UI RetroGrid WebGL */}
      <section id="top" className="no-print relative overflow-hidden bg-[#041f24] text-white">
        <div className="pointer-events-none absolute inset-0">
          <Silk
            color="#0d9488"
            sheenColor="#99f6e4"
            speed={3.2}
            scale={1.15}
            noiseIntensity={1.2}
            sheen={0.55}
            depth={0.65}
            mouseInteraction
          />
        </div>
        <RetroGrid
          angle={65}
          cellSize={58}
          opacity={0.26}
          lightLineColor="rgba(94, 234, 212, 0.35)"
          darkLineColor="rgba(94, 234, 212, 0.35)"
          className="[&_div:last-child]:from-[#041f24] [&_div:last-child]:dark:from-[#041f24]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-950/60 px-3.5 py-1 text-xs font-semibold text-teal-100 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-300" />
              <AnimatedShinyText className="mx-0 max-w-none text-teal-100/90 via-white/95 dark:text-teal-100/90">
                {t.heroBadge}
              </AnimatedShinyText>
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t.heroTitle1}{' '}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-200 to-sky-300 bg-clip-text text-transparent">
                {t.heroTitle2}
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200/90 sm:text-lg">
              {t.heroDesc}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ShimmerButton
                type="button"
                background="rgba(13, 148, 136, 1)"
                shimmerColor="#99f6e4"
                borderRadius="12px"
                className="gap-2 px-5 py-2.5 text-sm font-semibold"
                onClick={() =>
                  document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                <ShieldCheck className="h-4 w-4" />
                {t.heroCtaBuild}
              </ShimmerButton>

              <a
                href="#qr"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                <QrCode className="h-4 w-4 text-teal-300" />
                {t.heroCtaQr}
              </a>

              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-teal-200 hover:bg-white/10 hover:text-white"
              >
                {t.heroCtaPreview}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="UP Districts Covered"
              value={75}
              delta="Mandatory"
              deltaTone="emerald"
              hint="Retail & hospital stores"
              icon={<MapPinned className="h-4 w-4" />}
            />
            <StatCard
              label="Readiness Score"
              value={readinessPct}
              suffix="%"
              delta={readinessPct === 100 ? 'Ready' : 'In Progress'}
              deltaTone={readinessPct === 100 ? 'emerald' : 'amber'}
              hint={`${applicableChecklist.length} active checks`}
              icon={<ClipboardCheck className="h-4 w-4" />}
            />
            <StatCard
              label="Active Medicines"
              value={medicines.length}
              delta={stockOverdue ? `${daysSinceUpdate}d Overdue` : 'Weekly Sync'}
              deltaTone={stockOverdue ? 'amber' : 'emerald'}
              hint={profile.pharmacyType === 'hospital' ? 'PTR & PTC active' : 'MRP & stock active'}
              icon={<Package className="h-4 w-4" />}
            />
            <StatCard
              label="Setup Time"
              value={5}
              suffix=" min"
              delta="Zero Login QR"
              deltaTone="emerald"
              hint="Free WhatsApp help"
              icon={<Building2 className="h-4 w-4" />}
            />
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="no-print border-b border-slate-200 bg-white/90 py-2.5">
        <Marquee className="[--duration:42s]" pauseOnHover>
          {[
            'Lucknow', 'Varanasi', 'Prayagraj', 'Kanpur Nagar', 'Noida (GB Nagar)',
            'Ghaziabad', 'Agra', 'Meerut', 'Gorakhpur', 'Ayodhya', 'Bareilly',
            'Jhansi', 'Circular FSDA/OC/2026-27/3208', 'Standalone /p/:slug QR',
            'Owner Auth + Zero-Login Public', 'PTR & PTC Disclosure',
          ].map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
              {item}
            </span>
          ))}
        </Marquee>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="no-print">
          <BlurFade inView>
            <LawGuideAndUppcSection />
          </BlurFade>
          <BlurFade inView delay={0.05}>
            <PortalBuilderSection
              profile={profile}
              onChange={persistProfileUpdate}
              onOpenPublicView={() => setPublicModalOpen(true)}
            />
            <DocumentVaultSection
              documents={documents}
              lang={lang}
              onUpload={handleUploadDocument}
              onDelete={handleDeleteDocument}
            />
            {grievances.length > 0 ? (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Customer Inquiries & Grievances ({grievances.filter((g) => g.status === 'open').length} open)
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {grievances.map((g) => (
                    <div key={g.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900">
                          {g.customerName}{' '}
                          <span className="font-mono font-normal text-slate-500">{g.customerPhone}</span>
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            {g.subject}
                          </span>
                        </p>
                        <p className="mt-0.5 text-slate-600">{g.message}</p>
                      </div>
                      {g.status === 'open' ? (
                        <button
                          type="button"
                          onClick={() => void handleResolveGrievance(g.id)}
                          className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          Resolved
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </BlurFade>
          <BlurFade inView delay={0.05}>
            <StockInventorySection
              medicines={medicines}
              pharmacyType={profile.pharmacyType}
              lastUpdatedIso={profile.lastStockUpdateIso}
              onAddMedicine={handleAddMedicine}
              onDeleteMedicine={handleDeleteMedicine}
              onBulkImport={handleBulkImport}
              onMarkUpdatedNow={() =>
                persistProfileUpdate({ ...profile, lastStockUpdateIso: new Date().toISOString() })
              }
              onResetSample={() => void handleBulkImport(SAMPLE_MEDICINES, 'replace')}
            />
          </BlurFade>
          <BlurFade inView delay={0.05}>
            <ExpiryAndInspectionSection
              medicines={medicines}
              inspectionLogs={inspectionLogs}
              onAddLog={(log) => void handleAddInspectionLog(log)}
              onDeleteLog={(id) => void handleDeleteInspectionLog(id)}
              onDownloadPdf={handleDownloadPdf}
              pdfLabel={t.pdfBtn}
            />
          </BlurFade>
          <BlurFade inView delay={0.05}>
            <ChecklistSection
              pharmacyType={profile.pharmacyType}
              checkedIds={checkedIds}
              lang={lang}
              onToggle={handleToggleChecklist}
              onMarkAll={(ids) => {
                setCheckedIds(ids)
                persistProfileUpdate({ ...profile, checkedIds: ids })
              }}
              onReset={() => {
                setCheckedIds([])
                persistProfileUpdate({ ...profile, checkedIds: [] })
              }}
              onDownloadPdf={handleDownloadPdf}
            />
          </BlurFade>
        </div>

        <QrPosterSection profile={profile} publicUrl={publicUrl} lang={lang} />

        <div className="no-print">
          <BlurFade inView delay={0.05}>
            <PricingSection profile={profile} lang={lang} onSelectPlan={handleSelectPlan} />
          </BlurFade>
        </div>
      </main>

      <footer className="no-print mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold text-slate-800">
              UP PharmaComply — Digital Compliance Platform for UP Medical Stores & Pharmacies
            </p>
            <p className="mt-1">
              Built for UP FSDA Circular FSDA/OC/2026-27/3208. Always verify local district
              requirements with your Drug Inspector and{' '}
              <a
                href="https://uppc.up.gov.in"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-teal-700 underline"
              >
                uppc.up.gov.in
              </a>
              .
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent('Hi, I need help setting up my pharmacy page on UP PharmaComply.')}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
            >
              WhatsApp Support
            </a>
            <a
              href="#plans"
              className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
            >
              View Plans
            </a>
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
            >
              Sample Live Page
            </a>
          </div>
        </div>
      </footer>

      {publicModalOpen ? (
        <PublicConsumerView
          profile={profile}
          medicines={medicines}
          lang={lang}
          onToggleLang={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
          onClose={() => setPublicModalOpen(false)}
        />
      ) : null}

      {authModalOpen ? (
        <AuthModal
          onSuccess={(user) => void hydrateAuthenticated(user)}
          onClose={() => setAuthModalOpen(false)}
        />
      ) : null}
    </div>
  )
}

export default App
