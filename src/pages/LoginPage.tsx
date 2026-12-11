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
      if (error.message.toLowerCase().includes('not enabled')) {
        setErrorMsg(
          'Google Sign-In is not enabled in Supabase yet. Add your Google Client ID & Secret under Supabase → Authentication → Providers → Google.'
        )
      } else {
        setErrorMsg(error.message)
      }
    }
  }

  const glassCardClass =
    'col-start-1 row-start-1 backface-hidden rounded-3xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 via-slate-900/55 to-emerald-950/35 backdrop-blur-2xl p-7 sm:p-8 shadow-[0_20px_70px_-15px_rgba(16,185,129,0.3)]'

  const renderGoogleAndDivider = () => (
    <>
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-emerald-400/20" />
        <span className="text-xs text-emerald-200/60">or</span>
        <div className="h-px flex-1 bg-emerald-400/20" />
      </div>

      <button
        type="button"
        disabled={googleLoading}
        onClick={handleGoogleSignIn}
        className="w-full rounded-xl border border-emerald-400/25 bg-white/5 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-emerald-400/15 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
      >
        {googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}
      </button>
    </>
  )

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
        {/* Glass Header & 3D Mode Switcher */}
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-950/25 backdrop-blur-xl px-4 py-3 flex items-center justify-between shadow-lg">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="animate-float">
              <DayLoopLogo size={30} />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">DayLoop</span>
          </Link>

          <div className="inline-flex rounded-xl border border-emerald-400/25 bg-slate-950/60 p-1 text-xs">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-all duration-300 cursor-pointer ${
                mode === 'signin'
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`rounded-lg px-3 py-1.5 font-semibold transition-all duration-300 cursor-pointer ${
                mode === 'signup'
                  ? 'bg-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* 3D Perspective Flipping Glass Card */}
        <div className="perspective-1200">
          <div
            className={`grid preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mode === 'signup' ? 'rotate-y-180' : ''
            }`}
          >
            {/* FRONT FACE: SIGN IN */}
            <section className={glassCardClass} aria-hidden={mode !== 'signin'}>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-white">Welcome back</h1>
                  <p className="text-xs text-emerald-200/70">Sign in to sync your daily habits</p>
                </div>
                <Link to="/about" className="text-xs text-emerald-300 hover:underline">
                  ← Home
                </Link>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required={mode === 'signin'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required={mode === 'signin'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                {errorMsg && mode === 'signin' && (
                  <p className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs text-rose-200">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.4)] transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              {renderGoogleAndDivider()}
            </section>

            {/* BACK FACE: CREATE ACCOUNT */}
            <section
              className={`${glassCardClass} rotate-y-180`}
              aria-hidden={mode !== 'signup'}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">Create free account</h2>
                  <p className="text-xs text-emerald-200/70">
                    Sync across all 6 OSes in 10 seconds
                  </p>
                </div>
                <Link to="/about" className="text-xs text-emerald-300 hover:underline">
                  ← Home
                </Link>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Raju"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required={mode === 'signup'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-emerald-100/80 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required={mode === 'signup'}
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                {errorMsg && mode === 'signup' && (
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
                  {submitting ? 'Creating account...' : 'Create Free Account'}
                </button>
              </form>

              {renderGoogleAndDivider()}
            </section>
          </div>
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
