import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  Lock,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { api, getStoredToken, setStoredToken, type AdminOverview, type AdminStoreRow } from '@/lib/api'
import { AuthModal } from './AuthModal'

/**
 * Private Super-Admin / Reseller Sales Console at /admin
 * Manage all signed-up UP pharmacies, trials, paid subscriptions, MRR & WhatsApp renewals.
 */
export function SuperAdminPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [needAuth, setNeedAuth] = useState(false)
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'trial' | 'past_due' | 'overdue'>('all')
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [toast, setToast] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.adminOverview()
      setOverview(data)
      setNeedAuth(false)
    } catch (err) {
      const status = (err as { status?: number }).status
      if (status === 401 || status === 403) {
        setNeedAuth(true)
        setError(status === 403 ? 'Sign in with a super-admin account to view the reseller console.' : '')
      } else {
        setError(err instanceof Error ? err.message : 'Unable to reach API.')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!getStoredToken()) {
      setLoading(false)
      setNeedAuth(true)
      return
    }
    void load()
  }, [])

  const filteredStores = useMemo(() => {
    if (!overview) return []
    const q = search.trim().toLowerCase()
    return overview.stores.filter((s) => {
      if (statusFilter === 'overdue' && !s.isOverdue) return false
      if (['active', 'trial', 'past_due'].includes(statusFilter) && s.subscriptionStatus !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        s.storeName.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q) ||
        s.ownerName.toLowerCase().includes(q) ||
        s.form20Licence.toLowerCase().includes(q)
      )
    })
  }, [overview, search, statusFilter])

  const handleStatusChange = async (
    storeId: string,
    subscriptionStatus: 'trial' | 'active' | 'past_due'
  ) => {
    try {
      await api.adminUpdateStore(storeId, { subscriptionStatus })
      setToast(`Updated subscription status → ${subscriptionStatus.toUpperCase()}`)
      setTimeout(() => setToast(''), 2400)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed')
    }
  }

  const handleSendWhatsApp = async (store: AdminStoreRow) => {
    setSendingId(store.id)
    try {
      const origin = window.location.origin
      const msg = store.isOverdue
        ? `Hello ${store.storeName}! Your UP FSDA Circular 3208 weekly stock update is overdue by ${store.daysSinceUpdate} day(s). Please upload your Marg/Busy/Vyapar Excel today: ${origin}/p/${store.publicSlug}`
        : `Hello ${store.storeName}! Friendly reminder from UP PharmaComply regarding your ${(store.plan || 'hospital').toUpperCase()} subscription (${store.subscriptionStatus}). Live page: ${origin}/p/${store.publicSlug}`
      const res = await api.sendWhatsAppReminder(store.id, msg)
      setToast(
        res.deliveryStatus === 'sent'
          ? `WhatsApp sent via ${res.provider} to ${store.storeName}!`
          : `Queued reminder (${res.provider}). Opening WhatsApp link...`
      )
      setTimeout(() => setToast(''), 3000)
      if (res.deliveryStatus !== 'sent') {
        window.open(res.waMeUrl, '_blank', 'noreferrer')
      }
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reminder failed')
    } finally {
      setSendingId(null)
    }
  }

  if (needAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-slate-900">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
            Sales &amp; Customer Console
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || 'Sign in with your super-admin account to manage signed-up UP pharmacies.'}
          </p>
          <a href="/" className="mt-4 inline-block text-xs font-semibold text-teal-700 hover:underline">
            ← Back to UP PharmaComply
          </a>
        </div>
        <AuthModal
          onSuccess={() => void load()}
          onClose={() => {
            window.location.href = '/'
          }}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </a>
            <div>
              <h1 className="flex items-center gap-1.5 text-base font-extrabold text-slate-950">
                <ShieldCheck className="h-5 w-5 text-teal-600" />
                UP PharmaComply — Sales & Customer Console
              </h1>
              <p className="text-[11px] text-slate-500">
                Private reseller overview across all signed-up UP medical stores & pharmacies
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStoredToken(null)
              window.location.href = '/'
            }}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {toast ? (
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200">
            {toast}
          </div>
        ) : null}
        {error ? (
          <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 ring-1 ring-rose-200">
            {error}
          </div>
        ) : null}

        {loading || !overview ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading customer console...</div>
        ) : (
          <>
            {/* KPI Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'Total Stores', val: overview.stats.totalStores, icon: Building2, tone: 'text-slate-900' },
                { label: 'Active Paid', val: overview.stats.activeCount, icon: CheckCircle2, tone: 'text-emerald-700' },
                { label: 'On Free Trial', val: overview.stats.trialCount, icon: Users, tone: 'text-sky-700' },
                { label: 'Overdue >6d', val: overview.stats.overdueCount, icon: AlertTriangle, tone: 'text-amber-700' },
                { label: 'Est. Monthly MRR', val: `₹${overview.stats.mrrInr.toLocaleString('en-IN')}`, icon: IndianRupee, tone: 'text-teal-700' },
              ].map((kpi) => {
                const Icon = kpi.icon
                return (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      <span>{kpi.label}</span>
                      <Icon className="h-4 w-4 text-slate-400" />
                    </div>
                    <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${kpi.tone}`}>
                      {kpi.val}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* Filter bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search store, district, owner, or Form 20 licence..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-teal-600"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'active', 'trial', 'past_due', 'overdue'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`rounded-xl px-3 py-2 text-xs font-bold capitalize transition-colors ${
                      statusFilter === f
                        ? 'bg-slate-900 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {f.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Customer Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3.5">Store & District</th>
                      <th className="px-4 py-3.5">Owner & Licence</th>
                      <th className="px-4 py-3.5">Plan</th>
                      <th className="px-4 py-3.5">Stock Age</th>
                      <th className="px-4 py-3.5">Docs / Inquiries</th>
                      <th className="px-4 py-3.5">Subscription</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStores.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-slate-900">{s.storeName}</p>
                          <p className="text-slate-500">
                            {s.district}, UP · {s.pharmacyType === 'hospital' ? 'Hospital' : 'Retail'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-slate-800">{s.ownerName}</p>
                          <p className="font-mono text-[11px] text-slate-500">{s.form20Licence}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-teal-900 uppercase ring-1 ring-teal-200">
                            {s.plan}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono font-bold ${
                              s.isOverdue
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {s.daysSinceUpdate}d {s.isOverdue ? 'OVERDUE' : 'OK'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-600">
                          {s.docCount}/4 docs · {s.openGrievances} open
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            value={s.subscriptionStatus || 'trial'}
                            onChange={(e) =>
                              void handleStatusChange(
                                s.id,
                                e.target.value as 'trial' | 'active' | 'past_due'
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold outline-none focus:border-teal-600"
                          >
                            <option value="trial">Trial</option>
                            <option value="active">Active Paid</option>
                            <option value="past_due">Past Due</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={sendingId === s.id}
                              onClick={() => void handleSendWhatsApp(s)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Remind
                            </button>
                            <a
                              href={`/p/${s.publicSlug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Automated WhatsApp Reminder Log */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Send className="h-4 w-4 text-teal-600" />
                Recent Automated WhatsApp Reminders ({overview.recentReminders.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {overview.recentReminders.length === 0 ? (
                  <p className="py-4 text-slate-500">No reminders dispatched yet.</p>
                ) : (
                  overview.recentReminders.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900">{r.storeName}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-500">
                          {r.recipientPhone}
                        </span>
                        <p className="truncate text-slate-600">{r.message}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                        {r.provider} · {r.deliveryStatus}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
