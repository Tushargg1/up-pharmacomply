import { useState } from 'react'
import {
  BadgeCheck,
  Building2,
  Clock,
  FileText,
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

  const licenceRows = [
    { label: 'Form 20 (Retail)', value: profile.form20Licence },
    { label: 'Form 21 (Retail)', value: profile.form21Licence },
    ...(profile.form20bLicence ? [{ label: 'Form 20B', value: profile.form20bLicence }] : []),
    ...(profile.form21bLicence ? [{ label: 'Form 21B', value: profile.form21bLicence }] : []),
    { label: 'Valid Till', value: profile.licenceValidTill },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Consumer Public Compliance View"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-xs sm:p-6"
    >
      <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200/80">
                <ShieldCheck className="h-3.5 w-3.5" />
                Order No. 838 · Circular 3208
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                <Building2 className="h-3 w-3 text-slate-500" />
                {isHospital ? 'Hospital Pharmacy' : 'Retail Store'}
              </span>
            </div>
            <h2 className="mt-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {profile.storeName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {profile.licenceHolderName} · {profile.district}, Uttar Pradesh
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Languages className="h-3.5 w-3.5 text-slate-500" />
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close public view"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid items-stretch gap-4 sm:grid-cols-2">
            {/* Licence Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2.5 text-xs font-semibold text-slate-900">
                  <FileText className="h-3.5 w-3.5 text-teal-700" />
                  {t.publicLicenceHeading}
                </div>
                <dl className="mt-2 divide-y divide-slate-100 text-xs">
                  {licenceRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-2 py-1.5">
                      <dt className="text-slate-500">{row.label}</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                        {row.value || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{profile.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="font-mono tabular-nums">{profile.phone}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{profile.openingHours}</span>
                </p>
              </div>
            </div>

            {/* Pharmacist Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs font-semibold text-slate-900">
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="h-3.5 w-3.5 text-teal-700" />
                    {t.publicPharmacistHeading}
                  </span>
                  <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                    UPPC Verified
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-3.5">
                  {profile.pharmacistPhotoUrl ? (
                    <img
                      src={profile.pharmacistPhotoUrl}
                      alt={profile.pharmacistName}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                    />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white">
                      {profile.pharmacistName
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                      <span className="truncate">{profile.pharmacistName}</span>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" />
                    </p>
                    <p className="text-xs font-medium text-teal-800">
                      {profile.pharmacistQualification}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                      {profile.uppcRegNumber} · Valid {profile.pharmacistValidTill}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                Counter Duty Hours: <span className="font-medium text-slate-700">{profile.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Medicine Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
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
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search brand, generic, or company"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="max-h-72 overflow-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Brand &amp; Generic</th>
                    <th className="px-4 py-2.5">Manufacturer</th>
                    <th className="px-4 py-2.5">Schedule</th>
                    {isHospital ? (
                      <>
                        <th className="px-4 py-2.5 text-right">PTR (₹)</th>
                        <th className="px-4 py-2.5 text-right">PTC (₹)</th>
                        <th className="px-4 py-2.5 text-right">MRP (₹)</th>
                      </>
                    ) : (
                      <th className="px-4 py-2.5 text-right">MRP (₹)</th>
                    )}
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleMedicines.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900">{m.brandName}</div>
                        <div className="text-[11px] text-slate-500">{m.genericName}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{m.manufacturer}</td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {m.scheduleTag || 'Rx'}
                        </span>
                      </td>
                      {isHospital ? (
                        <>
                          <td className="px-4 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                            ₹{m.ptr.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono font-semibold text-teal-800 tabular-nums">
                            ₹{m.ptc.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                            ₹{m.mrp.toFixed(2)}
                          </td>
                        </>
                      ) : (
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          ₹{m.mrp.toFixed(2)}
                        </td>
                      )}
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            m.status === 'In Stock'
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80'
                              : m.status === 'Low Stock'
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80'
                              : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80'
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
