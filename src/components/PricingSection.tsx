import { useState } from 'react'
import { Check, Crown, Globe, Sparkles } from 'lucide-react'
import type { PharmacyProfile } from '@/data/upLawData'
import { COPY, type Lang } from '@/lib/i18n'

interface PricingSectionProps {
  profile: PharmacyProfile
  lang: Lang
  onSelectPlan: (plan: 'retail' | 'hospital' | 'chain', customSubdomain: string) => void
}

const PLANS = [
  {
    id: 'retail' as const,
    name: 'Retail Medical Store',
    nameHi: 'रिटेल मेडिकल स्टोर',
    monthly: 499,
    annual: 399,
    tagline: 'Single licensed retail chemist shop (Form 20/21)',
    features: [
      'Zero-login /p/:slug compliance page',
      'Form 20/21 + UPPC pharmacist photo display',
      'Weekly CSV/Excel stock import (Marg/Busy/Vyapar)',
      'A4 Poster, Tent Card & Desk Sticker QR codes',
      'Hindi / English bilingual customer view',
    ],
  },
  {
    id: 'hospital' as const,
    name: 'Hospital Pharmacy',
    nameHi: 'अस्पताल फार्मेसी',
    monthly: 999,
    annual: 799,
    recommended: true,
    tagline: 'Hospital-attached & in-patient counters with PTR/PTC',
    features: [
      'Everything in Retail Medical Store',
      'Mandatory PTR & PTC pricing + markup alerts',
      '30/60/90-day expiry tracker & automated cron alerts',
      'Drug Inspector visit log & PDF Readiness Report',
      'Custom subdomain: yourstore.uppharmacomply.in',
    ],
  },
  {
    id: 'chain' as const,
    name: 'Multi-Branch Chain',
    nameHi: 'मल्टी-ब्रांच चेन',
    monthly: 2499,
    annual: 1999,
    tagline: 'Hospital groups & chemist chains across UP districts',
    features: [
      'Everything in Hospital Pharmacy',
      'Unlimited OP / IP / ICU counters & retail branches',
      'Central owner auth & role-scoped branch controls',
      'Automated daily webhook / WhatsApp reminders',
      'Priority onboarding & custom domain mapping',
    ],
  },
]

export function PricingSection({ profile, lang, onSelectPlan }: PricingSectionProps) {
  const t = COPY[lang]
  const [annual, setAnnual] = useState(true)
  const [subdomain, setSubdomain] = useState(
    profile.customSubdomain || profile.publicSlug || 'my-up-pharmacy'
  )
  const [savedNotice, setSavedNotice] = useState('')

  const handleActivate = (planId: 'retail' | 'hospital' | 'chain') => {
    const clean = subdomain
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 32)
    onSelectPlan(planId, clean || 'my-up-pharmacy')
    setSavedNotice(`Saved ${planId.toUpperCase()} plan with ${clean || 'my-up-pharmacy'}.uppharmacomply.in`)
    setTimeout(() => setSavedNotice(''), 2500)
  }

  return (
    <section id="plans" className="scroll-mt-20 py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            <Crown className="h-3.5 w-3.5" />
            {t.pricingBadge}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.pricingHeading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{t.pricingSub}</p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold shadow-sm">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`rounded-lg px-3.5 py-1.5 transition-colors ${
              !annual ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition-colors ${
              annual ? 'bg-teal-700 text-white' : 'text-slate-600'
            }`}
          >
            Annual
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]">-20%</span>
          </button>
        </div>
      </div>

      {/* Custom Subdomain Onboarding Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Custom Store Subdomain</p>
            <p className="text-xs text-slate-600">
              Preview the branded URL shown on your counter QR poster
            </p>
          </div>
        </div>
        <div className="flex w-full items-center overflow-hidden rounded-xl border border-teal-300 bg-white sm:w-auto">
          <input
            type="text"
            value={subdomain}
            onChange={(e) => setSubdomain(e.target.value)}
            aria-label="Custom subdomain"
            className="w-full min-w-[160px] px-3 py-2 font-mono text-xs font-semibold text-slate-900 outline-none sm:w-48"
          />
          <span className="border-l border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
            .uppharmacomply.in
          </span>
        </div>
      </div>

      {savedNotice ? (
        <div className="mb-5 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200">
          {savedNotice}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = profile.plan === plan.id
          const price = annual ? plan.annual : plan.monthly
          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-6 transition-all ${
                plan.recommended
                  ? 'border-teal-600 bg-slate-950 text-white shadow-xl shadow-teal-950/15'
                  : 'border-slate-200 bg-white text-slate-900 shadow-sm hover:border-teal-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold">
                    {lang === 'hi' ? plan.nameHi : plan.name}
                  </h3>
                  {plan.recommended ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-bold text-teal-200 ring-1 ring-teal-400/30">
                      <Sparkles className="h-3 w-3" /> Popular
                    </span>
                  ) : null}
                </div>
                <p
                  className={`mt-1 text-xs ${
                    plan.recommended ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {plan.tagline}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-extrabold tabular-nums">
                    ₹{price}
                  </span>
                  <span
                    className={`text-xs ${
                      plan.recommended ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    /month {annual ? '(billed yearly)' : ''}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          plan.recommended ? 'text-emerald-400' : 'text-teal-600'
                        }`}
                      />
                      <span className={plan.recommended ? 'text-slate-200' : 'text-slate-700'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleActivate(plan.id)}
                className={`mt-6 w-full rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                  isCurrent
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : plan.recommended
                    ? 'bg-teal-500 text-slate-950 hover:bg-teal-400'
                    : 'bg-slate-900 text-white hover:bg-teal-800'
                }`}
              >
                {isCurrent ? 'Active Branch Plan' : `Select ${plan.name}`}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
