import { useState } from 'react'
import {
  BadgeCheck,
  Clock,
  Languages,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import type { MedicineItem, PharmacyProfile } from '@/data/upLawData'
import { COPY, type Lang } from '@/lib/i18n'

interface PublicConsumerViewProps {
  profile: PharmacyProfile
  medicines: MedicineItem[]
  lang: Lang
  onToggleLang: () => void
  onClose: () => void
}

export function PublicConsumerView({
  profile,
  medicines,
  lang,
  onToggleLang,
  onClose,
}: PublicConsumerViewProps) {
  const t = COPY[lang]
  const [search, setSearch] = useState('')
  const isHospital = profile.pharmacyType === 'hospital'

  const visibleMedicines = medicines.filter((m) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      m.brandName.toLowerCase().includes(q) ||
      m.genericName.toLowerCase().includes(q) ||
      m.manufacturer.toLowerCase().includes(q)
    )
  })

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Consumer Public Compliance View"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm sm:p-6"
    >
      <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-teal-50/70 p-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.publicVerifiedBadge}
            </span>
            <h2 className="mt-3 text-2xl font-bold text-slate-900">{profile.storeName}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {profile.licenceHolderName} · {profile.district}, UP
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Languages className="h-4 w-4" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close public view"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                {t.publicLicenceHeading}
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-slate-900">
                Form 20/20B: {profile.form20Licence}
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                Form 21/21B: {profile.form21Licence}
              </p>
              <p className="mt-2 text-xs text-slate-600">Valid till {profile.licenceValidTill}</p>
              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-600">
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

            <div className="flex items-center gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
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
                <p className="text-[11px] font-bold tracking-wider text-teal-800 uppercase">
                  {t.publicPharmacistHeading}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-slate-900">
                  {profile.pharmacistName}
                  <BadgeCheck className="h-5 w-5 text-teal-600" />
                </p>
                <p className="text-sm font-medium text-teal-900">
                  {profile.pharmacistQualification}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-700">
                  {profile.uppcRegNumber} · Valid {profile.pharmacistValidTill}
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isHospital ? t.publicStockHeadingHospital : t.publicStockHeadingRetail}
                </h3>
                <p className="text-xs text-slate-500">
                  {t.lastUpdatedLabel}:{' '}
                  {new Date(profile.lastStockUpdateIso).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              <div className="relative w-full sm:w-64">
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

            <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                <tr className="bg-slate-100 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                    <th className="px-3.5 py-2.5">Brand & Generic</th>
                    <th className="px-3.5 py-2.5">Manufacturer</th>
                    {isHospital ? (
                      <>
                        <th className="px-3.5 py-2.5 text-right">PTR</th>
                        <th className="px-3.5 py-2.5 text-right">PTC</th>
                        <th className="px-3.5 py-2.5 text-right">MRP</th>
                      </>
                    ) : (
                      <th className="px-3.5 py-2.5 text-right">MRP</th>
                    )}
                    <th className="px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleMedicines.map((m) => (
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
