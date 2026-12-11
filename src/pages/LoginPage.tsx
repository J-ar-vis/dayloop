import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const HIGHLIGHTS = [
  'Track expected vs. actual hours across Daily, Weekly & Yearly views',
  'Skip guilt-free with reasons—without breaking your momentum',
  'Sync seamlessly across iPhone, iPad, Android, Mac, Windows & Linux',
  'Visualize consistency with GitHub-style green squares & smart insights',
]

export function LoginPage() {
  const { user } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('error_description')
  })
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [highlightIdx, setHighlightIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setHighlightIdx((i) => (i + 1) % HIGHLIGHTS.length)
    }, 3600)
    return () => clearInterval(id)
  }, [])

  if (user) {
    return <Navigate to="/today" replace />
  }

  const redirectUrl = `${window.location.origin}${import.meta.env.BASE_URL}`

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next)
    setErrorMsg(null)
    setInfoMsg(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setErrorMsg(null)
    setInfoMsg(null)

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: fullName.trim() || undefined },
        },
      })
      if (error) {
        setErrorMsg(error.message)
      } else if (!data.session) {
        setInfoMsg('Account created! Check your email inbox to confirm, then sign in.')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setErrorMsg(error.message)
    }

    setSubmitting(false)
  }

  const handleGoogleSignIn = async () => {
    setErrorMsg(null)
    setInfoMsg(null)
    setGoogleLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUrl },
    })
    if (error) {
      setGoogleLoading(false)
      setErrorMsg(error.message)
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      {/* Ambient Emerald Glass Background Orbs */}
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute top-1/3 right-0 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md space-y-4">
        {/* Clear Emerald Glass Card */}
        <div className="rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 via-slate-900/45 to-emerald-950/35 backdrop-blur-2xl p-7 sm:p-8 shadow-[0_20px_70px_-15px_rgba(16,185,129,0.3)]">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="animate-float">
                <DayLoopLogo size={32} />
              </div>
              <span className="text-2xl font-bold tracking-tight text-white">DayLoop</span>
            </Link>
            <Link to="/about" className="text-xs text-emerald-300 hover:underline transition">
              ← Home &amp; Apps
            </Link>
          </div>

          {/* Smooth sliding pill switcher */}
          <div className="relative mt-6 grid grid-cols-2 rounded-xl border border-emerald-400/25 bg-slate-950/60 p-1 text-xs">
            <span
              aria-hidden="true"
              className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.5)] transition-transform duration-300 ease-out ${
                mode === 'signup' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`relative z-10 rounded-lg py-2 font-semibold transition-colors cursor-pointer ${
                mode === 'signin' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`relative z-10 rounded-lg py-2 font-semibold transition-colors cursor-pointer ${
                mode === 'signup' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div
              className={`grid transition-all duration-300 ease-out ${
                mode === 'signup'
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0 pointer-events-none -mt-4'
              }`}
            >
              <div className="overflow-hidden">
                <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Raju"
                  tabIndex={mode === 'signup' ? 0 : -1}
                  className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-200">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Free Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-emerald-400/20" />
            <span className="text-xs text-emerald-200/60">or</span>
            <div className="h-px flex-1 bg-emerald-400/20" />
          </div>

          <button
            type="button"
            disabled={googleLoading}
            onClick={handleGoogleSignIn}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-sm font-medium text-emerald-50 backdrop-blur-xl shadow-[0_8px_24px_-6px_rgba(16,185,129,0.28)] transition hover:border-emerald-300/50 hover:bg-emerald-500/25 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}
          </button>
        </div>

        {/* Rotating Benefit Ticker */}
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-950/20 backdrop-blur-xl px-4 py-2.5 text-xs text-emerald-100/85">
          <Sparkles className="h-4 w-4 shrink-0 text-emerald-400 animate-pulse" />
          <span key={highlightIdx}>{HIGHLIGHTS[highlightIdx]}</span>
        </div>
      </div>
    </main>
  )
}
