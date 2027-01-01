import { useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  BellRing,
  Check,
  Copy,
  Download,
  MessageCircle,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react'
import type { PharmacyProfile } from '@/data/upLawData'
import { COPY, type Lang } from '@/lib/i18n'

interface QrPosterSectionProps {
  profile: PharmacyProfile
  publicUrl: string
  lang: Lang
}

type PosterTemplate = 'a4' | 'tent' | 'sticker'

export function QrPosterSection({ profile, publicUrl, lang }: QrPosterSectionProps) {
  const t = COPY[lang]
  const [copied, setCopied] = useState(false)
  const [template, setTemplate] = useState<PosterTemplate>('a4')
  const svgContainerRef = useRef<HTMLDivElement>(null)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl)
    } catch {
      // ignore
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownloadSvg = () => {
    const svg = svgContainerRef.current?.querySelector('svg')
    if (!svg) return
    const serialized = new XMLSerializer().serializeToString(svg)
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${profile.publicSlug || 'up-pharmacy'}-${template}-qr.svg`
    a.click()
    URL.revokeObjectURL(url)
  }

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${profile.storeName} — UP FSDA Circular 3208 Public Compliance Page (Licence, Pharmacist & Weekly Medicine Stock):\n${publicUrl}`
  )}`

  const whatsappReminderUrl = `https://wa.me/?text=${encodeURIComponent(
    `Weekly Stock Reminder (UP FSDA Circular 3208): Please upload the latest Marg/Busy/Vyapar CSV/Excel stock for *${profile.storeName}* (${profile.district}) today so our 7-day compliance timestamp stays active.\nPortal: ${publicUrl}`
  )}`

  return (
    <section id="qr" className="scroll-mt-20 py-14">
      <div className="mb-8 no-print">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
          <QrCode className="h-3.5 w-3.5" />
          {t.qrBadge}
        </span>
        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {t.qrHeading}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{t.qrSub}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="no-print space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Poster Format Template
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { id: 'a4' as const, label: 'A4 Wall Poster', size: '21×29.7 cm' },
                { id: 'tent' as const, label: 'Tent Card', size: '4×6 inch' },
                { id: 'sticker' as const, label: 'Desk Sticker', size: '10×10 cm' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTemplate(opt.id)}
                  className={`rounded-xl border px-2.5 py-2.5 text-center transition-all ${
                    template === opt.id
                      ? 'border-teal-600 bg-teal-950 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p
                    className={`mt-0.5 font-mono text-[10px] ${
                      template === opt.id ? 'text-teal-200' : 'text-slate-500'
                    }`}
                  >
                    {opt.size}
                  </p>
                </button>
              ))}
            </div>

            <p className="mt-5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Public Compliance URL
            </p>
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-slate-800">
                {publicUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-teal-50 hover:text-teal-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
              >
                <Printer className="h-4 w-4" />
                {t.qrPrintBtn}
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                {t.qrDownloadBtn}
              </button>
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                {t.qrWhatsappBtn}
              </a>
              <a
                href={whatsappReminderUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                <BellRing className="h-4 w-4" />
                {t.qrWhatsappRemind}
              </a>
            </div>
          </div>
        </div>

        {/* Printable Poster Preview */}
        <div className="flex justify-center lg:col-span-7">
          <div
            className={`print-only-poster border-2 border-slate-800 bg-white shadow-sm transition-all ${
              template === 'a4'
                ? 'w-full rounded-2xl p-8'
                : template === 'tent'
                ? 'w-full max-w-md rounded-2xl p-6'
                : 'w-full max-w-xs rounded-2xl p-5'
            }`}
          >
            <div className="flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-[11px] font-bold tracking-wide text-teal-900 uppercase ring-1 ring-teal-200">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                {template === 'sticker'
                  ? 'UP FSDA 3208 · 838'
                  : 'UP FSDA Circular FSDA/OC/2026-27/3208 · Order No. 838'}
              </div>

              <h3
                className={`mt-3 font-extrabold tracking-tight text-slate-950 ${
                  template === 'a4'
                    ? 'text-2xl sm:text-3xl'
                    : template === 'tent'
                    ? 'text-xl'
                    : 'text-base'
                }`}
              >
                {profile.storeName || 'Your Pharmacy Name'}
              </h3>

              {template !== 'sticker' ? (
                <p className="mt-1 text-xs font-medium text-slate-600">
                  {profile.pharmacyType === 'hospital'
                    ? lang === 'hi'
                      ? 'अस्पताल फार्मेसी (PTR एवं PTC मूल्य प्रदर्शित)'
                      : 'Hospital-Attached Pharmacy (PTR & PTC Disclosed)'
                    : lang === 'hi'
                    ? 'लाइसेंस प्राप्त रिटेल मेडिकल स्टोर'
                    : 'Licensed Retail Medical Store'}
                  {' · '}
                  {profile.district}, UP
                </p>
              ) : null}

              <div
                ref={svgContainerRef}
                className="mt-5 rounded-2xl border-2 border-teal-700 bg-white p-3.5 shadow-md"
              >
                <QRCodeSVG
                  value={publicUrl}
                  size={template === 'a4' ? 196 : template === 'tent' ? 164 : 148}
                  level="H"
                  includeMargin={false}
                  fgColor="#042f2e"
                />
              </div>

              <p className="mt-3.5 text-xs font-bold text-teal-900">{t.qrScanPrompt}</p>
              <p className="mt-1 max-w-md break-all font-mono text-[10px] text-slate-500">
                {publicUrl}
              </p>

              {template !== 'sticker' ? (
                <div className="mt-5 grid w-full max-w-lg grid-cols-1 gap-2.5 border-t border-slate-200 pt-4 text-left text-[11px] sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                    <p className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                      {t.publicLicenceHeading}
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-slate-900">
                      {profile.form20Licence}
                    </p>
                    <p className="font-mono font-semibold text-slate-900">
                      {profile.form21Licence}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                    <p className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                      {t.publicPharmacistHeading}
                    </p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {profile.pharmacistName} ({profile.pharmacistQualification})
                    </p>
                    <p className="font-mono text-slate-700">{profile.uppcRegNumber}</p>
                  </div>
                </div>
              ) : (
                <p className="mt-2 font-mono text-[10px] font-semibold text-slate-700">
                  {profile.form20Licence} · {profile.uppcRegNumber}
                </p>
              )}

              {template === 'a4' ? (
                <p className="mt-3 text-[11px] text-slate-500">
                  {profile.address} · <span className="font-mono">{profile.phone}</span>
                  <br />
                  UP FSDA / Drug Helpline:{' '}
                  <span className="font-mono font-semibold text-slate-700">
                    {profile.inspectorPhone || '1800-180-5533'}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
