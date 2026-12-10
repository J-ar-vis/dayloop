import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'
import { useLogoVariant } from '../lib/logo'
import { supabase } from '../lib/supabase'

const HIGHLIGHTS = [
  'Track expected vs. actual hours across Daily, Weekly & Yearly views',
  'Skip guilt-free with reasons—without breaking your momentum',
  'Sync seamlessly across iPhone, iPad, Android, Mac, Windows & Linux',
  'Visualize consistency with GitHub-style green squares & smart insights',
]

export function LoginPage() {
  const { user } = useAuth()
  const [logoVariant] = useLogoVariant()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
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
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUrl },
    })
    if (error) setErrorMsg(error.message)
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      {/* Animated ambient orbs */}
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-glow pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md space-y-4">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/90 backdrop-blur-xl p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="animate-float">
                <DayLoopLogo variant={logoVariant} size={32} />
              </div>
              <span className="text-2xl font-bold tracking-tight text-white">DayLoop</span>
            </Link>
            <Link to="/about" className="text-xs text-slate-400 hover:text-emerald-400 transition">
              ← Home &amp; Apps
            </Link>
          </div>

          {/* Animated Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setErrorMsg(null)
                setInfoMsg(null)
              }}
              className={`rounded-lg py-2 font-semibold transition cursor-pointer ${
                mode === 'signin'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup')
                setErrorMsg(null)
                setInfoMsg(null)
              }}
              className={`rounded-lg py-2 font-semibold transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Raju"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm transition focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm transition focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm transition focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-300">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Free Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-800" />
            <span className="text-xs text-slate-500">or</span>
            <div className="h-px flex-1 bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer"
          >
            Continue with Google
          </button>
        </div>

        {/* Rotating Benefit Ticker */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-300">
          <Sparkles className="h-4 w-4 shrink-0 text-emerald-400 animate-pulse" />
          <span key={highlightIdx} className="transition-opacity duration-500">
            {HIGHLIGHTS[highlightIdx]}
          </span>
        </div>
      </div>
    </main>
  )
}
