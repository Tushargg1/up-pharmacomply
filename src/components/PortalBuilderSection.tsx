import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Camera,
  Clock,
  ExternalLink,
  FileBadge2,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'
import {
  getDaysToExpiry,
  UP_DISTRICTS,
  type PharmacistEntry,
  type PharmacyProfile,
} from '@/data/upLawData'
import { UiverseToggle } from './ui/uiverse-controls'

interface PortalBuilderSectionProps {
  profile: PharmacyProfile
  pharmacists?: PharmacistEntry[]
  onChange: (next: PharmacyProfile) => void
  onAddPharmacist?: (data: Omit<PharmacistEntry, 'id' | 'pharmacyId'>) => Promise<void>
  onDeletePharmacist?: (id: string) => Promise<void>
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
  pharmacists = [],
  onChange,
  onAddPharmacist,
  onDeletePharmacist,
  onOpenPublicView,
}: PortalBuilderSectionProps) {
  const [showPhForm, setShowPhForm] = useState(false)
  const [phDraft, setPhDraft] = useState({
    fullName: '',
    qualification: 'B.Pharm',
    uppcRegNumber: '',
    validTill: '2028-12-31',
    shiftHours: '08:00 AM - 04:00 PM',
  })
  const [phBusy, setPhBusy] = useState(false)

  const handleSavePharmacist = async (e: FormEvent) => {
    e.preventDefault()
    if (!onAddPharmacist || !phDraft.fullName.trim() || !phDraft.uppcRegNumber.trim()) return
    setPhBusy(true)
    try {
      await onAddPharmacist({
        fullName: phDraft.fullName.trim(),
        qualification: phDraft.qualification,
        uppcRegNumber: phDraft.uppcRegNumber.trim(),
        validTill: phDraft.validTill,
        shiftHours: phDraft.shiftHours.trim() || 'Full Day',
        isPrimary: pharmacists.length === 0,
      })
      setPhDraft({
        fullName: '',
        qualification: 'B.Pharm',
        uppcRegNumber: '',
        validTill: '2028-12-31',
        shiftHours: '04:00 PM - 10:00 PM',
      })
      setShowPhForm(false)
    } finally {
      setPhBusy(false)
    }
  }

  const licDaysLeft = getDaysToExpiry(profile.licenceValidTill)
  const phDaysLeft = getDaysToExpiry(profile.pharmacistValidTill)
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
                Drug Licence No. (Form 20 Retail)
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
                Drug Licence No. (Form 21 Retail)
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
                Form 20B (Wholesale — optional)
              </label>
              <input
                type="text"
                value={profile.form20bLicence || ''}
                onChange={(e) => update('form20bLicence', e.target.value)}
                placeholder="e.g. UP-LKO-20B-..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Form 21B (Wholesale — optional)
              </label>
              <input
                type="text"
                value={profile.form21bLicence || ''}
                onChange={(e) => update('form21bLicence', e.target.value)}
                placeholder="e.g. UP-LKO-21B-..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Other Licences (Form 20F / 20G / 20C — optional)
              </label>
              <input
                type="text"
                value={profile.otherLicences || ''}
                onChange={(e) => update('otherLicences', e.target.value)}
                placeholder="e.g. Restricted / Narcotic / Homoeopathic licence numbers"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span>Licence Valid Till</span>
                {licDaysLeft !== null && licDaysLeft <= 60 ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="h-3 w-3" />
                    {licDaysLeft < 0 ? 'Expired' : `${licDaysLeft}d left`}
                  </span>
                ) : null}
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

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                District Drug Inspector Office (shown on public page)
              </label>
              <input
                type="text"
                value={profile.inspectorOfficeName || ''}
                onChange={(e) => update('inspectorOfficeName', e.target.value)}
                placeholder="e.g. Office of Asst. Commissioner (Drugs) / Drug Inspector, Lucknow"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                UP FSDA / Inspector Helpline Phone
              </label>
              <input
                type="text"
                value={profile.inspectorPhone || ''}
                onChange={(e) => update('inspectorPhone', e.target.value)}
                placeholder="1800-180-5533"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                UP FSDA Portal Link
              </label>
              <input
                type="url"
                value={profile.fsdaHelpline || ''}
                onChange={(e) => update('fsdaHelpline', e.target.value)}
                placeholder="https://fsdaup.gov.in"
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
              <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span>UPPC Renewal Valid Till</span>
                {phDaysLeft !== null && phDaysLeft <= 60 ? (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                    <AlertTriangle className="h-3 w-3" />
                    {phDaysLeft < 0 ? 'Expired' : `${phDaysLeft}d left`}
                  </span>
                ) : null}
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

          {/* Pharmacist Shift Roster (Multiple Registered Pharmacists) */}
          <hr className="my-6 border-slate-200" />
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-teal-600" />
              Shift Roster ({pharmacists.length || 1} Pharmacist{(pharmacists.length || 1) === 1 ? '' : 's'})
            </div>
            {onAddPharmacist ? (
              <button
                type="button"
                onClick={() => setShowPhForm((s) => !s)}
                className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Shift Pharmacist
              </button>
            ) : null}
          </div>
          <p className="mb-3 text-xs text-slate-500">
            For 12–24 hour medical stores and hospital counters running morning/evening shifts, add
            every registered pharmacist so inspectors verify whoever is on duty.
          </p>

          {showPhForm ? (
            <form
              onSubmit={(e) => void handleSavePharmacist(e)}
              className="mb-3 grid gap-2.5 rounded-xl border border-teal-200 bg-teal-50/40 p-3.5 sm:grid-cols-2"
            >
              <input
                required
                placeholder="Full Name *"
                value={phDraft.fullName}
                onChange={(e) => setPhDraft({ ...phDraft, fullName: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <select
                value={phDraft.qualification}
                onChange={(e) => setPhDraft({ ...phDraft, qualification: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
              >
                <option value="D.Pharm">D.Pharm</option>
                <option value="B.Pharm">B.Pharm</option>
                <option value="B.Pharm (Hons)">B.Pharm (Hons)</option>
                <option value="M.Pharm">M.Pharm</option>
                <option value="Pharm.D">Pharm.D</option>
              </select>
              <input
                required
                placeholder="UPPC Reg. No. *"
                value={phDraft.uppcRegNumber}
                onChange={(e) => setPhDraft({ ...phDraft, uppcRegNumber: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-teal-600"
              />
              <input
                type="date"
                value={phDraft.validTill}
                onChange={(e) => setPhDraft({ ...phDraft, validTill: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600"
              />
              <input
                placeholder="Shift Hours (e.g. 04:00 PM - 10:00 PM)"
                value={phDraft.shiftHours}
                onChange={(e) => setPhDraft({ ...phDraft, shiftHours: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-teal-600 sm:col-span-2"
              />
              <div className="flex gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={phBusy}
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {phBusy ? 'Saving...' : 'Save Pharmacist'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPhForm(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          <div className="space-y-2">
            {pharmacists.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                Primary pharmacist shown above is active on your public page. Click{' '}
                <strong>Add Shift Pharmacist</strong> to list evening/night shift staff.
              </div>
            ) : (
              pharmacists.map((ph) => {
                const days = getDaysToExpiry(ph.validTill)
                const warn = days !== null && days <= 60
                return (
                  <div
                    key={ph.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                      warn ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">
                        {ph.fullName}{' '}
                        <span className="font-normal text-slate-500">({ph.qualification})</span>
                        {ph.isPrimary ? (
                          <span className="ml-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                            Primary
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                        {ph.uppcRegNumber} · {ph.shiftHours} · Valid {ph.validTill}
                        {warn && days !== null ? (
                          <span className="ml-1.5 rounded bg-amber-200 px-1.5 py-0.5 font-sans text-[10px] font-bold text-amber-900">
                            {days < 0 ? 'Expired' : `Expires in ${days}d`}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    {onDeletePharmacist ? (
                      <button
                        type="button"
                        onClick={() => void onDeletePharmacist(ph.id)}
                        aria-label={`Remove ${ph.fullName}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Live Public Compliance Preview Card */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-teal-100 bg-teal-50/70 p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Public Preview · No Login
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">
                    {isHospital ? 'Hospital Pharmacy' : 'Retail Store'}
                  </span>
                </div>
                <h3 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                  {profile.storeName || 'Your Pharmacy Name'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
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
                    {profile.form20bLicence || profile.form21bLicence ? (
                      <span className="ml-2 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                        +20B/21B
                      </span>
                    ) : null}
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
