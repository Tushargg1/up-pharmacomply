import { useState } from 'react'
import {
  AlertOctagon,
  Building2,
  CalendarClock,
  Check,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Landmark,
  Languages,
  Minus,
  QrCode,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import { RETAIL_VS_HOSPITAL_MATRIX, UPPC_SERVICES } from '@/data/upLawData'
import { UiverseGlassListCard } from './ui/uiverse-controls'
import { BentoGrid, type BentoItem } from './ui/bento-grid'
import { HowItWorksTimeline } from './ui/how-it-works-timeline'

export function LawGuideAndUppcSection() {
  const [activeServiceId, setActiveServiceId] = useState<string>(UPPC_SERVICES[0].id)
  const activeService =
    UPPC_SERVICES.find((s) => s.id === activeServiceId) ?? UPPC_SERVICES[0]

  const platformBentoItems: BentoItem[] = [
    {
      title: 'Zero-Login Store Verification Page',
      meta: '5-Min Setup',
      description:
        'Your dedicated public link showing exact Form 20/21 licence numbers, proprietor name, shop address, and UPPC pharmacist photo — no login or OTP for customers.',
      icon: <Building2 className="h-4 w-4" />,
      status: 'Circular 3208',
      tags: ['Retail', 'Hospital', 'Verified'],
      cta: 'Set Up →',
      href: '#builder',
      colSpan: 2,
      hasPersistentHover: true,
    },
    {
      title: '1-Click Billing Software Sync',
      meta: '.xlsx / .csv',
      description:
        'Upload exports from Marg, Busy, Vyapar, or Excel to refresh weekly medicine stock, PTR, PTC & MRP in under 1 minute.',
      icon: <FileSpreadsheet className="h-4 w-4" />,
      status: 'Auto-Map',
      tags: ['Marg', 'Busy', 'Vyapar'],
      cta: 'Upload →',
      href: '#stock',
    },
    {
      title: 'Ready-to-Print Counter QR Standees',
      meta: 'EN / हिंदी',
      description:
        'Print A4 Wall Posters, 4×6" Counter Tent Cards, or 10×10 cm Billing Desk Stickers and share your store link on WhatsApp.',
      icon: <QrCode className="h-4 w-4" />,
      status: '3 Templates',
      tags: ['Print', 'WhatsApp'],
      cta: 'Print QR →',
      href: '#qr',
    },
    {
      title: 'Expiry Alerts, Visit Register & PDF Report',
      meta: '30/60/90d',
      description:
        'Spot expiring medicines early, get weekly stock-due reminders, log Drug Inspector visits, and download inspection-ready PDF reports.',
      icon: <Languages className="h-4 w-4" />,
      status: 'Inspection Safe',
      tags: ['Reminders', 'PDF', 'हिंदी'],
      cta: 'Open Logs →',
      href: '#expiry-logs',
      colSpan: 2,
    },
  ]

  const circularTimelineSteps = [
    {
      icon: <FileText className="h-4 w-4" />,
      date: 'October 1, 2026',
      badge: 'Order Issued',
      title: 'Circular FSDA/OC/2026-27/3208 Issued',
      copy: 'Released by UP FSDA (Commissioner Dr. Roshan Jacob) directing every retail medical store and hospital pharmacy to launch a public compliance webpage.',
    },
    {
      icon: <ShieldCheck className="h-4 w-4" />,
      date: 'November 1, 2026',
      badge: 'Active Law',
      title: 'Mandatory Zero-Login Enforcement Begins',
      copy: 'Applies across all 75 districts of Uttar Pradesh: Form 20/21 licences, pharmacist photo + UPPC ID, weekly stock list, and counter QR code.',
    },
    {
      icon: <CalendarClock className="h-4 w-4" />,
      date: 'Ongoing Drives',
      badge: 'Inspections',
      title: 'Field Inspections & PTR/PTC Audits',
      copy: 'Drug Inspectors scan counter QR codes on mobile and verify live stock timestamps and hospital PTR vs PTC pricing transparency.',
    },
  ]

  return (
    <>
      {/* 21st.dev Kokonut UI Bento Grid */}
      <section className="scroll-mt-20 pt-14 pb-6">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-900">
              Platform Capabilities
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Everything Required for Circular 3208
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Jump straight into any compliance workflow
          </p>
        </div>
        <BentoGrid items={platformBentoItems} />
      </section>

      {/* Law Guide & Comparison Matrix */}
      <section id="law-guide" className="scroll-mt-20 py-14">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            <Scale className="h-3.5 w-3.5" />
            Latest UP Pharmacy Law Update (2026–27)
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            UP FSDA Circular No. FSDA/OC/2026-27/3208
          </h2>
          <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
            Issued by the Food Safety and Drug Administration (FSDA), Government of Uttar Pradesh,
            enforcing mandatory digital transparency and pharmacist accountability across all 75
            districts.
          </p>
        </div>

        {/* 21st.dev How It Works Timeline + Uiverse Non-Compliance Glass Card */}
        <div className="mb-10 grid gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <h3 className="mb-5 text-sm font-bold tracking-wider text-slate-500 uppercase">
              Enforcement Timeline
            </h3>
            <HowItWorksTimeline steps={circularTimelineSteps} />
          </div>

          <div className="lg:col-span-5">
            <UiverseGlassListCard
              title="Non-Compliance Risks"
              subtitle="Verified UP FSDA enforcement actions"
              items={[
                {
                  primary: 'Show-Cause Notice',
                  secondary: 'Issued if QR/URL or pharmacist photo is missing during inspection.',
                  badge: 'Step 1',
                },
                {
                  primary: 'Stop-Sale Order',
                  secondary: 'Immediate halt on dispensing pending digital portal rectification.',
                  badge: 'Step 2',
                },
                {
                  primary: 'Drug Licence Suspension',
                  secondary: 'Temporary or extended suspension of Form 20/21 licences.',
                  badge: 'Severe',
                },
                {
                  primary: 'PTR/PTC Overcharge Probe',
                  secondary: 'Hospital pharmacies face audits on excessive patient billing.',
                  badge: 'Hospital',
                },
              ]}
            />
          </div>
        </div>

        {/* Retail vs Hospital Comparison Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <h3 className="text-sm font-bold text-slate-900">
              Retail Medical Store vs. Hospital-Attached Pharmacy
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Circular 3208 Requirement</th>
                  <th className="px-5 py-3 text-center">Retail Store</th>
                  <th className="bg-teal-50/70 px-5 py-3 text-center text-teal-900">
                    Hospital Pharmacy
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RETAIL_VS_HOSPITAL_MATRIX.map((row) => (
                  <tr key={row.requirement} className={row.highlight ? 'bg-amber-50/30' : ''}>
                    <td className="px-5 py-3 text-xs font-medium text-slate-800">
                      {row.requirement}
                    </td>
                    <td className="px-5 py-3 text-center">
                      {row.retail === 'Mandatory' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <Check className="h-3 w-3" /> Mandatory
                        </span>
                      ) : row.retail === 'Not required' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Minus className="h-3 w-3" /> Not req.
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-600">{row.retail}</span>
                      )}
                    </td>
                    <td className="bg-teal-50/40 px-5 py-3 text-center">
                      {row.hospital === 'Mandatory' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          <Check className="h-3 w-3" /> Mandatory
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                          <AlertOctagon className="h-3 w-3" /> {row.hospital}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* UPPC Online Portal Hub */}
      <section id="uppc" className="scroll-mt-20 py-14">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-900">
              <Landmark className="h-3.5 w-3.5" />
              Uttar Pradesh Pharmacy Council (UPPC)
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              UPPC Digital Services Hub
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              All pharmacist registration, renewal, transfer, and good-standing applications are
              processed online through the official UPPC portal with mobile/email OTP verification.
            </p>
          </div>
          <a
            href="https://apps.uppc.in/online"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            Open Official UPPC Portal
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-4">
            {UPPC_SERVICES.map((svc) => {
              const active = svc.id === activeServiceId
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => setActiveServiceId(svc.id)}
                  className={`rounded-xl border px-4 py-3 text-left transition-all ${
                    active
                      ? 'border-teal-600 bg-teal-950 text-white shadow-md'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-teal-300 hover:bg-teal-50/40'
                  }`}
                >
                  <p className="text-sm font-bold">{svc.title}</p>
                  <p className={`mt-0.5 text-[11px] ${active ? 'text-teal-200' : 'text-slate-500'}`}>
                    {svc.typicalTimeline} · {svc.estimatedFee}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">{activeService.title}</h3>
                <p className="mt-1 font-mono text-xs text-teal-700">{activeService.portalPath}</p>
              </div>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900 ring-1 ring-teal-200">
                {activeService.typicalTimeline}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">{activeService.summary}</p>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/80">
                <p className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-700 uppercase">
                  <FileText className="h-3.5 w-3.5 text-teal-600" />
                  Required Documents
                </p>
                <ul className="space-y-2 text-xs text-slate-700">
                  {activeService.documents.map((doc) => (
                    <li key={doc} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-teal-50/50 p-4 ring-1 ring-teal-100">
                <p className="mb-3 text-xs font-bold tracking-wider text-teal-900 uppercase">
                  Step-by-Step Process
                </p>
                <ol className="space-y-2.5 text-xs text-slate-700">
                  {activeService.steps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-[10px] font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            <p className="mt-5 text-[11px] text-slate-500">
              Disclaimer: Fee slabs and verification timelines may be updated by the Uttar Pradesh
              Pharmacy Council. Always verify live values on{' '}
              <a
                href="https://uppc.up.gov.in"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-teal-700 underline"
              >
                uppc.up.gov.in
              </a>{' '}
              or consult your District Drug Inspector.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
