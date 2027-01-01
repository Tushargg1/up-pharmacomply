import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Download,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  Languages,
  Menu,
  MessageCircle,
  Package,
  Phone,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Store,
} from 'lucide-react'
import {
  COMPLIANCE_CHECKLIST,
  getDaysToExpiry,
  SAMPLE_BRANCHES,
  SAMPLE_LOGS,
  SAMPLE_MEDICINES,
  SAMPLE_PHARMACISTS,
  SAMPLE_STOCK_HISTORY,
  type ComplianceAlert,
  type GrievanceItem,
  type InspectionLog,
  type MedicineItem,
  type PharmacistEntry,
  type PharmacyDocument,
  type PharmacyProfile,
  type PharmacyType,
  type StockHistoryEntry,
} from './data/upLawData'
import { api, getStoredToken, setStoredToken, type AuthUser } from './lib/api'
import { COPY, type Lang } from './lib/i18n'
import { downloadReadinessPdf } from './lib/pdfReport'
import { AppSidebar, type AppTab } from './components/AppSidebar'
import { BranchSwitcherBar } from './components/BranchSwitcherBar'
import { LawGuideAndUppcSection } from './components/LawGuideAndUppcSection'
import { PortalBuilderSection } from './components/PortalBuilderSection'
import { DocumentVaultSection } from './components/DocumentVaultSection'
import { StockInventorySection } from './components/StockInventorySection'
import { ExpiryAndInspectionSection } from './components/ExpiryAndInspectionSection'
import { ChecklistSection } from './components/ChecklistSection'
import { QrPosterSection } from './components/QrPosterSection'
import { PricingSection } from './components/PricingSection'
import { AuthModal } from './components/AuthModal'
import { SuperAdminPage } from './components/SuperAdminPage'
import { PublicStandalonePage } from './components/PublicStandalonePage'
import { PublicConsumerView } from './components/PublicConsumerView'

