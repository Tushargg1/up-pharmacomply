import {
  Building2,
  ClipboardCheck,
  Crown,
  ExternalLink,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Phone,
  QrCode,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react'
import { getDaysToExpiry, type MedicineItem, type PharmacyProfile } from '@/data/upLawData'
import type { AuthUser } from '@/lib/api'
import type { Lang } from '@/lib/i18n'

export type AppTab =
  | 'overview'
  | 'store'
  | 'stock'
  | 'qr'
  | 'expiry'
  | 'checklist'
  | 'law'
  | 'plans'

interface AppSidebarProps {
  activeTab: AppTab
  onSelectTab: (tab: AppTab) => void
  mobileOpen: boolean
  onCloseMobile: () => void
  lang: Lang
  profile: PharmacyProfile
  medicines: MedicineItem[]
  readinessPct: number
  openGrievanceCount: number
  stockOverdue: boolean
  authUser: AuthUser | null
  onOpenAuth: () => void
  onSignOut: () => void
}

interface NavItem {
  id: AppTab
  label: string
  labelHi: string
  hint: string
  hintHi: string
  icon: typeof Home
  badge?: string
  badgeTone?: 'amber' | 'teal' | 'rose' | 'slate'
}

interface NavGroup {
  heading: string
  headingHi: string
  items: NavItem[]
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  lang,
  profile,
  medicines,
  readinessPct,
  openGrievanceCount,
  stockOverdue,
  authUser,
  onOpenAuth,
  onSignOut,
}: AppSidebarProps) {
  const expiringCount = medicines.filter((m) => {
    const d = getDaysToExpiry(m.expiry)
    return d !== null && d <= 60
  }).length

  const groups: NavGroup[] = [
    {
      heading: 'Store Setup',
      headingHi: 'स्टोर सेटअप',
      items: [
        {
          id: 'overview',
          label: 'Home',
          labelHi: 'होम',
          hint: 'Summary & 3 steps',
          hintHi: 'सारांश व 3 चरण',
          icon: Home,
        },
        {
          id: 'store',
          label: 'Store & Documents',
          labelHi: 'स्टोर व दस्तावेज़',
          hint: 'Licences, roster & PDFs',
          hintHi: 'लाइसेंस, रोस्टर व PDF',
          icon: Store,
          badge: openGrievanceCount > 0 ? `${openGrievanceCount} msg` : undefined,
          badgeTone: 'rose',
        },
        {
          id: 'stock',
          label: 'Medicine Stock',
          labelHi: 'दवा स्टॉक',
          hint: 'Excel sync, PTR/PTC/MRP',
          hintHi: 'Excel सिंक व मूल्य',
          icon: Package,
          badge: stockOverdue ? 'Due' : `${medicines.length}`,
          badgeTone: stockOverdue ? 'amber' : 'slate',
        },
        {
          id: 'qr',
          label: 'Counter QR Poster',
          labelHi: 'काउंटर QR पोस्टर',
          hint: 'A4, Tent & Sticker',
          hintHi: 'A4, टेंट व स्टिकर',
          icon: QrCode,
        },
      ],
    },
    {
      heading: 'Inspection & Law',
      headingHi: 'निरीक्षण और नियम',
      items: [
        {
          id: 'expiry',
          label: 'Expiry & Visit Log',
          labelHi: 'एक्सपायरी व रजिस्टर',
          hint: '30/60/90d alerts & log',
          hintHi: 'एक्सपायरी अलर्ट व लॉग',
          icon: ShieldAlert,
          badge: expiringCount > 0 ? `${expiringCount}` : undefined,
          badgeTone: 'amber',
        },
        {
          id: 'checklist',
          label: 'Self-Check Audit',
          labelHi: 'स्व-जांच ऑडिट',
          hint: 'Circular 3208 checks',
          hintHi: 'परिपत्र 3208 जांच',
          icon: ClipboardCheck,
          badge: `${readinessPct}%`,
          badgeTone: 'teal',
        },
        {
          id: 'law',
          label: 'Rule Guide & UPPC',
          labelHi: 'नियम गाइड व UPPC',
          hint: 'Order 838 & portal help',
          hintHi: 'आदेश 838 व पोर्टल गाइड',
          icon: Scale,
        },
      ],
    },
    {
      heading: 'Account',
      headingHi: 'अकाउंट',
      items: [
        {
          id: 'plans',
          label: 'Plans & Pricing',
          labelHi: 'प्लान्स व शुल्क',
          hint: 'Retail, Hospital & Chain',
          hintHi: 'रिटेल, अस्पताल व चेन',
          icon: Crown,
          badge: (profile.plan || 'hospital').toUpperCase(),
          badgeTone: 'slate',
        },
      ],
    },
  ]

  const content = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <button
          type="button"
          onClick={() => {
            onSelectTab('overview')
            onCloseMobile()
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 leading-none">
              UP PharmaComply
            </p>
            <p className="mt-1 text-[10px] font-medium text-teal-700">
              Circular 3208 · Order 838
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Compact readiness progress card */}
      <div className="shrink-0 border-b border-slate-100 px-3.5 py-3">
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-slate-700">
              {lang === 'hi' ? 'निरीक्षण तैयारी' : 'Inspection Readiness'}
            </span>
            <span className="font-mono font-bold text-teal-800 tabular-nums">{readinessPct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                readinessPct >= 80 ? 'bg-emerald-600' : readinessPct >= 50 ? 'bg-teal-600' : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, readinessPct))}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  stockOverdue ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
              {stockOverdue
                ? lang === 'hi'
                  ? 'स्टॉक अपडेट बाकी'
                  : 'Stock update due'
                : lang === 'hi'
                ? '7-दिन नियम ठीक है'
                : '7-day sync OK'}
            </span>
            <span className="font-medium text-slate-600">
              {profile.pharmacyType === 'hospital' ? 'Hospital' : 'Retail'}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Workspace sections" className="flex-1 space-y-5 overflow-y-auto px-3 py-3.5">
        {groups.map((group) => (
          <div key={group.heading}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              {lang === 'hi' ? group.headingHi : group.heading}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                const badgeCls =
                  item.badgeTone === 'amber'
                    ? 'bg-amber-100 text-amber-800'
                    : item.badgeTone === 'rose'
                    ? 'bg-rose-100 text-rose-800'
                    : item.badgeTone === 'teal'
                    ? active
                      ? 'bg-teal-200/70 text-teal-900'
                      : 'bg-teal-50 text-teal-800'
                    : 'bg-slate-100 text-slate-600'

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id)
                        onCloseMobile()
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'bg-teal-50 text-teal-900 ring-1 ring-teal-200'
                          : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold leading-tight">
                            {lang === 'hi' ? item.labelHi : item.label}
                          </span>
                          <span className="block truncate text-[10px] text-slate-500">
                            {lang === 'hi' ? item.hintHi : item.hint}
                          </span>
                        </span>
                      </span>
                      {item.badge ? (
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${badgeCls}`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}

        {authUser?.role === 'superadmin' ? (
          <div>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              {lang === 'hi' ? 'प्रबंधन' : 'Reseller'}
            </p>
            <a
              href="/admin"
              className="flex items-center gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100"
            >
              <LayoutDashboard className="h-4 w-4 text-indigo-600" />
              <span>{lang === 'hi' ? 'सेल्स कंसोल (/admin)' : 'Sales Console (/admin)'}</span>
            </a>
          </div>
        ) : null}

        {/* Official Portals & Helpline Quick Links */}
        <div className="border-t border-slate-100 pt-3">
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            {lang === 'hi' ? 'सरकारी पोर्टल व हेल्पलाइन' : 'Official Links'}
          </p>
          <div className="space-y-1 px-1 text-[11px]">
            <a
              href="https://fsdaup.gov.in"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-teal-800"
            >
              <span>UP FSDA Portal</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
            <a
              href="https://apps.uppc.in/online"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-teal-800"
            >
              <span>UPPC Registration</span>
              <ExternalLink className="h-3 w-3 text-slate-400" />
            </a>
            <a
              href={`tel:${(profile.inspectorPhone || '1800-180-5533').replace(/[^\d+]/g, '')}`}
              className="flex items-center justify-between rounded-md px-2 py-1 font-mono text-teal-800 hover:bg-teal-50 tabular-nums"
            >
              <span className="inline-flex items-center gap-1.5 font-sans font-medium text-slate-600">
                <Phone className="h-3 w-3 text-teal-700" />
                Helpline
              </span>
              <span className="font-semibold">{profile.inspectorPhone || '1800-180-5533'}</span>
            </a>
          </div>
        </div>
      </nav>

      {/* Active store & auth footer */}
      <div className="shrink-0 border-t border-slate-200 bg-slate-50/80 p-3">
        <div className="mb-2.5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-slate-900">{profile.storeName}</p>
            <p className="truncate text-[10px] text-slate-500">
              {profile.district}, UP · {profile.pharmacistName}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400 tabular-nums">
              {profile.form20Licence}
            </p>
          </div>
        </div>

        {authUser ? (
          <div className="space-y-1.5">
            <p className="truncate px-1 text-[10px] text-slate-500">
              Signed in: <strong className="text-slate-700">{authUser.email}</strong>
            </p>
            <button
              type="button"
              onClick={onSignOut}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'लॉग आउट' : 'Logout'}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenAuth()
              onCloseMobile()
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
          >
            <Lock className="h-3.5 w-3.5" />
            {lang === 'hi' ? 'स्टोर लॉगिन' : 'Store Login'}
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="no-print hidden w-68 shrink-0 border-r border-slate-200 lg:sticky lg:top-0 lg:block lg:h-screen">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">{content}</aside>
        </div>
      ) : null}
    </>
  )
}
