import { useEffect, useState } from 'react'
import {
  BadgeCheck,
  Clock,
  Languages,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react'
import {
  SAMPLE_BRANCHES,
  SAMPLE_MEDICINES,
  type MedicineItem,
  type PharmacyProfile,
} from '@/data/upLawData'
import { api } from '@/lib/api'
import { COPY, type Lang } from '@/lib/i18n'

interface PublicStandalonePageProps {
  slug: string
}

/**
 * Dedicated zero-login standalone consumer verification page at /p/:slug
 * Meets UP FSDA Circular No. FSDA/OC/2026-27/3208 with ZERO admin controls.
 */
export function PublicStandalonePage({ slug }: PublicStandalonePageProps) {
  const [lang, setLang] = useState<Lang>('en')
  const t = COPY[lang]
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<PharmacyProfile | null>(null)
  const [medicines, setMedicines] = useState<MedicineItem[]>([])
  const [search, setSearch] = useState('')
  const [isFallback, setIsFallback] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const res = await api.getPublicBySlug(slug)
        if (!cancelled) {
          setProfile(res.profile)
          setMedicines(res.medicines)
          setIsFallback(false)
        }
      } catch {
        if (!cancelled) {
          const fallback =
            SAMPLE_BRANCHES.find((b) => b.publicSlug === slug || b.customSubdomain === slug) ||
            SAMPLE_BRANCHES[0]
          setProfile(fallback)
          setMedicines(SAMPLE_MEDICINES)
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

  const pageUrl = typeof window !== 'undefined' ? window.location.href : ''
  const waUrl = `https://wa.me/?text=${encodeURIComponent(
    `${profile.storeName} — Verified UP FSDA Circular 3208 Page:\n${pageUrl}`
  )}`

  return (
    <div className="min-h-screen bg-slate-100 pb-14">
      <header className="bg-gradient-to-br from-[#041f24] via-teal-950 to-slate-950 px-4 py-7 text-white sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-start justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.publicVerifiedBadge}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
              >
                <Languages className="h-3.5 w-3.5" />
                {lang === 'en' ? 'हिंदी' : 'EN'}
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Share
              </a>
            </div>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {profile.storeName}
          </h1>
          <p className="mt-1 text-sm text-teal-200/90">
            {profile.licenceHolderName} · {profile.district}, Uttar Pradesh
            {isFallback ? ' · (Offline Sample Preview)' : ''}
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-4 max-w-4xl space-y-5 px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              {t.publicLicenceHeading}
            </p>
            <p className="mt-2 font-mono text-sm font-bold text-slate-900">
              Form 20 / 20B: {profile.form20Licence}
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
              Form 21 / 21B: {profile.form21Licence}
            </p>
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

          <div className="flex items-center gap-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-md">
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
        </div>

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
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.publicSearchPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                <tr>
                  <th className="px-3.5 py-2.5">Brand & Generic</th>
                  <th className="px-3.5 py-2.5">Manufacturer</th>
                  {isHospital ? (
                    <>
                      <th className="px-3.5 py-2.5 text-right">PTR (₹)</th>
                      <th className="px-3.5 py-2.5 text-right">PTC (₹)</th>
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
                    <td colSpan={isHospital ? 5 : 4} className="px-4 py-8 text-center text-slate-500">
                      No matching medicines found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((m) => (
                    <tr key={m.id}>
                      <td className="px-3.5 py-2.5">
                        <div className="font-bold text-slate-900">{m.brandName}</div>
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Public compliance record served with zero login under UP FSDA Circular
          FSDA/OC/2026-27/3208. Powered by{' '}
          <a href="/" className="font-semibold text-teal-700 underline">
            UP PharmaComply
          </a>
          .
        </p>
      </main>
    </div>
  )
}