function getPublicSlugFromLocation(): string | null {
  if (typeof window === 'undefined') return null
  const pathMatch = window.location.pathname.match(/^\/p\/([^/?#]+)/)
  if (pathMatch) return decodeURIComponent(pathMatch[1])
  const hashMatch = window.location.hash.match(/^#pharmacy\/([^/?#]+)/)
  if (hashMatch) return decodeURIComponent(hashMatch[1])
  return null
}

const TAB_TITLES: Record<AppTab, { en: string; hi: string; sub: string; subHi: string }> = {
  overview: {
    en: 'Home',
    hi: 'होम',
    sub: '3 easy steps to make your store compliant',
    subHi: 'अपने स्टोर को तैयार करने के 3 आसान चरण',
  },
  store: {
    en: 'Store & Documents',
    hi: 'स्टोर व दस्तावेज़',
    sub: 'Licence details, pharmacist photo & PDF copies',
    subHi: 'लाइसेंस विवरण, फार्मासिस्ट फोटो और PDF दस्तावेज़',
  },
  stock: {
    en: 'Medicine Stock',
    hi: 'दवा स्टॉक',
    sub: 'Upload Marg/Busy/Vyapar Excel or add medicines',
    subHi: 'Marg/Busy/Vyapar से Excel अपलोड करें या दवा जोड़ें',
  },
  qr: {
    en: 'Counter QR Poster',
    hi: 'काउंटर QR पोस्टर',
    sub: 'Print poster for billing counter & share on WhatsApp',
    subHi: 'बिलिंग काउंटर के लिए पोस्टर प्रिंट करें',
  },
  expiry: {
    en: 'Expiry & Visit Log',
    hi: 'एक्सपायरी व रजिस्टर',
    sub: 'Check near-expiry stock & save inspector visits',
    subHi: 'एक्सपायरी अलर्ट और निरीक्षण रिकॉर्ड रखें',
  },
  checklist: {
    en: 'Self-Check Audit',
    hi: 'स्व-जांच ऑडिट',
    sub: 'Verify all Circular 3208 rules before inspection',
    subHi: 'निरीक्षण से पहले सभी नियमों की जांच करें',
  },
  law: {
    en: 'Rule Guide & UPPC',
    hi: 'नियम गाइड व UPPC',
    sub: 'Simple guide to UP FSDA 3208 & UPPC portal',
    subHi: 'यूपी FSDA 3208 और UPPC पोर्टल की सरल जानकारी',
  },
  plans: {
    en: 'Plans & Pricing',
    hi: 'प्लान्स व शुल्क',
    sub: 'Simple plans for individual UP pharmacies',
    subHi: 'यूपी मेडिकल स्टोर्स के लिए सरल व किफ़ायती प्लान्स',
  },
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  )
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
  return <WorkspaceApp />
}

function WorkspaceApp() {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]
  const [activeTab, setActiveTab] = useState<AppTab>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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
  const [stockHistory, setStockHistory] = useState<StockHistoryEntry[]>(SAMPLE_STOCK_HISTORY)
  const [pharmacists, setPharmacists] = useState<PharmacistEntry[]>(SAMPLE_PHARMACISTS)
  const [checkedIds, setCheckedIds] = useState<string[]>(
    SAMPLE_BRANCHES[0].checkedIds || ['c1', 'c2', 'c3', 'c4', 'c5', 'c7', 'c10']
  )
  const [publicModalOpen, setPublicModalOpen] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const profile = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || branches[0],
    [branches, activeBranchId]
  )

  const navigateTab = (tab: AppTab) => {
    setActiveTab(tab)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const loadBranchBundle = useCallback(async (branchId: string) => {
    const bundle = await api.getPharmacy(branchId)
    setBranches((prev) => prev.map((b) => (b.id === bundle.profile.id ? bundle.profile : b)))
    setMedicines(bundle.medicines)
    setInspectionLogs(bundle.inspectionLogs)
    setDocuments(bundle.documents || [])
    setGrievances(bundle.grievances || [])
    setStockHistory(bundle.stockHistory || [])
    setPharmacists(bundle.pharmacists || [])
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
    const nowIso = new Date().toISOString()
    if (dbOnline && authUser) {
      const saved = await api.addMedicine(profile.id, item)
      setMedicines((prev) => [saved, ...prev])
      setBranches((prev) =>
        prev.map((b) =>
          b.id === profile.id ? { ...b, lastStockUpdateIso: nowIso } : b
        )
      )
      setStockHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          skuCount: medicines.length + 1,
          source: 'Manual Add',
          notes: `Added ${item.brandName}`,
          updatedAt: nowIso,
        },
        ...prev,
      ])
    } else {
      setMedicines((prev) => [item, ...prev])
      persistProfileUpdate({ ...profile, lastStockUpdateIso: nowIso })
      setStockHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          skuCount: medicines.length + 1,
          source: 'Manual Add',
          notes: `Added ${item.brandName}`,
          updatedAt: nowIso,
        },
        ...prev,
      ])
    }
  }

  const handleDeleteMedicine = async (medId: string) => {
    if (dbOnline && authUser) {
      await api.deleteMedicine(profile.id, medId).catch(() => {})
    }
    setMedicines((prev) => prev.filter((m) => m.id !== medId))
  }

  const handleBulkImport = async (
    items: Partial<MedicineItem>[],
    mode: 'replace' | 'merge',
    source = 'CSV/Excel Upload'
  ) => {
    const nowIso = new Date().toISOString()
    if (dbOnline && authUser) {
      const res = await api.bulkImportMedicines(profile.id, items, mode, source)
      setMedicines(res.medicines)
      setBranches((prev) =>
        prev.map((b) =>
          b.id === profile.id ? { ...b, lastStockUpdateIso: res.lastStockUpdateIso } : b
        )
      )
      if (res.historyEntry) {
        setStockHistory((prev) => [res.historyEntry!, ...prev])
      }
    } else {
      const normalized = items.map((m, idx) => ({
        id: `med-${Date.now()}-${idx}`,
        brandName: m.brandName || 'Unnamed',
        genericName: m.genericName || 'Generic',
        manufacturer: m.manufacturer || 'Generic Manufacturer',
        batchNo: m.batchNo || 'N/A',
        category: (m.category || 'General') as MedicineItem['category'],
        scheduleTag: m.scheduleTag || 'Rx',
        packSize: m.packSize || '10 Tabs',
        qty: m.qty ?? 0,
        ptr: m.ptr ?? 0,
        ptc: m.ptc ?? 0,
        mrp: m.mrp ?? 0,
        expiry: m.expiry || '',
        status: m.status || 'In Stock',
      }))
      const nextCount = mode === 'replace' ? normalized.length : normalized.length + medicines.length
      setMedicines((prev) => (mode === 'replace' ? normalized : [...normalized, ...prev]))
      persistProfileUpdate({ ...profile, lastStockUpdateIso: nowIso })
      setStockHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          skuCount: nextCount,
          source,
          notes: `${mode === 'replace' ? 'Replaced' : 'Merged'} ${normalized.length} rows`,
          updatedAt: nowIso,
        },
        ...prev,
      ])
    }
  }

  const handleMarkUpdatedNow = async () => {
    const nowIso = new Date().toISOString()
    if (dbOnline && authUser) {
      const res = await api.syncStockNow(profile.id)
      setBranches((prev) =>
        prev.map((b) =>
          b.id === profile.id ? { ...b, lastStockUpdateIso: res.lastStockUpdateIso } : b
        )
      )
      if (res.historyEntry) setStockHistory((prev) => [res.historyEntry, ...prev])
    } else {
      persistProfileUpdate({ ...profile, lastStockUpdateIso: nowIso })
      setStockHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          skuCount: medicines.length,
          source: 'Manual Weekly Confirmation',
          notes: 'Verified stock list refreshed',
          updatedAt: nowIso,
        },
        ...prev,
      ])
    }
  }

  const handleAddPharmacist = async (data: Omit<PharmacistEntry, 'id' | 'pharmacyId'>) => {
    if (dbOnline && authUser) {
      const created = await api.addPharmacist(profile.id, data)
      setPharmacists((prev) => [...prev, created])
    } else {
      setPharmacists((prev) => [...prev, { ...data, id: `ph-${Date.now()}` }])
    }
  }

  const handleDeletePharmacist = async (phId: string) => {
    if (dbOnline && authUser) {
      await api.deletePharmacist(profile.id, phId).catch(() => {})
    }
    setPharmacists((prev) => prev.filter((p) => p.id !== phId))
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

  const handleToggleChecklist = (id: string) => {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((item) => item !== id)
      : [...checkedIds, id]
    setCheckedIds(next)
    persistProfileUpdate({ ...profile, checkedIds: next })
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
  const openGrievanceCount = grievances.filter((g) => g.status === 'open').length

  const licenceDaysLeft = getDaysToExpiry(profile.licenceValidTill)
  const expiringPharmacists = useMemo(() => {
    const list =
      pharmacists.length > 0
        ? pharmacists
        : [
            {
              id: 'primary',
              fullName: profile.pharmacistName,
              qualification: profile.pharmacistQualification,
              uppcRegNumber: profile.uppcRegNumber,
              validTill: profile.pharmacistValidTill,
              shiftHours: '',
            },
          ]
    return list
      .map((p) => ({ ...p, daysLeft: getDaysToExpiry(p.validTill) }))
      .filter((p) => p.daysLeft !== null && p.daysLeft <= 60)
  }, [pharmacists, profile.pharmacistName, profile.pharmacistQualification, profile.uppcRegNumber, profile.pharmacistValidTill])
  const hasLicOrUppcWarning =
    (licenceDaysLeft !== null && licenceDaysLeft <= 60) || expiringPharmacists.length > 0

  const publicUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://up-pharmacomply.vercel.app'
    return `${base}/p/${profile.publicSlug || 'up-pharmacy'}`
  }, [profile.publicSlug])

  const handleDownloadPdf = () => {
    downloadReadinessPdf({ profile, medicines, checkedIds, inspectionLogs, publicUrl })
  }

  const tabMeta = TAB_TITLES[activeTab]

  const setupSteps = [
    {
      step: '1',
      tab: 'store' as AppTab,
      icon: Store,
      title: lang === 'hi' ? 'स्टोर व लाइसेंस विवरण भरें' : 'Add Store & Licence Details',
      desc:
        lang === 'hi'
          ? 'अपना फॉर्म 20/21 नंबर, फार्मासिस्ट फोटो और लाइसेंस PDF अपलोड करें।'
          : 'Enter Form 20/21 numbers, pharmacist photo, and upload licence PDFs.',
      cta: lang === 'hi' ? 'स्टोर सेटअप खोलें' : 'Open Store Setup',
      status: `${documents.length}/4 docs`,
      done: documents.length >= 2,
    },
    {
      step: '2',
      tab: 'stock' as AppTab,
      icon: FileSpreadsheet,
      title: lang === 'hi' ? 'साप्ताहिक दवा स्टॉक अपलोड करें' : 'Upload Weekly Medicine Stock',
      desc:
        lang === 'hi'
          ? 'Marg, Busy, Vyapar या Excel फ़ाइल डालें — कॉलम अपने आप जुड़ जाते हैं।'
          : 'Drop your Excel or CSV export from Marg, Busy, or Vyapar in 1 minute.',
      cta: lang === 'hi' ? 'स्टॉक अपलोड करें' : 'Upload Stock',
      status: stockOverdue ? `${daysSinceUpdate}d overdue` : `${medicines.length} items`,
      done: !stockOverdue && medicines.length > 0,
    },
    {
      step: '3',
      tab: 'qr' as AppTab,
      icon: QrCode,
      title: lang === 'hi' ? 'काउंटर QR पोस्टर प्रिंट करें' : 'Print Counter QR Poster',
      desc:
        lang === 'hi'
          ? 'A4 वॉल पोस्टर, टेंट कार्ड या डेस्क स्टिकर प्रिंट कर बिलिंग काउंटर पर लगाएं।'
          : 'Download or print A4, Tent Card, or Sticker for your billing counter.',
      cta: lang === 'hi' ? 'QR पोस्टर देखें' : 'Print QR Poster',
      status: lang === 'hi' ? '3 साइज़ तैयार' : '3 print sizes',
      done: true,
    },
  ]

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Clean Simple Left Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={navigateTab}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        lang={lang}
        profile={profile}
        medicines={medicines}
        readinessPct={readinessPct}
        openGrievanceCount={openGrievanceCount}
        stockOverdue={stockOverdue}
        authUser={authUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Detailed Sticky Top Navbar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open menu"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span className="hidden sm:inline">UP PharmaComply</span>
                  <span className="hidden text-slate-300 sm:inline">/</span>
                  <span className="truncate font-semibold text-slate-900">
                    {lang === 'hi' ? tabMeta.hi : tabMeta.en}
                  </span>
                </div>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {lang === 'hi' ? tabMeta.subHi : tabMeta.sub}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] xl:flex">
                <Store className="h-3.5 w-3.5 text-teal-700" />
                <span className="font-semibold text-slate-800">{profile.district}</span>
                <span className="text-slate-300">·</span>
                <span className="font-mono text-slate-600 tabular-nums">{profile.form20Licence}</span>
              </div>

              <span
                className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold md:inline-flex ${
                  dbOnline && authUser
                    ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Database className="h-3 w-3" />
                {dbOnline && authUser ? t.dbConnected : t.dbLocal}
              </span>

              <button
                type="button"
                onClick={handleDownloadPdf}
                title={t.pdfBtn}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden md:inline">PDF</span>
              </button>

              {authUser && alerts.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowAlerts((s) => !s)}
                  aria-label="Store reminders"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span className="tabular-nums">{alerts.length}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Languages className="h-3.5 w-3.5 text-slate-500" />
                {lang === 'en' ? 'हिंदी' : 'EN'}
              </button>

              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
              >
                <span className="hidden sm:inline">{t.publicView}</span>
                <span className="sm:hidden">Live</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </header>

        {/* Alerts drawer */}
        {showAlerts && alerts.length > 0 ? (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-3 sm:px-6">
            <div className="mx-auto max-w-5xl">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold text-amber-950">
                  {t.alertsTitle} ({alerts.length})
                </p>
                <button
                  type="button"
                  onClick={() => setShowAlerts(false)}
                  className="text-xs font-semibold text-amber-900 underline"
                >
                  Close
                </button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {alerts.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      a.severity === 'critical'
                        ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : 'border-amber-200 bg-white text-amber-900'
                    }`}
                  >
                    {a.message}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Overdue weekly stock reminder */}
        {stockOverdue ? (
          <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>{t.overdueBannerTitle}:</strong> {t.overdueBannerDesc(daysSinceUpdate)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('stock')}
                className="rounded-lg bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700"
              >
                {t.updateNowBtn}
              </button>
            </div>
          </div>
        ) : null}

        {/* Drug Licence / UPPC Registration Expiry Warning (<=60 days) */}
        {hasLicOrUppcWarning ? (
          <div className="no-print border-b border-rose-200 bg-rose-50 px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-rose-950">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong>
                    {lang === 'hi' ? 'लाइसेंस / UPPC नवीनीकरण अलर्ट:' : 'Renewal Alert (≤60 days):'}
                  </strong>{' '}
                  {licenceDaysLeft !== null && licenceDaysLeft <= 60
                    ? `Drug Licence expires ${licenceDaysLeft < 0 ? 'EXPIRED' : `in ${licenceDaysLeft}d`} (${profile.licenceValidTill}). `
                    : ''}
                  {expiringPharmacists
                    .map(
                      (p) =>
                        `UPPC for ${p.fullName} (${p.uppcRegNumber}) ${
                          p.daysLeft !== null && p.daysLeft < 0
                            ? 'expired'
                            : `expires in ${p.daysLeft}d`
                        }`
                    )
                    .join(' · ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigateTab('store')}
                className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700"
              >
                {lang === 'hi' ? 'विवरण अपडेट करें' : 'Update Dates'}
              </button>
            </div>
          </div>
        ) : null}

        {/* Main Content */}
        <main className="flex-1">
          {activeTab === 'overview' ? (
            <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
              {/* Simple, Clean, Easy-to-Read Welcome Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {lang === 'hi'
                    ? 'यूपी FSDA परिपत्र 3208 (1 नवंबर 2026 से लागू)'
                    : 'UP FSDA Circular 3208 (Effective Nov 1, 2026)'}
                </span>

                <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {t.heroTitle1}{' '}
                  <span className="text-teal-700">{t.heroTitle2}</span>
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {lang === 'hi'
                    ? 'बिना किसी तकनीकी झंझट के अपना ऑनलाइन स्टोर पेज बनाएं, साप्ताहिक दवा स्टॉक अपलोड करें और बिलिंग काउंटर के लिए QR पोस्टर प्रिंट करें।'
                    : 'No technical skills needed. Create your public store verification page, upload weekly medicine stock from Excel, and print your counter QR poster.'}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTab('store')}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    {t.heroCtaBuild}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTab('qr')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <QrCode className="h-4 w-4 text-teal-700" />
                    {t.heroCtaQr}
                  </button>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-teal-700 hover:underline"
                  >
                    {t.heroCtaPreview}
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>

              {/* 4 Clean Light Summary Tiles */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{lang === 'hi' ? 'तैयारी स्कोर' : 'Readiness Score'}</span>
                    <ClipboardCheck className="h-4 w-4 text-teal-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {readinessPct}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {checkedIds.length} / {applicableChecklist.length}{' '}
                    {lang === 'hi' ? 'चेक पूरे' : 'checks done'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{lang === 'hi' ? 'दवाइयां सूची में' : 'Medicines Listed'}</span>
                    <Package className="h-4 w-4 text-teal-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {medicines.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {profile.pharmacyType === 'hospital'
                      ? 'PTR & PTC active'
                      : 'Retail stock mode'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{lang === 'hi' ? 'अपलोड दस्तावेज़' : 'Uploaded Documents'}</span>
                    <FileCheck2 className="h-4 w-4 text-teal-600" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                    {documents.length} / 4
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {lang === 'hi' ? 'लाइसेंस व UPPC फोटो' : 'Licences & UPPC photo'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{lang === 'hi' ? 'अंतिम स्टॉक अपडेट' : 'Last Stock Update'}</span>
                    <ShieldAlert
                      className={`h-4 w-4 ${stockOverdue ? 'text-amber-600' : 'text-emerald-600'}`}
                    />
                  </div>
                  <p
                    className={`mt-2 text-2xl font-bold tabular-nums ${
                      stockOverdue ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {daysSinceUpdate === 0 ? (lang === 'hi' ? 'आज' : 'Today') : `${daysSinceUpdate}d ago`}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {stockOverdue
                      ? lang === 'hi'
                        ? 'अपडेट करना ज़रूरी है'
                        : 'Update needed now'
                      : lang === 'hi'
                      ? '7 दिन नियम के भीतर'
                      : 'Within 7-day rule'}
                  </p>
                </div>
              </div>

              {/* Simple 3-Step Getting Started Cards */}
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {lang === 'hi' ? 'शुरू करने के 3 आसान चरण' : 'Follow These 3 Simple Steps'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {lang === 'hi'
                    ? 'किसी भी कार्ड पर क्लिक करके सीधे वह अनुभाग खोलें।'
                    : 'Click any step below to open that section directly.'}
                </p>

                <div className="mt-4 grid gap-4 md:grid-cols-3">
                  {setupSteps.map((s) => {
                    const Icon = s.icon
                    return (
                      <button
                        key={s.step}
                        type="button"
                        onClick={() => navigateTab(s.tab)}
                        className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-teal-400 hover:bg-teal-50/30"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-100 text-sm font-bold text-teal-800">
                              {s.step}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                s.done
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {s.done ? <CheckCircle2 className="h-3 w-3" /> : null}
                              {s.status}
                            </span>
                          </div>
                          <div className="mt-4 flex items-center gap-2 text-slate-900">
                            <Icon className="h-4 w-4 text-teal-700" />
                            <h3 className="text-base font-bold">{s.title}</h3>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                        </div>
                        <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 group-hover:underline">
                          {s.cta}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Simple Secondary Shortcuts */}
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    tab: 'expiry' as AppTab,
                    label: lang === 'hi' ? 'एक्सपायरी व विज़िट लॉग' : 'Expiry & Visit Log',
                    sub: lang === 'hi' ? '30/60/90 दिन अलर्ट व PDF' : 'Alerts & PDF report',
                  },
                  {
                    tab: 'checklist' as AppTab,
                    label: lang === 'hi' ? 'स्व-जांच ऑडिट' : 'Self-Check Audit',
                    sub: lang === 'hi' ? `${readinessPct}% तैयारी स्कोर` : `${readinessPct}% ready`,
                  },
                  {
                    tab: 'law' as AppTab,
                    label: lang === 'hi' ? 'नियम गाइड व UPPC' : 'Rule Guide & UPPC',
                    sub: lang === 'hi' ? 'परिपत्र 3208 की सरल जानकारी' : 'Simple law summary',
                  },
                ].map((link) => (
                  <button
                    key={link.tab}
                    type="button"
                    onClick={() => navigateTab(link.tab)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-teal-300 hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{link.label}</p>
                      <p className="text-xs text-slate-500">{link.sub}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {activeTab === 'store' ? (
            <div>
              <BranchSwitcherBar
                branches={branches}
                activeBranchId={profile.id}
                onSelect={(id) => void handleSelectBranch(id)}
                onCreate={(d) => void handleCreateBranch(d)}
                onDelete={(id) => void handleDeleteBranch(id)}
              />
              <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
                <PortalBuilderSection
                  profile={profile}
                  pharmacists={pharmacists}
                  onChange={persistProfileUpdate}
                  onAddPharmacist={handleAddPharmacist}
                  onDeletePharmacist={handleDeletePharmacist}
                  onOpenPublicView={() => setPublicModalOpen(true)}
                />
                <DocumentVaultSection
                  documents={documents}
                  lang={lang}
                  onUpload={handleUploadDocument}
                  onDelete={handleDeleteDocument}
                />
                {grievances.length > 0 ? (
                  <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
                    <h3 className="mb-3 text-sm font-bold text-slate-900">
                      Customer Inquiries & Grievances ({openGrievanceCount} open)
                    </h3>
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

                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={() => navigateTab('stock')}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Next Step: Medicine Stock
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'stock' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
              <StockInventorySection
                medicines={medicines}
                stockHistory={stockHistory}
                pharmacyType={profile.pharmacyType}
                lastUpdatedIso={profile.lastStockUpdateIso}
                onAddMedicine={handleAddMedicine}
                onDeleteMedicine={handleDeleteMedicine}
                onBulkImport={handleBulkImport}
                onMarkUpdatedNow={() => void handleMarkUpdatedNow()}
                onResetSample={() => void handleBulkImport(SAMPLE_MEDICINES, 'replace', 'Sample Data Reset')}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigateTab('qr')}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Next Step: Counter QR Poster
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}

          {activeTab === 'qr' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
              <QrPosterSection profile={profile} publicUrl={publicUrl} lang={lang} />
            </div>
          ) : null}

          {activeTab === 'expiry' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
              <ExpiryAndInspectionSection
                medicines={medicines}
                inspectionLogs={inspectionLogs}
                onAddLog={(log) => void handleAddInspectionLog(log)}
                onDeleteLog={(id) => void handleDeleteInspectionLog(id)}
                onDownloadPdf={handleDownloadPdf}
                pdfLabel={t.pdfBtn}
              />
            </div>
          ) : null}

          {activeTab === 'checklist' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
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
            </div>
          ) : null}

          {activeTab === 'law' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
              <LawGuideAndUppcSection />
            </div>
          ) : null}

          {activeTab === 'plans' ? (
            <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
              <PricingSection
                profile={profile}
                lang={lang}
                onSelectPlan={(plan, customSubdomain) =>
                  persistProfileUpdate({ ...profile, plan, customSubdomain })
                }
              />
            </div>
          ) : null}
        </main>

        {/* Detailed 4-Column Light Footer */}
        <footer className="no-print border-t border-slate-200 bg-white text-xs text-slate-600">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {/* Brand & Mandate */}
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 leading-none">UP PharmaComply</p>
                    <p className="mt-0.5 text-[10px] font-medium text-teal-700">
                      All 75 UP Districts
                    </p>
                  </div>
                </div>
                <p className="leading-relaxed text-slate-500">
                  {lang === 'hi'
                    ? 'यूपी के रिटेल मेडिकल स्टोर्स और अस्पताल फार्मेसियों के लिए सरल ऑनलाइन अनुपालन, साप्ताहिक स्टॉक और QR पोस्टर प्लेटफ़ॉर्म।'
                    : 'Built for individual retail chemists and hospital pharmacies in Uttar Pradesh under UP FSDA Circular FSDA/OC/2026-27/3208 (Order No. 838).'}
                </p>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                  <CheckCircle2 className="h-3 w-3" />
                  {lang === 'hi' ? 'बिना लॉगिन सार्वजनिक पेज' : 'Zero-login public page active'}
                </p>
              </div>

              {/* Workspace Links */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'प्लेटफ़ॉर्म अनुभाग' : 'Workspace'}
                </h3>
                <ul className="mt-3 space-y-2">
                  {(
                    [
                      ['overview', 'Home', 'होम'],
                      ['store', 'Store & Documents', 'स्टोर व दस्तावेज़'],
                      ['stock', 'Medicine Stock', 'दवा स्टॉक'],
                      ['qr', 'Counter QR Poster', 'काउंटर QR पोस्टर'],
                      ['expiry', 'Expiry & Visit Log', 'एक्सपायरी व रजिस्टर'],
                      ['checklist', 'Self-Check Audit', 'स्व-जांच ऑडिट'],
                      ['plans', 'Plans & Pricing', 'प्लान्स व शुल्क'],
                    ] as const
                  ).map(([id, en, hi]) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => navigateTab(id)}
                        className="text-slate-600 transition-colors hover:text-teal-700 hover:underline"
                      >
                        {lang === 'hi' ? hi : en}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Official UP Portals & Law */}
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'सरकारी पोर्टल व नियम' : 'Official UP Portals'}
                </h3>
                <ul className="mt-3 space-y-2">
                  <li>
                    <a
                      href="https://fsdaup.gov.in"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-teal-700 hover:underline"
                    >
                      UP FSDA Portal (fsdaup.gov.in)
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://apps.uppc.in/online"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-teal-700 hover:underline"
                    >
                      UPPC Online Registration
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://uppc.up.gov.in"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:text-teal-700 hover:underline"
                    >
                      UP Pharmacy Council (uppc.up.gov.in)
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateTab('law')}
                      className="hover:text-teal-700 hover:underline"
                    >
                      {lang === 'hi' ? 'परिपत्र 3208 / आदेश 838 गाइड' : 'Circular 3208 / Order 838 Guide'}
                    </button>
                  </li>
                  <li className="pt-1 text-[11px] text-slate-500">
                    Issued Oct 1, 2026 · Effective Nov 1, 2026
                  </li>
                </ul>
              </div>

              {/* Helpline & Active Store */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-900">
                  {lang === 'hi' ? 'सहायता व सक्रिय स्टोर' : 'Helpline & Store'}
                </h3>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px]">
                  <p className="font-semibold text-slate-900">{profile.storeName}</p>
                  <p className="mt-0.5 text-slate-500">
                    {profile.district}, UP · {profile.pharmacistName}
                  </p>
                  <p className="mt-1 font-mono text-slate-600 tabular-nums">
                    {profile.form20Licence}
                  </p>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                  >
                    /p/{profile.publicSlug}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`tel:${(profile.inspectorPhone || '1800-180-5533').replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-800 hover:bg-slate-50 tabular-nums"
                  >
                    <Phone className="h-3 w-3 text-teal-700" />
                    {profile.inspectorPhone || '1800-180-5533'}
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent('Hi, I need help setting up my medical store on UP PharmaComply.')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp Support
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <p>
                © {new Date().getFullYear()} <strong>UP PharmaComply</strong>. Independent compliance
                software — verify statutory updates directly with UP FSDA / UPPC.
              </p>
              <div className="flex items-center gap-4">
                <a href={publicUrl} target="_blank" rel="noreferrer" className="hover:text-teal-700 hover:underline">
                  Public Page
                </a>
                <a href="/admin" className="hover:text-teal-700 hover:underline">
                  Sales Console
                </a>
                <span className="font-mono text-slate-400">Order 838</span>
              </div>
            </div>
          </div>
        </footer>
      </div>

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
