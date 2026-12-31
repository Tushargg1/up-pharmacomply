import { useState } from 'react'
import {
  AlertOctagon,
  CalendarClock,
  Check,
  ExternalLink,
  FileText,
  Landmark,
  Minus,
  Scale,
} from 'lucide-react'
import { RETAIL_VS_HOSPITAL_MATRIX, UPPC_SERVICES } from '@/data/upLawData'
import { UiverseGlassListCard } from './ui/uiverse-controls'

export function LawGuideAndUppcSection() {
  const [activeServiceId, setActiveServiceId] = useState<string>(UPPC_SERVICES[0].id)
  const activeService =
    UPPC_SERVICES.find((s) => s.id === activeServiceId) ?? UPPC_SERVICES[0]

  return (
    <>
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
            Issued by the Food Safety and Drug Administration (FSDA), Government of Uttar Pradesh
            (Commissioner Dr. Roshan Jacob), enforcing mandatory digital transparency and
            pharmacist accountability across all 75 districts.
          </p>
        </div>

        {/* Timeline */}
        <div className="mb-10 grid gap-4 md:grid-cols-3">
          {[
            {
              date: 'October 1, 2026',
              title: 'Circular Issued',
              desc: 'FSDA/OC/2026-27/3208 released directing all retail and hospital pharmacies to launch public transparency pages.',
              badge: 'Order Issued',
            },
            {
              date: 'November 1, 2026',
              title: 'Enforcement Effective',
              desc: 'Mandatory compliance across all 75 UP districts with zero-login access, pharmacist photo, weekly stock, and counter QR.',
              badge: 'Active Law',
            },
            {
              date: 'Ongoing Statewide Drives',
              title: 'Inspections & Penalties',
              desc: 'Drug Inspectors verify live QR pages and PTR/PTC pricing. Non-compliance risks show-cause notices and licence suspension.',
              badge: 'Enforcement',
            },
          ].map((step) => (
            <div
              key={step.date}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-teal-300"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-700">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {step.date}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                  {step.badge}
                </span>
              </div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Comparison Table inspired by 21st.dev Comparison Table (id 26827) */}
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                Retail Medical Store vs. Hospital-Attached Pharmacy
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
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
                    <tr
                      key={row.requirement}
                      className={row.highlight ? 'bg-amber-50/30' : ''}
                    >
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
                          <span className="text-[11px] font-semibold text-slate-600">
                            {row.retail}
                          </span>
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

          {/* Uiverse Glassmorphism List Card */}
          <div className="lg:col-span-4">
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
                  <p
                    className={`mt-0.5 text-[11px] ${
                      active ? 'text-teal-200' : 'text-slate-500'
                    }`}
                  >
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
