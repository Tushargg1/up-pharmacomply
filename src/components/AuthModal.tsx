import { useState, type FormEvent } from 'react'
import { KeyRound, Lock, Mail, ShieldCheck, User, X } from 'lucide-react'
import { api, setStoredToken, type AuthUser } from '@/lib/api'

interface AuthModalProps {
  onSuccess: (user: AuthUser) => void
  onClose: () => void
  initialMode?: 'login' | 'register'
}

export function AuthModal({ onSuccess, onClose, initialMode = 'login' }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [plan, setPlan] = useState<'retail' | 'hospital' | 'chain'>('hospital')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ email, password, fullName, plan })
      setStoredToken(res.token)
      onSuccess(res.user)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = () => {
    setMode('login')
    setEmail('admin@arogyapharmacy.example')
    setPassword('Pharma@2026')
    setError('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner Sign In"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 p-6 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200 ring-1 ring-teal-400/30">
              <Lock className="h-3 w-3" />
              Protected Admin Access
            </span>
            <h2 className="mt-2.5 text-xl font-extrabold">
              {mode === 'login' ? 'Sign In to Dashboard' : 'Create Pharmacy Account'}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Admin edits require sign-in. Your <span className="font-mono text-teal-200">/p/:slug</span>{' '}
              QR consumer page stays 100% public (zero login).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close auth modal"
            className="rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-6">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-lg py-2 transition-colors ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-lg py-2 transition-colors ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
              }`}
            >
              Register
            </button>
          </div>

          {mode === 'register' ? (
            <>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  placeholder="Owner / Pharmacist Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:bg-white"
                />
              </div>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as 'retail' | 'hospital' | 'chain')}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:bg-white"
              >
                <option value="retail">Retail Store Plan (₹499/mo)</option>
                <option value="hospital">Hospital Pharmacy Plan (₹999/mo)</option>
                <option value="chain">Multi-Branch Chain Plan (₹2,499/mo)</option>
              </select>
            </>
          ) : null}

          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          <div className="relative">
            <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-3 pl-9 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to My Store' : 'Create Free Store Account'}
          </button>

          <button
            type="button"
            onClick={fillDemo}
            className="w-full rounded-xl border border-dashed border-teal-400 bg-teal-50/70 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100"
          >
            Use Demo Owner Credentials (admin@arogyapharmacy.example)
          </button>
        </form>
      </div>
    </div>
  )
}
