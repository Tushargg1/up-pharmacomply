import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Building2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Languages,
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
  type InspectionLog,
  type MedicineItem,
  type PharmacyProfile,
  type PharmacyType,
} from './data/upLawData'
import { api } from './lib/api'
import { COPY, type Lang } from './lib/i18n'
import { downloadReadinessPdf } from './lib/pdfReport'
import { SilkBackground } from './components/ui/silk-background'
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
import { PublicConsumerView } from './components/PublicConsumerView'

export function App() {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]

  const [dbOnline, setDbOnline] = useState(false)
  const [branches, setBranches] = useState<PharmacyProfile[]>(SAMPLE_BRANCHES)
  const [activeBranchId, setActiveBranchId] = useState<string>(SAMPLE_BRANCHES[0].id)
  const [medicines, setMedicines] = useState<MedicineItem[]>(SAMPLE_MEDICINES)
  const [inspectionLogs, setInspectionLogs] = useState<InspectionLog[]>(SAMPLE_LOGS)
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
    try {
      const bundle = await api.getPharmacy(branchId)
      setBranches((prev) =>
        prev.map((b) => (b.id === bundle.profile.id ? bundle.profile : b))
      )
      setMedicines(bundle.medicines)
      setInspectionLogs(bundle.inspectionLogs)
      setCheckedIds(bundle.profile.checkedIds || [])
      setDbOnline(true)
    } catch {
      setDbOnline(false)
    }
  }, [])

  // Boot: connect to Neon Postgres API (Render or local Vite proxy)
  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      try {
        const list = await api.listPharmacies()
        if (cancelled || list.length === 0) return
        setDbOnline(true)
        setBranches(list)

        // Support direct QR scan hash URLs like /#pharmacy/<slug>
        const hashMatch = window.location.hash.match(/^#pharmacy\/([^/?#]+)/)
        const target =
          (hashMatch ? list.find((b) => b.publicSlug === hashMatch[1]) : undefined) || list[0]
        setActiveBranchId(target.id)
        await loadBranchBundle(target.id)
        if (hashMatch) setPublicModalOpen(true)
      } catch {
        if (!cancelled) setDbOnline(false)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [loadBranchBundle])

  const persistProfileUpdate = (next: PharmacyProfile) => {
    setBranches((prev) => prev.map((b) => (b.id === next.id ? next : b)))
    if (!dbOnline) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      void api.updatePharmacy(next.id, next).catch(() => {})
    }, 450)
  }

  const handleSelectBranch = async (id: string) => {
    setActiveBranchId(id)
    if (dbOnline) {
      await loadBranchBundle(id)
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
    }
    if (dbOnline) {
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
    if (dbOnline) {
      await api.deletePharmacy(id).catch(() => {})
    }
    const remaining = branches.filter((b) => b.id !== id)
    setBranches(remaining)
    if (activeBranchId === id && remaining[0]) {
      setActiveBranchId(remaining[0].id)
      if (dbOnline) void loadBranchBundle(remaining[0].id)
    }
  }

  const handleAddMedicine = async (item: MedicineItem) => {
    if (dbOnline) {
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
    if (dbOnline) {
      await api.deleteMedicine(profile.id, medId).catch(() => {})
    }
    setMedicines((prev) => prev.filter((m) => m.id !== medId))
  }

  const handleBulkImport = async (items: Partial<MedicineItem>[], mode: 'replace' | 'merge') => {
    const nowIso = new Date().toISOString()
    if (dbOnline) {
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
    if (dbOnline) {
      const saved = await api.addInspectionLog(profile.id, log)
      setInspectionLogs((prev) => [saved, ...prev])
    } else {
      setInspectionLogs((prev) => [{ ...log, id: `insp-${Date.now()}` }, ...prev])
    }
  }

  const handleDeleteInspectionLog = async (logId: string) => {
    if (dbOnline) {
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

  const handleMarkUpdatedNow = () => {
    const nowIso = new Date().toISOString()
    persistProfileUpdate({ ...profile, lastStockUpdateIso: nowIso })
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

  const publicUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://up-pharmacomply.vercel.app'
    return `${base}/#pharmacy/${profile.publicSlug || 'up-pharmacy'}`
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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2.5">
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

          <nav className="hidden items-center gap-1 lg:flex">
            {[
              { href: '#law-guide', label: t.navLaw },
              { href: '#builder', label: t.navBuilder },
              { href: '#stock', label: t.navStock },
              { href: '#expiry-logs', label: t.navExpiry },
              { href: '#checklist', label: t.navChecklist },
              { href: '#qr', label: t.navQr },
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

          <div className="flex shrink-0 items-center gap-2">
            <span
              title={dbOnline ? 'Connected to Neon Postgres API' : 'Using local browser state'}
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold sm:inline-flex ${
                dbOnline
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              <Database className="h-3 w-3" />
              {dbOnline ? 'Neon Live' : 'Local'}
            </span>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
            >
              <Languages className="h-3.5 w-3.5" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setPublicModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              {t.publicView}
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Multi-Store & Hospital Chain Switcher */}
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
              className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white transition-colors hover:bg-amber-700"
            >
              {t.updateNowBtn}
            </a>
          </div>
        </div>
      ) : null}

      {/* Hero with React Bits Silk + Magic UI RetroGrid */}
      <section id="top" className="no-print relative overflow-hidden bg-[#041f24] text-white">
        <SilkBackground color="#0d9488" speed={0.85} scale={1.1} sheen={0.55} />
        <RetroGrid angle={68} cellSize={58} opacity={0.22} />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold text-teal-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              <AnimatedShinyText>{t.heroBadge}</AnimatedShinyText>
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
                onClick={() =>
                  document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                <ShieldCheck className="h-4 w-4" />
                {t.heroCtaBuild}
              </ShimmerButton>

              <a
                href="#qr"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
              >
                <QrCode className="h-4 w-4 text-teal-300" />
                {t.heroCtaQr}
              </a>

              <button
                type="button"
                onClick={() => setPublicModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-teal-200 transition-colors hover:bg-white/10 hover:text-white"
              >
                {t.heroCtaPreview}
                <ExternalLink className="h-4 w-4" />
              </button>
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
              label="Active Branch SKUs"
              value={medicines.length}
              delta={stockOverdue ? `${daysSinceUpdate}d Overdue` : 'Weekly Sync'}
              deltaTone={stockOverdue ? 'amber' : 'emerald'}
              hint={profile.pharmacyType === 'hospital' ? 'PTR & PTC active' : 'MRP & stock active'}
              icon={<Package className="h-4 w-4" />}
            />
            <StatCard
              label="Connected Branches"
              value={branches.length}
              delta={dbOnline ? 'Neon Postgres' : 'Local Demo'}
              deltaTone="emerald"
              hint="Multi-store dashboard"
              icon={<Building2 className="h-4 w-4" />}
            />
          </div>
        </div>
      </section>

      {/* Magic UI Marquee Strip — UP Districts & Compliance Highlights */}
      <div className="no-print border-b border-slate-200 bg-white/90 py-2.5">
        <Marquee className="[--duration:42s]" pauseOnHover>
          {[
            'Lucknow',
            'Varanasi',
            'Prayagraj',
            'Kanpur Nagar',
            'Gautam Buddha Nagar (Noida)',
            'Ghaziabad',
            'Agra',
            'Meerut',
            'Gorakhpur',
            'Ayodhya',
            'Bareilly',
            'Jhansi',
            'Aligarh',
            'Moradabad',
            'Circular FSDA/OC/2026-27/3208',
            'Form 20 / 21 Transparency',
            'PTR & PTC Disclosure',
            'UPPC Online Verification',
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
          <BlurFade>
            <LawGuideAndUppcSection />
          </BlurFade>
          <BlurFade delay={0.05}>
            <PortalBuilderSection
              profile={profile}
              onChange={persistProfileUpdate}
              onOpenPublicView={() => setPublicModalOpen(true)}
            />
          </BlurFade>
          <BlurFade delay={0.05}>
            <StockInventorySection
              medicines={medicines}
              pharmacyType={profile.pharmacyType}
              lastUpdatedIso={profile.lastStockUpdateIso}
              onAddMedicine={handleAddMedicine}
              onDeleteMedicine={handleDeleteMedicine}
              onBulkImport={handleBulkImport}
              onMarkUpdatedNow={handleMarkUpdatedNow}
              onResetSample={() => void handleBulkImport(SAMPLE_MEDICINES, 'replace')}
            />
          </BlurFade>
          <BlurFade delay={0.05}>
            <ExpiryAndInspectionSection
              medicines={medicines}
              inspectionLogs={inspectionLogs}
              onAddLog={(log) => void handleAddInspectionLog(log)}
              onDeleteLog={(id) => void handleDeleteInspectionLog(id)}
              onDownloadPdf={handleDownloadPdf}
              pdfLabel={t.pdfBtn}
            />
          </BlurFade>
          <BlurFade delay={0.05}>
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
      </main>

      <footer className="no-print mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold text-slate-800">
              UP PharmaComply — Neon Postgres · Render API · Vercel · GitHub
            </p>
            <p className="mt-1">
              Verify district requirements with your UP FSDA Drug Inspector and{' '}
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
          <div className="flex flex-wrap gap-2">
            {[
              'React Bits (Silk)',
              'Magic UI',
              'Uiverse',
              '21st.dev',
              'Neon Postgres',
            ].map((credit) => (
              <span
                key={credit}
                className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600"
              >
                {credit}
              </span>
            ))}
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
    </div>
  )
}

export default App
