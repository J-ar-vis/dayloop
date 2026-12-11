import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { DayLoopLogo } from '../components/DayLoopLogo'
import { useAuth } from '../context/AuthContext'
import {
  getAppBaseUrl,
  isEmailNotConfirmedError,
  mapSignInError,
  validatePasswordStrength,
} from '../lib/auth'
import { supabase } from '../lib/supabase'

const HIGHLIGHTS = [
  'Track expected vs. actual hours across Daily, Weekly & Yearly views',
  'Skip guilt-free with reasons—without breaking your momentum',
  'Sync seamlessly across iPhone, iPad, Android, Mac, Windows & Linux',
  'Visualize consistency with GitHub-style green squares & smart insights',
]

export function LoginPage() {
  const { user, loading, isPasswordRecovery, authError, clearAuthError } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)
  const [highlightIdx, setHighlightIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setHighlightIdx((i) => (i + 1) % HIGHLIGHTS.length)
    }, 3600)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const id = window.setInterval(() => {
      setResendCooldown((s) => (s > 1 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [resendCooldown])

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center p-4 text-sm">
        Checking session...
      </main>
    )
  }

  if (isPasswordRecovery) {
    return <Navigate to="/reset-password" replace />
  }

  if (user) {
    return <Navigate to="/today" replace />
  }

  const redirectUrl = getAppBaseUrl()
  const strength = validatePasswordStrength(password)
  const displayedError = errorMsg ?? authError

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next)
    setErrorMsg(null)
    setInfoMsg(null)
    setNeedsConfirmation(false)
    clearAuthError()
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setInfoMsg(null)
    clearAuthError()

    if (mode === 'signup' && !strength.valid) {
      setErrorMsg(strength.message ?? 'Please choose a stronger password.')
      return
    }

    setSubmitting(true)

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: fullName.trim() || undefined },
        },
      })
      if (error) {
        setErrorMsg(mapSignInError(error.message))
      } else if (!data.session) {
        setNeedsConfirmation(true)
        setResendCooldown(60)
        setInfoMsg(
          'Account created! Check your email inbox (and spam) to confirm your address before signing in.'
        )
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setNeedsConfirmation(isEmailNotConfirmedError(error.message))
        setErrorMsg(mapSignInError(error.message))
      }
    }

    setSubmitting(false)
  }

  const handleResendConfirmation = async () => {
    if (!email.trim() || resendCooldown > 0) return
    setErrorMsg(null)
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: redirectUrl },
    })
    if (error) {
      setErrorMsg(mapSignInError(error.message))
      return
    }
    setResendCooldown(60)
    setInfoMsg('Confirmation email sent. Please check your inbox and spam folder.')
  }

  const handleGoogleSignIn = async () => {
    setErrorMsg(null)
    setInfoMsg(null)
    clearAuthError()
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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-emerald-100/80">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  state={{ email }}
                  className="text-xs text-emerald-300 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 8 : 6}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? '8+ chars with letters & numbers' : 'Your password'}
                  className="w-full rounded-xl border border-emerald-400/25 bg-slate-950/55 px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'signup' && password && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1 flex-1 rounded-full ${
                          strength.score >= step
                            ? strength.score === 1
                              ? 'bg-rose-400'
                              : strength.score === 2
                                ? 'bg-emerald-400'
                                : 'bg-emerald-300'
                            : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Strength: <span className="text-slate-200">{strength.label}</span>
                    {strength.message ? ` — ${strength.message}` : ''}
                  </p>
                </div>
              )}
            </div>

            {displayedError && (
              <p className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs text-rose-200">
                {displayedError}
              </p>
            )}
            {infoMsg && (
              <p className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-200">
                {infoMsg}
              </p>
            )}

            {needsConfirmation && email.trim() && (
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={handleResendConfirmation}
                className="w-full rounded-xl border border-emerald-400/35 bg-emerald-500/10 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                {resendCooldown > 0
                  ? `Resend confirmation email (${resendCooldown}s)`
                  : 'Resend confirmation email'}
              </button>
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
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span key={highlightIdx} className="truncate">
            {HIGHLIGHTS[highlightIdx]}
          </span>
        </div>
      </div>
    </main>
  )
}
