import { type ChangeEvent } from 'react'
import {
  BadgeCheck,
  Building2,
  Camera,
  Clock,
  ExternalLink,
  FileBadge2,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  UserCheck,
} from 'lucide-react'
import { UP_DISTRICTS, type PharmacyProfile } from '@/data/upLawData'
import { BorderBeam } from './ui/border-beam'
import { UiverseToggle } from './ui/uiverse-controls'

interface PortalBuilderSectionProps {
  profile: PharmacyProfile
  onChange: (next: PharmacyProfile) => void
  onOpenPublicView: () => void
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48)
}

export function PortalBuilderSection({
  profile,
  onChange,
  onOpenPublicView,
}: PortalBuilderSectionProps) {
  const update = <K extends keyof PharmacyProfile>(key: K, value: PharmacyProfile[K]) => {
    const next: PharmacyProfile = { ...profile, [key]: value }
    if (key === 'storeName' || key === 'district') {
      next.publicSlug = slugify(`${next.storeName}-${next.district}`) || 'up-pharmacy'
    }
    onChange(next)
  }

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 1.5 * 1024 * 1024) {
      alert('Please choose an image smaller than 1.5 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        update('pharmacistPhotoUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const isHospital = profile.pharmacyType === 'hospital'
  const lastUpdatedText = new Date(profile.lastStockUpdateIso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <section id="builder" className="scroll-mt-20 py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
            <FileBadge2 className="h-3.5 w-3.5" />
            Mandatory Public Disclosure Builder
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Build Your Zero-Login Compliance Page
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Fill in your drug licence and UPPC-registered pharmacist details. Everything saves
            automatically in your browser and updates your live public card & counter QR poster.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <Store className={isHospital ? 'h-4 w-4 text-slate-400' : 'h-4 w-4 text-teal-600'} />
          <UiverseToggle
            id="pharmacy-type-toggle"
            checked={isHospital}
            onChange={(checked) => update('pharmacyType', checked ? 'hospital' : 'retail')}
            label={isHospital ? 'Hospital Pharmacy (PTR/PTC)' : 'Retail Medical Store'}
          />
          <Building2 className={isHospital ? 'h-4 w-4 text-teal-600' : 'h-4 w-4 text-slate-400'} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Pharmacy / Firm Name (exact match to drug licence)
              </label>
              <input
                type="text"
                value={profile.storeName}
                onChange={(e) => update('storeName', e.target.value)}
                placeholder="e.g. Arogya Jan Seva Pharmacy"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Licence Holder / Proprietor Name
              </label>
              <input
                type="text"
                value={profile.licenceHolderName}
                onChange={(e) => update('licenceHolderName', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                UP District (75 Districts)
              </label>
              <select
                value={profile.district}
                onChange={(e) => update('district', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              >
                {UP_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Drug Licence No. (Form 20 / 20B)
              </label>
              <input
                type="text"
                value={profile.form20Licence}
                onChange={(e) => update('form20Licence', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Drug Licence No. (Form 21 / 21B)
              </label>
              <input
                type="text"
                value={profile.form21Licence}
                onChange={(e) => update('form21Licence', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Licence Valid Till
              </label>
              <input
                type="date"
                value={profile.licenceValidTill}
                onChange={(e) => update('licenceValidTill', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Opening Hours
              </label>
              <input
                type="text"
                value={profile.openingHours}
                onChange={(e) => update('openingHours', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Complete Licensed Premises Address
              </label>
              <textarea
                rows={2}
                value={profile.address}
                onChange={(e) => update('address', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Contact Phone
              </label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => update('phone', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Compliance Email
              </label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => update('email', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>

          <hr className="my-6 border-slate-200" />

          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserCheck className="h-4 w-4 text-teal-600" />
            Registered Pharmacist Credentials (UPPC)
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Pharmacist Full Name
              </label>
              <input
                type="text"
                value={profile.pharmacistName}
                onChange={(e) => update('pharmacistName', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Qualification
              </label>
              <select
                value={profile.pharmacistQualification}
                onChange={(e) => update('pharmacistQualification', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              >
                <option value="D.Pharm">D.Pharm</option>
                <option value="B.Pharm">B.Pharm</option>
                <option value="B.Pharm (Hons)">B.Pharm (Hons)</option>
                <option value="M.Pharm">M.Pharm</option>
                <option value="Pharm.D">Pharm.D</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                UPPC Registration Number
              </label>
              <input
                type="text"
                value={profile.uppcRegNumber}
                onChange={(e) => update('uppcRegNumber', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                UPPC Renewal Valid Till
              </label>
              <input
                type="date"
                value={profile.pharmacistValidTill}
                onChange={(e) => update('pharmacistValidTill', e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Pharmacist Photograph (mandatory under Circular 3208)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-teal-400 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100">
                  <Camera className="h-4 w-4" />
                  Upload Passport Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {profile.pharmacistPhotoUrl ? (
                  <button
                    type="button"
                    onClick={() => update('pharmacistPhotoUrl', '')}
                    className="text-xs font-medium text-rose-600 hover:underline"
                  >
                    Remove photo
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">
                    JPG/PNG up to 1.5 MB (stored locally in your browser)
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Live Public Compliance Preview Card with Magic UI BorderBeam */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <div className="relative overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-xl shadow-slate-900/5">
              <BorderBeam size={110} duration={9} colorFrom="#0d9488" colorTo="#0ea5e9" />

              <div className="bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 p-5 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Public Preview · No Login
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-100">
                    {isHospital ? 'Hospital Pharmacy' : 'Retail Store'}
                  </span>
                </div>
                <h3 className="mt-3 text-xl font-extrabold tracking-tight">
                  {profile.storeName || 'Your Pharmacy Name'}
                </h3>
                <p className="mt-0.5 text-xs text-teal-200/90">
                  Prop. {profile.licenceHolderName || '—'} · {profile.district}, Uttar Pradesh
                </p>
              </div>

              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80">
                  <div>
                    <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      Form 20 / 20B
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs font-bold text-slate-900">
                      {profile.form20Licence || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      Form 21 / 21B
                    </p>
                    <p className="mt-0.5 truncate font-mono text-xs font-bold text-slate-900">
                      {profile.form21Licence || '—'}
                    </p>
                  </div>
                  <div className="col-span-2 border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                    Licence valid till:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {profile.licenceValidTill || '—'}
                    </span>
                  </div>
                </div>

                {/* Pharmacist Block */}
                <div className="flex items-center gap-3.5 rounded-xl border border-teal-100 bg-teal-50/60 p-3.5">
                  {profile.pharmacistPhotoUrl ? (
                    <img
                      src={profile.pharmacistPhotoUrl}
                      alt={profile.pharmacistName}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover ring-2 ring-teal-500/40"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white">
                      {(profile.pharmacistName || 'P')
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {profile.pharmacistName || '—'}
                      </p>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" />
                    </div>
                    <p className="text-xs font-medium text-teal-900">
                      {profile.pharmacistQualification}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                      {profile.uppcRegNumber || 'UPPC ID'} · Valid {profile.pharmacistValidTill}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>{profile.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span className="font-mono">{profile.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>{profile.openingHours}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
                  <span className="text-slate-500">
                    Stock last updated: <strong className="text-slate-800">{lastUpdatedText}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onOpenPublicView}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  Open Consumer Public View
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
