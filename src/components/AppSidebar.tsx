import {
  Building2,
  ClipboardCheck,
  Crown,
  Home,
  LayoutDashboard,
  LogOut,
  Lock,
  Package,
  QrCode,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react'
import type { PharmacyProfile } from '@/data/upLawData'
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
  readinessPct: number
  openGrievanceCount: number
  stockOverdue: boolean
  authUser: AuthUser | null
  onOpenAuth: () => void
  onSignOut: () => void
}

interface NavGroup {
  heading: string
  headingHi: string
  items: {
    id: AppTab
    label: string
    labelHi: string
    icon: typeof Home
    badge?: string
    badgeTone?: 'amber' | 'teal' | 'rose'
  }[]
}

export function AppSidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
  lang,
  profile,
  readinessPct,
  openGrievanceCount,
  stockOverdue,
  authUser,
  onOpenAuth,
  onSignOut,
}: AppSidebarProps) {
  const groups: NavGroup[] = [
    {
      heading: 'My Store Setup',
      headingHi: 'मेरा स्टोर सेटअप',
      items: [
        { id: 'overview', label: 'Home', labelHi: 'होम', icon: Home },
        {
          id: 'store',
          label: 'Store & Documents',
          labelHi: 'स्टोर व दस्तावेज़',
          icon: Store,
          badge: openGrievanceCount > 0 ? String(openGrievanceCount) : undefined,
          badgeTone: 'rose',
        },
        {
          id: 'stock',
          label: 'Medicine Stock',
          labelHi: 'दवा स्टॉक',
          icon: Package,
          badge: stockOverdue ? 'Due' : undefined,
          badgeTone: 'amber',
        },
        { id: 'qr', label: 'Counter QR Poster', labelHi: 'काउंटर QR पोस्टर', icon: QrCode },
      ],
    },
    {
      heading: 'Inspection & Law',
      headingHi: 'निरीक्षण और नियम',
      items: [
        { id: 'expiry', label: 'Expiry & Visit Log', labelHi: 'एक्सपायरी व रजिस्टर', icon: ShieldAlert },
        {
          id: 'checklist',
          label: 'Self-Check Audit',
          labelHi: 'स्व-जांच ऑडिट',
          icon: ClipboardCheck,
          badge: `${readinessPct}%`,
          badgeTone: 'teal',
        },
        { id: 'law', label: 'Rule Guide & UPPC', labelHi: 'नियम गाइड व UPPC', icon: Scale },
      ],
    },
    {
      heading: 'Account',
      headingHi: 'अकाउंट',
      items: [
        { id: 'plans', label: 'Plans & Pricing', labelHi: 'प्लान्स व शुल्क', icon: Crown },
      ],
    },
  ]

  const content = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <button
          type="button"
          onClick={() => {
            onSelectTab('overview')
            onCloseMobile()
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-700 to-slate-950 text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-slate-950 leading-none">
              UP PharmaComply
            </p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-wider text-teal-700 uppercase">
              {lang === 'hi' ? 'यूपी मेडिकल स्टोर सुइट' : 'For UP Medical Stores'}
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

      {/* Navigation groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.heading}>
            <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {lang === 'hi' ? group.headingHi : group.heading}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                const badgeCls =
                  item.badgeTone === 'amber'
                    ? 'bg-amber-100 text-amber-800'
                    : item.badgeTone === 'rose'
                    ? 'bg-rose-100 text-rose-800'
                    : active
                    ? 'bg-white/20 text-teal-100'
                    : 'bg-teal-50 text-teal-800'

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id)
                        onCloseMobile()
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                        active
                          ? 'bg-teal-950 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-teal-300' : 'text-slate-400'}`}
                        />
                        <span className="truncate">{lang === 'hi' ? item.labelHi : item.label}</span>
                      </span>
                      {item.badge ? (
                        <span className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${badgeCls}`}>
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
            <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              {lang === 'hi' ? 'प्रबंधन' : 'Reseller'}
            </p>
            <a
              href="/admin"
              className="flex items-center gap-2.5 rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-bold text-indigo-900 ring-1 ring-indigo-200/80 transition-colors hover:bg-indigo-100"
            >
              <LayoutDashboard className="h-4 w-4 text-indigo-600" />
              {lang === 'hi' ? 'सेल्स कंसोल' : 'Sales Console'}
            </a>
          </div>
        ) : null}
      </nav>

      {/* Active store & auth footer */}
      <div className="border-t border-slate-200 bg-slate-50/80 p-3">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <Building2 className="h-4 w-4 shrink-0 text-teal-600" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-slate-900">{profile.storeName}</p>
            <p className="truncate text-[10px] text-slate-500">
              {profile.district} · {profile.pharmacyType === 'hospital' ? 'Hospital' : 'Retail'}
            </p>
          </div>
        </div>

        {authUser ? (
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            {lang === 'hi' ? 'लॉग आउट' : 'Logout'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onOpenAuth()
              onCloseMobile()
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-teal-800"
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
      <aside className="no-print hidden w-64 shrink-0 border-r border-slate-200 lg:sticky lg:top-0 lg:block lg:h-screen">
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
